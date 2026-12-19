import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isSameOrigin, jsonError } from "@/lib/http";
import { asRecord, errorMessage, extractMemberships, extractToken, extractUser } from "@/lib/kernelAuth";
import { kernelServerConfigured, kernelServerFetch } from "@/lib/kernelServer";
import { syncNotificationEmail } from "@/lib/notificationSync";
import { SESSION_COOKIE, encodeSession, sessionCookieOptions, tokenExpiry } from "@/lib/session";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return jsonError("Requête refusée.", 403);

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return jsonError("Corps de requête invalide.", 400);
  }

  const body = asRecord(raw);
  const identifier = typeof body?.identifier === "string" ? body.identifier.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (!identifier || !password) {
    return jsonError("Identifiant et mot de passe requis.", 422);
  }
  if (!kernelServerConfigured()) {
    return jsonError(
      "Le service d'identité n'est pas encore configuré (clé API manquante).",
      503,
      { errorCode: "KERNEL_NOT_CONFIGURED" }
    );
  }

  const payload = identifier.includes("@")
    ? { email: identifier, password }
    : { phone: identifier, password };

  const response = await kernelServerFetch("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(payload)
  }).catch(() => null);

  if (!response) {
    return jsonError("Le service d'identité est momentanément injoignable.", 502);
  }

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const message = errorMessage(data, "Identifiant ou mot de passe incorrect.");
    const status = response.status === 429 ? 429 : response.status >= 500 ? 502 : 401;
    return jsonError(message, status);
  }

  const token = extractToken(data);
  if (!token) {
    return jsonError("Une vérification complémentaire est requise.", 409, {
      errorCode: "MFA_REQUIRED"
    });
  }

  const user = extractUser(data);
  const memberships = extractMemberships(data) ?? [];
  const actorId =
    typeof user?.id === "string"
      ? user.id
      : typeof user?.actorId === "string"
        ? user.actorId
        : undefined;

  const result = NextResponse.json({ success: true, user, memberships });
  result.cookies.set(
    SESSION_COOKIE,
    encodeSession({
      token,
      actorId,
      tenantId: process.env.KERNEL_TENANT_ID,
      exp: tokenExpiry(token)
    }),
    sessionCookieOptions()
  );
  await syncNotificationEmail(token, user?.email);
  return result;
}
