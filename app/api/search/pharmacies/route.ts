import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { PharmacySuggestion } from "@/features/search/types";
import { fetchPublic } from "@/lib/publicBackend";
import { SESSION_COOKIE, decodeSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const session = decodeSession(request.cookies.get(SESSION_COOKIE)?.value);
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

  const data = await fetchPublic<PharmacySuggestion[]>(
    `/api/public/pharmacies/suggest?${params.toString()}`,
    session.token
  );
  return NextResponse.json(data ?? []);
}
