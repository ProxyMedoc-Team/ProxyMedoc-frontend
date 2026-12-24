import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isSameOrigin, jsonError } from "@/lib/http";
import { kernelServerFetch } from "@/lib/kernelServer";
import { decodeSession, readSessionCookie, clearSessionCookie } from "@/lib/session";
import { ssoConfig } from "@/lib/ssoConfig";
import { logoutUrl } from "@/lib/yowauth-sso";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return jsonError("Requête refusée.", 403);

  const session = decodeSession(readSessionCookie(request.cookies));
  if (session) {
    await kernelServerFetch("/api/auth/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${session.refreshToken ?? session.token}` }
    }).catch(() => undefined);
  }

  // Le navigateur doit aussi fermer la session du portail YowAuth, sinon « Connexion »
  // le reconnecterait aussitôt sans rien demander.
  const config = ssoConfig();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin;
  const portalLogout = config ? logoutUrl(config, `${site}/`) : null;

  const result = NextResponse.json({ success: true, logoutUrl: portalLogout });
  clearSessionCookie(result);
  return result;
}