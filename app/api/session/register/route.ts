import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isSameOrigin, jsonError } from "@/lib/http";
import { asRecord, errorMessage, extractToken, extractUser } from "@/lib/kernelAuth";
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
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  const phone = typeof body?.phone === "string" ? body.phone.trim() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const username = typeof body?.username === "string" ? body.username.trim() : "";

  if (!email || !/^[A-Za-z0-9](?:[A-Za-z0-9._-]{1,30}[A-Za-z0-9])$/.test(username) || password.length < 8) {
    return jsonError(
      "Un courriel, un identifiant de 3 à 32 caractères et un mot de passe de 8 caractères minimum sont requis.",
      422
    );
  }
  if (!kernelServerConfigured()) {
    return jsonError(
      "Le service d'identité n'est pas encore configuré (clé API manquante).",
      503,
      { errorCode: "KERNEL_NOT_CONFIGURED" }
    );
  }

  const payload: Record<string, string> = {
    authProvider: "LOCAL",
    username,
    email,
    password
  };
  if (phone) payload.phoneNumber = phone;

  const response = await kernelServerFetch("/api/auth/register", {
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
    const message = errorMessage(data, "Inscription impossible.");
    const status =
      response.status === 401 || response.status === 403
        ? 502
        : response.status >= 500
          ? 502
          : response.status;
    return jsonError(message, status);
  }

  const token = extractToken(data);
  if (!token) {
    return NextResponse.json({
      success: true,
      requiresVerification: true,
      message:
        "Compte créé. Vérifiez votre adresse électronique ou votre téléphone, puis connectez-vous."
    });
  }

  const user = extractUser(data);
  const actorId =
    typeof user?.id === "string"
      ? user.id
      : typeof user?.actorId === "string"
        ? user.actorId
        : undefined;

  const result = NextResponse.json({ success: true, user });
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
  await syncNotificationEmail(token, email || user?.email);
  return result;
}
