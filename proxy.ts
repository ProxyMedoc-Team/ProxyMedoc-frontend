import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE, decodeSession } from "@/lib/sessionCore";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = decodeSession(request.cookies.get(SESSION_COOKIE)?.value);
  const isAuthPage = pathname === "/connexion" || pathname === "/inscription";
  const isProtected = ["/compte", "/officine", "/officines", "/rechercher", "/medicaments"].some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected && !session) {
    const target = new URL("/connexion", request.url);
    target.searchParams.set("next", `${pathname}${search}`);
    const response = NextResponse.redirect(target);
    if (request.cookies.has(SESSION_COOKIE)) {
      response.cookies.delete(SESSION_COOKIE);
    }
    return response;
  }

  if (isAuthPage && session) {
    return NextResponse.redirect(new URL("/compte", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/compte/:path*",
    "/officine/:path*",
    "/officines/:path*",
    "/rechercher/:path*",
    "/medicaments/:path*",
    "/connexion",
    "/inscription"
  ]
};
