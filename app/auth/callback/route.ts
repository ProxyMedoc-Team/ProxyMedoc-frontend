import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { PENDING_COOKIE, pendingCookieOptions, safeNext, ssoConfig } from "@/lib/ssoConfig";
import { encodeSession, sessionCookieOptions, sessionExpiry, setSessionCookie } from "@/lib/session";
import { handleCallback } from "@/lib/yowauth-sso";
import type { PendingLogin } from "@/lib/yowauth-sso";

// GET /auth/callback  (= YOWAUTH_REDIRECT_URI, à déclarer dans « Gérer les adresses de retour »)
export async function GET(request: NextRequest) {
  const fail = (code: string) => {
    const response = NextResponse.redirect(new URL(`/connexion?erreur=${code}`, request.url));
    response.cookies.set(PENDING_COOKIE, "", { ...pendingCookieOptions(), maxAge: 0 });
    return response;
  };

  const config = ssoConfig();
  if (!config) return fail("sso-indisponible");
  if (request.nextUrl.searchParams.get("error")) return fail("sso-refuse");

  let pending: (PendingLogin & { next?: string }) | null = null;
  try {
    const raw = request.cookies.get(PENDING_COOKIE)?.value;
    pending = raw ? JSON.parse(raw) : null;
  } catch {
    pending = null;
  }

  try {
    const tokens = await handleCallback(config, request.nextUrl.searchParams, pending);
    console.log("[debug] tenant du jeton:", tokens.tenantId);
    const response = NextResponse.redirect(new URL(safeNext(pending?.next), request.url));
    response.cookies.set(PENDING_COOKIE, "", { ...pendingCookieOptions(), maxAge: 0 });
    const session = {
      token: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      actorId: tokens.userId,
      tenantId: tokens.tenantId,
      exp: sessionExpiry(tokens.accessToken)
    };
    // Le cookie vit longtemps (refresh token) ; l'exp du payload pilote le renouvellement.
    setSessionCookie(response, encodeSession(session), sessionCookieOptions());
    return response;
  } catch (error) {
    console.error("[sso/callback]", error);
    return fail("sso-echec");
  }
}