import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isSameOrigin, jsonError } from "@/lib/http";
import {
  SESSION_COOKIE,
  encodeSession,
  isActiveSpace,
  normalizeActiveSpace,
  sessionCookieOptions
} from "@/lib/session";
import { resolveSession } from "@/lib/sessionRefresh";

const FORWARDABLE_REQUEST_HEADERS = [
  "accept",
  "accept-language",
  "content-type",
  "x-active-space",
  "x-temporary-session",
  "x-organization-id",
  "x-agency-id"
];

const STRIPPED_RESPONSE_HEADERS = [
  "content-encoding",
  "content-length",
  "transfer-encoding",
  "connection"
];

type RouteContext = {
  params: Promise<{ path: string[] }>;
};

function backendUrl(): string {
  return (process.env.BACKEND_URL ?? "http://localhost:8080").replace(/\/$/, "");
}

async function proxyBackend(request: NextRequest, path: string[]): Promise<NextResponse> {
  if (!["GET", "HEAD"].includes(request.method) && !isSameOrigin(request)) {
    return jsonError("Requête refusée.", 403);
  }
  const resolution = await resolveSession(request.cookies.get(SESSION_COOKIE)?.value);
  const session = resolution.session;
  if (!session) {
    return NextResponse.json(
      { success: false, message: "Session requise ou expirée.", errorCode: "SESSION_EXPIRED" },
      { status: 401 }
    );
  }
  if (path.some(segment => segment === ".." || segment.includes("/") || segment.includes("\\"))) {
    return NextResponse.json(
      { success: false, message: "Chemin non autorisé.", errorCode: "PATH_NOT_ALLOWED" },
      { status: 403 }
    );
  }

  const headers = new Headers();
  for (const name of FORWARDABLE_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  // Le tenant est toujours dérivé côté backend de l'identité authentifiée (D-TECH3) :
  // aucun en-tête X-Tenant-Id client n'est transmis.
  headers.set("Authorization", `Bearer ${session.token}`);
  headers.set("X-Requested-With", "Proxymedoc");
  const requestedSpace = headers.get("X-Active-Space");
  headers.set(
    "X-Active-Space",
    isActiveSpace(requestedSpace)
      ? normalizeActiveSpace(requestedSpace)
      : normalizeActiveSpace(session.activeSpace)
  );

  const target = `${backendUrl()}/${path.join("/")}${request.nextUrl.search}`;
  const body = ["GET", "HEAD"].includes(request.method)
    ? undefined
    : await request.arrayBuffer();

  const response = await fetch(target, {
    method: request.method,
    headers,
    body,
    cache: "no-store",
    redirect: "manual"
  }).catch(() => null);

  if (!response) {
    return NextResponse.json(
      { success: false, message: "Le service métier est momentanément injoignable." },
      { status: 502 }
    );
  }

  const responseHeaders = new Headers(response.headers);
  for (const name of STRIPPED_RESPONSE_HEADERS) responseHeaders.delete(name);

  const proxied = new NextResponse(response.body, {
    status: response.status,
    headers: responseHeaders
  });
  if (response.status === 401) {
    proxied.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(0), maxAge: 0 });
  } else if (resolution.renewed) {
    proxied.cookies.set(SESSION_COOKIE, encodeSession(resolution.renewed), sessionCookieOptions());
  }
  return proxied;
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxyBackend(request, (await context.params).path);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return proxyBackend(request, (await context.params).path);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return proxyBackend(request, (await context.params).path);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return proxyBackend(request, (await context.params).path);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxyBackend(request, (await context.params).path);
}
