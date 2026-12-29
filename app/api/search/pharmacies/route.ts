import type { NextRequest } from "next/server";
import { suggestResponse } from "@/lib/suggestRoute";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return suggestResponse(request, "/api/public/pharmacies/suggest");
}
