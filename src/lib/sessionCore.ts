import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "pm_session";

function readPositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

/**
 * Durée de vie du cookie de session (contient access + refresh token).
 * Longue par défaut pour éviter les déconnexions pendant le développement ;
 * surchargeable via SESSION_COOKIE_TTL_SECONDS (secondes).
 */
export const SESSION_COOKIE_TTL_SECONDS = readPositiveIntEnv(
  "SESSION_COOKIE_TTL_SECONDS",
  30 * 24 * 60 * 60
);
/** Compat : ancienne constante, désormais alignée sur la durée du cookie. */
export const SESSION_TTL_SECONDS = SESSION_COOKIE_TTL_SECONDS;
/** On renouvelle l'access token avant son échéance pour éviter une interruption visible. */
export const SESSION_RENEW_THRESHOLD_SECONDS = readPositiveIntEnv(
  "SESSION_RENEW_THRESHOLD_SECONDS",
  120
);

export const ACTIVE_SPACES = ["MOI", "MEDECIN", "OFFICINE", "PLATEFORME"] as const;
export type ActiveSpace = (typeof ACTIVE_SPACES)[number];

export function isActiveSpace(value: unknown): value is ActiveSpace {
  return (
    typeof value === "string" &&
    (ACTIVE_SPACES as readonly string[]).includes(value.trim().toUpperCase())
  );
}

/** Espace actif d'une session ; « MOI » par défaut pour les sessions antérieures au Lot 1. */
export function normalizeActiveSpace(value: unknown): ActiveSpace {
  return isActiveSpace(value) ? (value.trim().toUpperCase() as ActiveSpace) : "MOI";
}

export type SessionPayload = {
  token: string;
  refreshToken?: string | null;
  actorId?: string;
  tenantId?: string;
  /** Contexte d'espace validé côté serveur (Lot 1). Optionnel pour compatibilité descendante. */
  activeSpace?: string;
  exp: number;
};

function secret(): string {
  const value = process.env.SESSION_SECRET?.trim();
  if (value && value.length >= 16) return value;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET doit contenir au moins 16 caractères.");
  }
  return "dev-only-proxymedoc-session-secret";
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

export function sessionCookieOptions(maxAge = SESSION_COOKIE_TTL_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge
  };
}

export function encodeSession(payload: SessionPayload): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${sign(body)}`;
}

function readSignedPayload(raw: string | undefined): SessionPayload | null {
  if (!raw) return null;
  const [body, signature] = raw.split(".");
  if (!body || !signature) return null;
  const expected = Buffer.from(sign(body));
  const provided = Buffer.from(signature);
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed?.token || typeof parsed.exp !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function decodeSession(raw: string | undefined): SessionPayload | null {
  const parsed = readSignedPayload(raw);
  if (!parsed || parsed.exp <= Math.floor(Date.now() / 1000)) return null;
  return parsed;
}

/** Lecture interne du refresh_token d'un cookie expiré, uniquement pour tenter PX-005. */
export function decodeExpiredSession(raw: string | undefined): SessionPayload | null {
  return readSignedPayload(raw);
}

/** Échéance locale de l'access token (sert à déclencher le refresh). */
export function sessionExpiry(token: string): number {
  return tokenExpiry(token);
}

export function tokenExpiry(token: string): number {
  const fallback = Math.floor(Date.now() / 1000) + SESSION_COOKIE_TTL_SECONDS;
  const parts = token.split(".");
  if (parts.length !== 3) return fallback;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as {
      exp?: unknown;
    };
    return typeof payload.exp === "number" ? payload.exp : fallback;
  } catch {
    return fallback;
  }
}

/**
 * Les navigateurs ignorent un cookie d'environ 4 Ko ou plus. La session (deux jetons) dépasse
 * cette taille : elle est donc découpée en pm_session.0, pm_session.1, etc.
 */
const CHUNK_SIZE = 3500;
const MAX_CHUNKS = 5;

type CookieReader = { get(name: string): { value: string } | undefined };
type CookieWriter = {
  cookies: { set(name: string, value: string, options: ReturnType<typeof sessionCookieOptions>): unknown };
};

export function readSessionCookie(store: CookieReader): string | undefined {
  let value = "";
  for (let i = 0; i < MAX_CHUNKS; i++) {
    const chunk = store.get(`${SESSION_COOKIE}.${i}`)?.value;
    if (!chunk) break;
    value += chunk;
  }
  return value || undefined;
}

export function setSessionCookie(
  response: CookieWriter,
  value: string,
  options = sessionCookieOptions()
): void {
  if (value.length > CHUNK_SIZE * MAX_CHUNKS) {
    throw new Error("Session trop volumineuse pour les cookies.");
  }
  for (let i = 0; i < MAX_CHUNKS; i++) {
    const chunk = value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
    // Les morceaux devenus inutiles sont effacés.
    response.cookies.set(`${SESSION_COOKIE}.${i}`, chunk, chunk ? options : { ...options, maxAge: 0 });
  }
}

export function clearSessionCookie(response: CookieWriter): void {
  setSessionCookie(response, "", sessionCookieOptions(0));
}