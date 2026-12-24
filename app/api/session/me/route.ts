import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jsonError } from "@/lib/http";
import { kernelServerFetch } from "@/lib/kernelServer";
import { syncNotificationEmail } from "@/lib/notificationSync";
import { SESSION_COOKIE, encodeSession, sessionCookieOptions } from "@/lib/session";
import { resolveSession } from "@/lib/sessionRefresh";

export async function GET(request: NextRequest) {
  const resolution = await resolveSession(request.cookies.get(SESSION_COOKIE)?.value);
  const session = resolution.session;
  if (!session) return jsonError("Session requise ou expirée.", 401, { errorCode: "SESSION_EXPIRED" });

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
    const result = jsonError("Session expirée.", 401, { errorCode: "SESSION_EXPIRED" });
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

  const result = NextResponse.json({ success: true, profile, memberships });
  if (resolution.renewed) {
    result.cookies.set(SESSION_COOKIE, encodeSession(resolution.renewed), sessionCookieOptions());
  }
  return result;
}
