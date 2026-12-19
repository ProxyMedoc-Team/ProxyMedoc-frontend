import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isSameOrigin, jsonError } from "@/lib/http";
import { SESSION_COOKIE, decodeSession } from "@/lib/session";

const FORWARDABLE_REQUEST_HEADERS = [
  "accept",
  "accept-language",
  "content-type",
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
  const session = decodeSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) {
    return NextResponse.json({ success: false, message: "Session requise." }, { status: 401 });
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
  headers.set("Authorization", `Bearer ${session.token}`);
  const tenantId = session.tenantId ?? process.env.KERNEL_TENANT_ID;
  if (tenantId) headers.set("X-Tenant-Id", tenantId);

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

  return new NextResponse(response.body, {
    status: response.status,
    headers: responseHeaders
  });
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
