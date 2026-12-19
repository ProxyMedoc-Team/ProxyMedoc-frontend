import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isSameOrigin, jsonError } from "@/lib/http";
import { kernelServerFetch } from "@/lib/kernelServer";
import { SESSION_COOKIE, decodeSession, sessionCookieOptions } from "@/lib/session";

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return jsonError("Requête refusée.", 403);

  const session = decodeSession(request.cookies.get(SESSION_COOKIE)?.value);
  if (session) {
    await kernelServerFetch("/api/auth/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${session.token}` }
    }).catch(() => undefined);
  }

  const result = NextResponse.json({ success: true });
  result.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(0), maxAge: 0 });
  return result;
}
