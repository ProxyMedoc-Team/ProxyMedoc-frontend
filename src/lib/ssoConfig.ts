import type { YowAuthSsoConfig } from "@/lib/yowauth-sso";

export const PENDING_COOKIE = "pm_sso_pending";

/** Construit la config SSO depuis les variables d'environnement (serveur uniquement). */
export function ssoConfig(): YowAuthSsoConfig | null {
  const portalUrl = process.env.YOWAUTH_URL;
  const kernelUrl = process.env.KERNEL_BASE_URL;
  const clientId = process.env.KERNEL_CLIENT_ID;
  const clientSecret = process.env.KERNEL_API_KEY;
  const redirectUri = process.env.YOWAUTH_REDIRECT_URI;
  if (!portalUrl || !kernelUrl || !clientId || !clientSecret || !redirectUri) return null;
  return { portalUrl, kernelUrl, clientId, clientSecret, redirectUri };
}

/** N'accepte qu'un chemin interne : évite qu'on nous fasse rediriger vers un autre site. */
export function safeNext(value: string | null | undefined): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/compte";
}

export function pendingCookieOptions() {
  return {
    httpOnly: true,
    // « lax » est nécessaire : le retour depuis YowAuth est une navigation venant d'un autre site.
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/auth/callback",
    maxAge: 600
  };
}
