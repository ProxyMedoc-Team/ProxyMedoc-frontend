const DEFAULT_TIMEOUT_MS = 8_000;

/** Soit des données, soit la raison de l'échec (code HTTP). */
export type PublicResult<T> = { ok: true; data: T } | { ok: false; status: number };

function backendUrl(): string {
  return (process.env.BACKEND_URL ?? "http://localhost:8080").replace(/\/$/, "");
}

/** Appel authentifié aux lectures publiques du backend (D-LAND4 : recherche réservée aux comptes). */
export async function fetchPublicResult<T>(path: string, token: string): Promise<PublicResult<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  try {
    const response = await fetch(`${backendUrl()}${path}`, {
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        "X-Requested-With": "Proxymedoc",
        "X-Active-Space": "MOI"
      },
      signal: controller.signal
    });
    if (!response.ok) return { ok: false, status: response.status };
    return { ok: true, data: (await response.json()) as T };
  } catch {
    // Backend injoignable, délai dépassé ou réponse illisible.
    return { ok: false, status: 502 };
  } finally {
    clearTimeout(timer);
  }
}

/** Version simplifiée, pour les pages qui ne distinguent pas les erreurs. */
export async function fetchPublic<T>(path: string, token: string): Promise<T | null> {
  const result = await fetchPublicResult<T>(path, token);
  return result.ok ? result.data : null;
}
