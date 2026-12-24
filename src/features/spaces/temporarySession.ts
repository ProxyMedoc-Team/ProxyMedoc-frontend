import type { ActiveSpace } from "@/features/spaces/types";

export const TEMPORARY_SESSION_HEADER = "X-Temporary-Session";

type TemporarySessionResponse = {
  token?: unknown;
};

/**
 * Demande un jeton de session temporaire à usage unique (D-SES1) au backend via le BFF.
 * Le champ `token` obtenu doit être transmis une seule fois dans `X-Temporary-Session`
 * lors de l'appel de stock ou de réservation autorisé.
 */
export async function requestTemporarySession(
  body: Record<string, unknown>,
  space?: ActiveSpace
): Promise<string> {
  const response = await fetch("/api/app/api/spaces/temporary-sessions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(space ? { "X-Active-Space": space } : {})
    },
    body: JSON.stringify(body),
    cache: "no-store"
  });
  const data = (await response.json().catch(() => ({}))) as TemporarySessionResponse;
  if (!response.ok || typeof data.token !== "string" || !data.token.trim()) {
    throw new Error("Session temporaire indisponible.");
  }
  return data.token;
}

export function temporarySessionHeaders(token: string): Record<string, string> {
  return { [TEMPORARY_SESSION_HEADER]: token };
}
