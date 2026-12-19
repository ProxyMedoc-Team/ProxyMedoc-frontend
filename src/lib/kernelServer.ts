const DEFAULT_TIMEOUT_MS = 25_000;

export function kernelServerConfigured(): boolean {
  return Boolean(process.env.KERNEL_API_KEY);
}

export async function kernelServerFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const base = (process.env.KERNEL_BASE_URL ?? "https://kernel-core.yowyob.com").replace(/\/$/, "");
  const headers = new Headers(init.headers);
  const clientId = process.env.KERNEL_CLIENT_ID;
  const apiKey = process.env.KERNEL_API_KEY;
  const tenantId = process.env.KERNEL_TENANT_ID;

  if (clientId) headers.set("X-Client-Id", clientId);
  if (apiKey) headers.set("X-Api-Key", apiKey);
  if (tenantId) headers.set("X-Tenant-Id", tenantId);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const configured = Number(process.env.KERNEL_TIMEOUT_MS);
  const timeoutMs = Number.isFinite(configured) && configured > 0 ? configured : DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${base}/${path.replace(/^\//, "")}`, {
      ...init,
      headers,
      cache: "no-store",
      redirect: "manual",
      signal: controller.signal
    });
  } finally {
    clearTimeout(timer);
  }
}
