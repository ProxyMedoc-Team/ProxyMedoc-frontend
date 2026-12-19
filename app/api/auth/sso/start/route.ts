import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { PENDING_COOKIE, pendingCookieOptions, safeNext, ssoConfig } from "@/lib/ssoConfig";
import { startLogin } from "@/lib/yowauth-sso";

// GET /api/auth/sso/start[?prompt=create|login][&next=/chemin]
export function GET(request: NextRequest) {
  const config = ssoConfig();
  if (!config) {
    return NextResponse.redirect(new URL("/connexion?erreur=sso-indisponible", request.url));
  }

  const params = request.nextUrl.searchParams;
  const asked = params.get("prompt");
  const prompt = asked === "create" || asked === "login" ? asked : undefined;
  const next = safeNext(params.get("next"));

  const { url, pending } = startLogin(config, { prompt });
  const response = NextResponse.redirect(url);
  response.cookies.set(PENDING_COOKIE, JSON.stringify({ ...pending, next }), pendingCookieOptions());
  response.headers.set("Cache-Control", "no-store");
  return response;
}
