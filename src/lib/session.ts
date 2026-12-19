import { cookies } from "next/headers";
import { SESSION_TTL_SECONDS, decodeSession, SESSION_COOKIE } from "@/lib/sessionCore";

export { SESSION_COOKIE, SESSION_TTL_SECONDS, encodeSession, decodeSession, tokenExpiry } from "@/lib/sessionCore";
export type { SessionPayload } from "@/lib/sessionCore";

export function sessionCookieOptions(maxAge = SESSION_TTL_SECONDS) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge
  };
}

export async function getSession() {
  const store = await cookies();
  return decodeSession(store.get(SESSION_COOKIE)?.value);
}
