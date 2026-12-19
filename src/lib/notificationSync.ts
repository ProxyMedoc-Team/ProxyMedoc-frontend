import "server-only";

const DEFAULT_TIMEOUT_MS = 2_000;

export async function syncNotificationEmail(token: string, email: unknown): Promise<void> {
  if (typeof email !== "string" || !email.trim()) return;
  const backend = (process.env.BACKEND_URL ?? "http://localhost:8080").replace(/\/$/, "");
  const headers = new Headers({
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`
  });
  const tenantId = process.env.KERNEL_TENANT_ID;
  if (tenantId) headers.set("X-Tenant-Id", tenantId);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  try {
    await fetch(`${backend}/api/notifications/contact`, {
      method: "PUT",
      headers,
      body: JSON.stringify({ email: email.trim() }),
      cache: "no-store",
      signal: controller.signal
    });
  } catch {
    return;
  } finally {
    clearTimeout(timer);
  }
}
