import { cookies } from "next/headers";
import { decodeSession, readSessionCookie } from "@/lib/sessionCore";

export {
  ACTIVE_SPACES,
  SESSION_COOKIE,
  SESSION_RENEW_THRESHOLD_SECONDS,
  SESSION_TTL_SECONDS,
  encodeSession,
  readSessionCookie,
  setSessionCookie,
  clearSessionCookie,
  decodeSession,
  decodeExpiredSession,
  isActiveSpace,
  normalizeActiveSpace,
  sessionCookieOptions,
  sessionExpiry,
  tokenExpiry
} from "@/lib/sessionCore";
export type { ActiveSpace, SessionPayload } from "@/lib/sessionCore";

export async function getSession() {
  const store = await cookies();
  return decodeSession(readSessionCookie(store));
}