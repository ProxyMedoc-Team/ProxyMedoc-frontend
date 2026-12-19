import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jsonError } from "@/lib/http";
import { kernelServerFetch } from "@/lib/kernelServer";
import { syncNotificationEmail } from "@/lib/notificationSync";
import { SESSION_COOKIE, decodeSession, sessionCookieOptions } from "@/lib/session";

export async function GET(request: NextRequest) {
  const session = decodeSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) return jsonError("Session requise.", 401);

  const authorization = { Authorization: `Bearer ${session.token}` };

  const responses = await Promise.all([
    kernelServerFetch("/api/users/me", { headers: authorization }),
    kernelServerFetch("/api/auth/me/memberships", { headers: authorization })
  ]).catch(() => null);

  if (!responses) {
    return jsonError("Le service d'identité est momentanément injoignable.", 502);
  }

  const [profileResponse, membershipsResponse] = responses;

  if (profileResponse.status === 401 || membershipsResponse.status === 401) {
    const result = jsonError("Session expirée.", 401);
    result.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(0), maxAge: 0 });
    return result;
  }

  const profile = await profileResponse.json().catch(() => null);
  const memberships = membershipsResponse.ok
    ? await membershipsResponse.json().catch(() => [])
    : [];

  const profileRecord =
    profile !== null && typeof profile === "object" && !Array.isArray(profile)
      ? (profile as Record<string, unknown>)
      : null;
  await syncNotificationEmail(session.token, profileRecord?.email);

  return NextResponse.json({ success: true, profile, memberships });
}
