import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isSameOrigin, jsonError } from "@/lib/http";
import {
  clearSessionCookie,
  encodeSession,
  readSessionCookie,
  sessionCookieOptions,
  setSessionCookie
} from "@/lib/session";
import { resolveSession } from "@/lib/sessionRefresh";
import {
  STRIPPED_RESPONSE_HEADERS,
  buildKernelHeaders,
  defaultKernelBaseUrl,
  isPathAllowed
} from "./kernelPolicy";

/**
 * BFF Kernel : le SEUL endroit où la clé API serveur peut être utilisée pour le navigateur,
 * et uniquement après vérification de la session et du périmètre d'URL autorisé.
 */
export async function proxyKernelRequest(request: NextRequest, path: string[]): Promise<NextResponse> {
  if (!["GET", "HEAD"].includes(request.method) && !isSameOrigin(request)) {
    return jsonError("Requête refusée.", 403, { errorCode: "SAME_ORIGIN_REQUIRED" });
  }

  const resolution = await resolveSession(readSessionCookie(request.cookies));
  const session = resolution.session;
  if (!session) {
    return jsonError("Session requise ou expirée.", 401, { errorCode: "SESSION_EXPIRED" });
  }

  const suffix = path.join("/");
  if (!isPathAllowed(suffix)) {
    return jsonError("Chemin Kernel non autorisé par le BFF.", 403, { errorCode: "PATH_NOT_ALLOWED" });
  }

  const target = `${defaultKernelBaseUrl()}/${suffix}${request.nextUrl.search}`;
  const body = ["GET", "HEAD"].includes(request.method) ? undefined : await request.arrayBuffer();

  const response = await fetch(target, {
    method: request.method,
    headers: buildKernelHeaders(request.headers, session.token),
    body,
    cache: "no-store",
    redirect: "manual"
  }).catch(() => null);

  if (!response) {
    return jsonError("Le service Kernel est momentanément injoignable.", 502);
  }

  const responseHeaders = new Headers(response.headers);
  for (const name of STRIPPED_RESPONSE_HEADERS) responseHeaders.delete(name);

  const proxied = new NextResponse(response.body, {
    status: response.status,
    headers: responseHeaders
  });
  if (response.status === 401) {
    clearSessionCookie(proxied);
  } else if (resolution.renewed) {
    setSessionCookie(proxied, encodeSession(resolution.renewed), sessionCookieOptions());
  }
  return proxied;
}
