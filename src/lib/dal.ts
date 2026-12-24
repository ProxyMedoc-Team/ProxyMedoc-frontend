import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { decodeSession, decodeExpiredSession, readSessionCookie } from "@/lib/session";

export const requireSession = cache(async () => {
  const store = await cookies();
  const raw = readSessionCookie(store);
  const session = decodeSession(raw);
  if (!session) {
    redirect(decodeExpiredSession(raw) ? "/session-expiree" : "/connexion");
  }
  return session;
});