import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { authedBackendJson } from "@/lib/backendSession";
import { isSameOrigin, jsonError } from "@/lib/http";
import {
  SESSION_COOKIE,
  encodeSession,
  isActiveSpace,
  normalizeActiveSpace,
  sessionCookieOptions
} from "@/lib/session";
import { resolveSession } from "@/lib/sessionRefresh";

type SwitchResponse = {
  activeSpace?: unknown;
  landingPath?: unknown;
};

function safeLandingPath(value: unknown, space: string): string {
  if (
    typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\")
  ) {
    return value;
  }
  if (space === "OFFICINE") return "/officine";
  if (space === "PLATEFORME") return "/plateforme";
  if (space === "MEDECIN") return "/medecin";
  return "/compte";
}

/** Change l'espace actif revalidé par le backend, puis réécrit le cookie de session signé. */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return jsonError("Requête refusée.", 403);
  }

  const resolution = await resolveSession(request.cookies.get(SESSION_COOKIE)?.value);
  const session = resolution.session;
  if (!session) {
    return jsonError("Session requise ou expirée.", 401, { errorCode: "SESSION_EXPIRED" });
  }

  const body = (await request.json().catch(() => null)) as { space?: unknown } | null;
  if (!body || !isActiveSpace(body.space)) {
    return jsonError("Espace demandé invalide.", 400);
  }
  const requestedSpace = normalizeActiveSpace(body.space);
  const currentSpace = normalizeActiveSpace(session.activeSpace);

  // Le backend revalide l'appartenance à l'espace (PX-016/022) et renvoie l'atterrissage.
  const result = await authedBackendJson<SwitchResponse>(
    session,
    "/api/spaces/switch",
    { space: requestedSpace },
    currentSpace
  );

  if (!result.ok) {
    if (result.status === 401) {
      const response = jsonError("Session expirée.", 401, { errorCode: "SESSION_EXPIRED" });
      response.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(0), maxAge: 0 });
      return response;
    }
    const message =
      typeof result.data?.message === "string" && result.data.message.trim()
        ? result.data.message
        : "Changement d'espace refusé.";
    return jsonError(message, result.status);
  }

  const activeSpace = isActiveSpace(result.data?.activeSpace)
    ? normalizeActiveSpace(result.data.activeSpace)
    : requestedSpace;
  const landingPath = safeLandingPath(result.data?.landingPath, activeSpace);
  const nextSession = {
    ...(resolution.renewed ?? session),
    activeSpace
  };
  const maxAge = Math.max(1, nextSession.exp - Math.floor(Date.now() / 1000));

  const response = NextResponse.json({ activeSpace, landingPath });
  response.cookies.set(SESSION_COOKIE, encodeSession(nextSession), sessionCookieOptions(maxAge));
  return response;
}
