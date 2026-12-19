import "server-only";
import type { SessionPayload } from "@/lib/session";

const DEFAULT_TIMEOUT_MS = 8_000;

export type BackendResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number };

function backendUrl(): string {
  return (process.env.BACKEND_URL ?? "http://localhost:8080").replace(/\/$/, "");
}

export async function authedBackendFetch<T>(
  session: SessionPayload,
  path: string
): Promise<BackendResult<T>> {
  const headers = new Headers({ Accept: "application/json" });
  headers.set("Authorization", `Bearer ${session.token}`);
  const tenantId = session.tenantId ?? process.env.KERNEL_TENANT_ID;
  if (tenantId) headers.set("X-Tenant-Id", tenantId);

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
