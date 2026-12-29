import "server-only";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { fetchPublicResult } from "@/lib/publicBackend";
import {
  clearSessionCookie,
  encodeSession,
  readSessionCookie,
  sessionCookieOptions,
  setSessionCookie
} from "@/lib/session";
import { resolveSession } from "@/lib/sessionRefresh";

/** Logique commune aux suggestions de médicaments et de pharmacies. */
export async function suggestResponse(request: NextRequest, backendPath: string) {
  // resolveSession renouvelle le jeton s'il arrive à échéance.
  const { session, renewed } = await resolveSession(readSessionCookie(request.cookies));
  if (!session) {
    return NextResponse.json({ success: false, message: "Session requise." }, { status: 401 });
  }

  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length < 3) {
    return NextResponse.json([]);
  }

  const params = new URLSearchParams({ q: query, limit: "8" });
  const city = request.nextUrl.searchParams.get("city")?.trim();
  if (city) params.set("city", city);

  const result = await fetchPublicResult<unknown>(`${backendPath}?${params.toString()}`, session.token);
  // En cas d'échec, on transmet le code HTTP au lieu d'une liste vide.
  const response = result.ok
    ? NextResponse.json(result.data)
    : NextResponse.json({ success: false }, { status: result.status });

  if (!result.ok && result.status === 401) {
    clearSessionCookie(response);
  } else if (renewed) {
    setSessionCookie(response, encodeSession(renewed), sessionCookieOptions());
  }
  return response;
}
