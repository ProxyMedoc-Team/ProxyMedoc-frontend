/**
 * Politique du BFF Kernel — fail-closed.
 *
 * La clé `KERNEL_API_KEY` est un secret de serveur : elle ne doit jamais être ajoutée à une requête
 * anonyme, ni pour un chemin hors du périmètre explicitement déclaré, ni pour une identité
 * utilisateur non vérifiée.
 */

/** En-têtes de la requête navigateur qu'on accepte de relayer au Kernel (allow-list). */
export const FORWARDABLE_REQUEST_HEADERS = [
  "accept",
  "accept-language",
  "content-type",
  "x-organization-id",
  "x-agency-id"
];

/** En-têtes de réponse à ne jamais renvoyer tels quels au navigateur. */
export const STRIPPED_RESPONSE_HEADERS = [
  "content-encoding",
  "content-length",
  "transfer-encoding",
  "connection"
];

const UNSAFE_PATH = /(?:\.\.|%(?:2e|2f|5c|00|25)|[\\\x00-\x1f])/i;

export function defaultKernelBaseUrl(): string {
  return (process.env.KERNEL_BASE_URL ?? "https://kernel-core.yowyob.com").replace(/\/$/, "");
}

/** Périmètre allow-list : absent ou vide = aucun chemin autorisé. */
export function allowedPathPrefixes(): string[] {
  const raw = process.env.KERNEL_ALLOWED_PATH_PREFIXES;
  if (!raw) return [];
  return raw
    .split(",")
    .map(prefix => prefix.trim().replace(/^\/+|\/+$/g, ""))
    .filter(Boolean);
}

/** Bloque la traversée de chemin (y compris encodée) et tout endpoint hors périmètre déclaré. */
export function isPathAllowed(suffix: string): boolean {
  if (!suffix || UNSAFE_PATH.test(suffix)) return false;
  const prefixes = allowedPathPrefixes();
  if (prefixes.length === 0) return false;
  return prefixes.some(prefix => suffix === prefix || suffix.startsWith(`${prefix}/`));
}

export type HeaderReader = { get(name: string): string | null };

/**
 * Construit les en-têtes Kernel. Sans `sessionToken` vérifié, aucune identité ni clé serveur
 * n'est ajoutée : `Authorization`, `X-Client-Id`, `X-Api-Key` et `X-Tenant-Id` sont toujours
 * dérivés côté serveur, jamais recopiés du navigateur.
 */
export function buildKernelHeaders(requestHeaders: HeaderReader, sessionToken: string | null): Headers {
  const headers = new Headers();
  for (const name of FORWARDABLE_REQUEST_HEADERS) {
    const value = requestHeaders.get(name);
    if (value) headers.set(name, value);
  }
  if (!sessionToken) return headers;

  headers.set("Authorization", `Bearer ${sessionToken}`);
  const clientId = process.env.KERNEL_CLIENT_ID;
  const apiKey = process.env.KERNEL_API_KEY;
  const tenantId = process.env.KERNEL_TENANT_ID;
  if (clientId) headers.set("X-Client-Id", clientId);
  if (apiKey) headers.set("X-Api-Key", apiKey);
  if (tenantId) headers.set("X-Tenant-Id", tenantId);

  return headers;
}
