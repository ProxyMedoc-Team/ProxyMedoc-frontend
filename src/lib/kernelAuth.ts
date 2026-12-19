export function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export function extractToken(data: unknown): string | null {
  const root = asRecord(data);
  if (!root) return null;
  const nested = asRecord(root.data);
  const candidates = [
    root.accessToken,
    root.token,
    root.access_token,
    root.jwt,
    nested?.accessToken,
    nested?.token,
    nested?.access_token
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.length > 10) return candidate;
  }
  return null;
}

export function extractUser(data: unknown): Record<string, unknown> | null {
  const root = asRecord(data);
  if (!root) return null;
  const nested = asRecord(root.data);
  return (
    asRecord(root.user) ??
    asRecord(root.actor) ??
    asRecord(nested?.user) ??
    asRecord(nested?.actor) ??
    root
  );
}

export function extractMemberships(data: unknown): unknown[] | null {
  const root = asRecord(data);
  if (!root) return null;
  const nested = asRecord(root.data);
  const candidates = [root.memberships, nested?.memberships];
  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
  }
  return null;
}

export function errorMessage(data: unknown, fallback: string): string {
  const root = asRecord(data);
  const nested = asRecord(root?.data);
  const candidates = [root?.message, root?.error_description, nested?.message];
  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim()) return candidate;
  }
  return fallback;
}
