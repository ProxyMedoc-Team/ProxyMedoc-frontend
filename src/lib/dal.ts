import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, decodeSession, decodeExpiredSession } from "@/lib/session";

export const requireSession = cache(async () => {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  const session = decodeSession(raw);
  if (!session) {
    redirect(decodeExpiredSession(raw) ? "/session-expiree" : "/connexion");
  }
  return session;
});
