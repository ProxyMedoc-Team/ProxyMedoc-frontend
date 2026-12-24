import "server-only";
import { kernelServerFetch } from "@/lib/kernelServer";
import {
  SESSION_RENEW_THRESHOLD_SECONDS,
  decodeExpiredSession,
  decodeSession,
  sessionExpiry,
  type SessionPayload
} from "@/lib/sessionCore";

export type SessionResolution = {
  session: SessionPayload | null;
  /** Non null si un renouvellement PX-005 a réussi : le cookie doit être réécrit. */
  renewed: SessionPayload | null;
  /** Vrai si un cookie existait mais n'a pas pu être renouvelé. */
  expired: boolean;
};

/** Tente POST /api/auth/refresh sur le noyau avec le refresh_token du cookie HttpOnly (PX-005). */
export async function renewSession(session: SessionPayload): Promise<SessionPayload | null> {
  if (!session.refreshToken) return null;
  try {
    const response = await kernelServerFetch("/api/auth/refresh", {
      method: "POST",
      headers: { Authorization: `Bearer ${session.refreshToken}` }
    });
    if (!response.ok) return null;
    const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    const accessToken = typeof body?.access_token === "string" ? body.access_token : null;
    if (!accessToken) return null;
    return {
      token: accessToken,
      refreshToken:
        typeof body?.refresh_token === "string" ? body.refresh_token : session.refreshToken,
      actorId: typeof body?.user_id === "string" ? body.user_id : session.actorId,
      tenantId: typeof body?.tenant_id === "string" ? body.tenant_id : session.tenantId,
      activeSpace: session.activeSpace,
      exp: sessionExpiry(accessToken)
    };
  } catch {
    return null;
  }
}

export async function resolveSession(raw: string | undefined): Promise<SessionResolution> {
  const current = decodeSession(raw);
  if (current && current.exp - Math.floor(Date.now() / 1000) > SESSION_RENEW_THRESHOLD_SECONDS) {
    return { session: current, renewed: null, expired: false };
  }
  const candidate = current ?? decodeExpiredSession(raw);
  if (candidate?.refreshToken) {
    const refreshed = await renewSession(candidate);
    if (refreshed) return { session: refreshed, renewed: refreshed, expired: false };
  }
  return { session: current, renewed: null, expired: Boolean(raw) && !current };
}
