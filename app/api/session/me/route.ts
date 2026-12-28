import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jsonError } from "@/lib/http";
import { kernelServerFetch } from "@/lib/kernelServer";
import { syncNotificationEmail } from "@/lib/notificationSync";
import { encodeSession, sessionCookieOptions, readSessionCookie, setSessionCookie, clearSessionCookie } from "@/lib/session";
import { resolveSession } from "@/lib/sessionRefresh";

export async function GET(request: NextRequest) {
  const resolution = await resolveSession(readSessionCookie(request.cookies));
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
  console.log("[debug] me:", profileResponse.status, "memberships:", membershipsResponse.status);

  if (profileResponse.status === 401 || membershipsResponse.status === 401) {
    const result = jsonError("Session expirée.", 401, { errorCode: "SESSION_EXPIRED" });
    clearSessionCookie(result);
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
    setSessionCookie(result, encodeSession(resolution.renewed), sessionCookieOptions());
  }
  return result;
}