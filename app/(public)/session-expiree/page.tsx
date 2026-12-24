import type { Metadata } from "next";
import Link from "next/link";
import { safeNext } from "@/lib/ssoConfig";

export const metadata: Metadata = {
  title: "Votre session a expiré"
};

type PageProps = {
  searchParams: Promise<{ next?: string | string[] }>;
};

/** Écran 8.3 — Session expirée, après tentative de renouvellement (PX-005). */
export default async function SessionExpireePage({ searchParams }: PageProps) {
  const raw = (await searchParams).next;
  const next = safeNext(Array.isArray(raw) ? raw[0] : raw);
  const href = `/api/auth/sso/start?next=${encodeURIComponent(next)}`;

  return (
    <div className="narrow stack">
      <span className="eyebrow">Session expirée</span>
      <h1>Votre session a expiré</h1>
      <p className="lead">Reconnectez-vous pour continuer. Vous reviendrez à la page en cours.</p>
      <div className="row">
        {/* <a> : la connexion redirige vers le portail YowAuth (autre site). */}
        <a className="button button--primary" href={href}>
          Se connecter
        </a>
        <Link className="button button--ghost" href="/">
          Retour à l&apos;accueil
        </Link>
      </div>
      <p className="small muted">
        Nous avons tenté de renouveler votre session automatiquement avant de vous demander de
        vous reconnecter.
      </p>
    </div>
  );
}
