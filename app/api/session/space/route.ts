import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { authedBackendFetch, authedBackendJson } from "@/lib/backendSession";
import { atterrissage, corpsContexte, messageErreur } from "@/lib/proxymedoc/mapping";
import { isSameOrigin, jsonError } from "@/lib/http";
import { encodeSession, isActiveSpace, normalizeActiveSpace, sessionCookieOptions, readSessionCookie, setSessionCookie, clearSessionCookie } from "@/lib/session";
import { resolveSession } from "@/lib/sessionRefresh";

/** Change le contexte actif côté backend (POST /api/auth/contexte), puis réécrit le cookie de session signé. */
export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return jsonError("Requête refusée.", 403);
  }

  const resolution = await resolveSession(readSessionCookie(request.cookies));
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

  // Le backend décide : on choisit un de ses contextes (patient ou officine) avec POST /api/auth/contexte,
  // qui revalide l'appartenance et vaut dès la requête suivante.
  const contextes = await authedBackendFetch<unknown>(session, "/api/auth/contextes", currentSpace);
  if (!contextes.ok) {
    if (contextes.status === 401) {
      const response = jsonError("Session expirée.", 401, { errorCode: "SESSION_EXPIRED" });
      clearSessionCookie(response);
      return response;
    }
    return jsonError("Vos espaces ne peuvent pas être chargés pour le moment.", contextes.status);
  }
  const corps = corpsContexte(contextes.data, requestedSpace);
  if (!corps) {
    return jsonError("Votre compte n'a pas accès à cet espace.", 403);
  }
  // Médecin et plateforme dépendent du rôle du compte, pas d'un contexte d'officine.
  if (requestedSpace === "MOI" || requestedSpace === "OFFICINE") {
    const result = await authedBackendJson<unknown>(session, "/api/auth/contexte", corps, currentSpace);
    if (!result.ok) {
      if (result.status === 401) {
        const response = jsonError("Session expirée.", 401, { errorCode: "SESSION_EXPIRED" });
        clearSessionCookie(response);
        return response;
      }
      return jsonError(messageErreur(result.data, "Changement d'espace refusé."), result.status);
    }
  }

  const activeSpace = requestedSpace;
  const landingPath = atterrissage(activeSpace);
  const nextSession = {
    ...(resolution.renewed ?? session),
    activeSpace
  };

  const response = NextResponse.json({ activeSpace, landingPath });
  // Garder le cookie longtemps ; le renouvellement de l'access token est géré séparément.
  setSessionCookie(response, encodeSession(nextSession), sessionCookieOptions());
  return response;
}