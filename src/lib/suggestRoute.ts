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
import { versSuggestions, versSuggestionsOfficines } from "@/lib/proxymedoc/mapping";

type Genre = "medicaments" | "officines";

/** Logique commune aux suggestions de médicaments et de pharmacies. */
export async function suggestResponse(request: NextRequest, genre: Genre) {
  // resolveSession renouvelle le jeton s'il arrive à échéance.
  const { session, renewed } = await resolveSession(readSessionCookie(request.cookies));
  if (!session) {
    return NextResponse.json({ success: false, message: "Session requise." }, { status: 401 });
  }

  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length < 3) {
    return NextResponse.json([]);
  }

  // Médicaments : GET /api/medicaments/search-advanced?q= ; officines : liste validée filtrée par nom.
  const backendPath =
    genre === "medicaments"
      ? `/api/medicaments/search-advanced?${new URLSearchParams({ q: query })}`
      : "/api/pharmacies/validated";
  const brut = await fetchPublicResult<unknown>(backendPath, session.token);
  const result = brut.ok
    ? {
        ok: true as const,
        data: genre === "medicaments" ? versSuggestions(brut.data).slice(0, 8) : versSuggestionsOfficines(brut.data, query)
      }
    : brut;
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
