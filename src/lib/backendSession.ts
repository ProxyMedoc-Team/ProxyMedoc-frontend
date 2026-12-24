import "server-only";
import { normalizeActiveSpace, type ActiveSpace, type SessionPayload } from "@/lib/session";

const DEFAULT_TIMEOUT_MS = 8_000;

export type BackendResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number };

export type BackendJsonResult<T> =
  | { ok: true; status: number; data: T | null }
  | { ok: false; status: number; data: Record<string, unknown> | null };

function backendUrl(): string {
  return (process.env.BACKEND_URL ?? "http://localhost:8080").replace(/\/$/, "");
}

/** Appel métier authentifié depuis un composant serveur ou une route BFF. */
export async function authedBackendFetch<T>(
  session: SessionPayload,
  path: string,
  space: ActiveSpace = normalizeActiveSpace(session.activeSpace)
): Promise<BackendResult<T>> {
  const headers = new Headers({
    Accept: "application/json",
    "X-Requested-With": "Proxymedoc",
    "X-Active-Space": space
  });
  headers.set("Authorization", `Bearer ${session.token}`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  try {
    const response = await fetch(`${backendUrl()}${path}`, {
      cache: "no-store",
      headers,
      signal: controller.signal
    });
    if (!response.ok) return { ok: false, status: response.status };
    return { ok: true, data: (await response.json()) as T };
  } catch {
    return { ok: false, status: 502 };
  } finally {
    clearTimeout(timer);
  }
}

/** Variante JSON pour les mutations (POST) avec lecture du corps d'erreur métier. */
export async function authedBackendJson<T>(
  session: SessionPayload,
  path: string,
  body: unknown,
  space: ActiveSpace = normalizeActiveSpace(session.activeSpace)
): Promise<BackendJsonResult<T>> {
  const headers = new Headers({
    Accept: "application/json",
    "Content-Type": "application/json",
    "X-Requested-With": "Proxymedoc",
    "X-Active-Space": space
  });
  headers.set("Authorization", `Bearer ${session.token}`);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  try {
    const response = await fetch(`${backendUrl()}${path}`, {
      method: "POST",
      cache: "no-store",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal
    });
    const parsed = (await response.json().catch(() => null)) as unknown;
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        data:
          parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
            ? (parsed as Record<string, unknown>)
            : null
      };
    }
    return { ok: true, status: response.status, data: (parsed as T | null) ?? null };
  } catch {
    return { ok: false, status: 502, data: null };
  } finally {
    clearTimeout(timer);
  }
}
