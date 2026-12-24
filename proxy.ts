import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { encodeSession, normalizeActiveSpace, sessionCookieOptions, readSessionCookie, setSessionCookie, clearSessionCookie } from "@/lib/sessionCore";
import { resolveSession } from "@/lib/sessionRefresh";

function withRenewedCookie(response: NextResponse, token: string | null | undefined): NextResponse {
  if (token) {
    setSessionCookie(response, token, sessionCookieOptions());
  }
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const raw = readSessionCookie(request.cookies);
  const isApiApp = pathname.startsWith("/api/app/");
  const isAuthPage = pathname === "/connexion" || pathname === "/inscription";
  const isProtected = isApiApp || [
    "/compte",
    "/officine",
    "/officines",
    "/rechercher",
    "/medicaments",
    "/medecin",
    "/plateforme"
  ].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  const resolution = isProtected || isAuthPage || pathname === "/session-expiree"
    ? await resolveSession(raw)
    : { session: null, renewed: null, expired: false };

  if (isApiApp) {
    if (!resolution.session) {
      return NextResponse.json(
        { success: false, message: "Session requise ou expirée.", errorCode: "SESSION_EXPIRED" },
        { status: 401 }
      );
    }
    const forwardedHeaders = new Headers(request.headers);
    if (!forwardedHeaders.has("x-active-space")) {
      forwardedHeaders.set("x-active-space", normalizeActiveSpace(resolution.session.activeSpace));
    }
    return withRenewedCookie(
      NextResponse.next({ request: { headers: forwardedHeaders } }),
      resolution.renewed && encodeSession(resolution.renewed)
    );
  }

  if (isProtected && !resolution.session) {
    const target = new URL(resolution.expired ? "/session-expiree" : "/connexion", request.url);
    target.searchParams.set("next", `${pathname}${search}`);
    const response = NextResponse.redirect(target);
    if (raw) clearSessionCookie(response);
    return response;
  }

  if (isAuthPage && resolution.session) {
    return withRenewedCookie(
      NextResponse.redirect(new URL("/compte", request.url)),
      resolution.renewed && encodeSession(resolution.renewed)
    );
  }

  if (pathname === "/session-expiree" && resolution.session) {
    return withRenewedCookie(
      NextResponse.redirect(new URL("/compte", request.url)),
      resolution.renewed && encodeSession(resolution.renewed)
    );
  }

  return withRenewedCookie(
    NextResponse.next(),
    resolution.renewed && encodeSession(resolution.renewed)
  );
}

export const config = {
  matcher: [
    "/compte/:path*",
    "/officine/:path*",
    "/officines/:path*",
    "/rechercher/:path*",
    "/medicaments/:path*",
    "/medecin/:path*",
    "/plateforme/:path*",
    "/api/app/:path*",
    "/connexion",
    "/inscription",
    "/session-expiree",
    "/acces-refuse"
  ]
};