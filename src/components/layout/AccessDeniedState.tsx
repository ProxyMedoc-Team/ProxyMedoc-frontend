import Link from "next/link";
import { getSession } from "@/lib/session";

/** Écran 8.2 — Accès refusé (403). */
export async function AccessDeniedState() {
  const session = await getSession();

  return (
    <div className="narrow stack">
      <span className="eyebrow">Accès refusé</span>
      <h1>Accès refusé</h1>
      <p className="lead">Votre espace actuel ne donne pas accès à cette page.</p>
      <div className="row">
        {session ? (
          <>
            <Link className="button button--primary" href="/compte">
              Retourner à Moi
            </Link>
            <Link className="button button--ghost" href="/">
              Retour à l&apos;accueil
            </Link>
          </>
        ) : (
          <Link className="button button--primary" href="/connexion">
            Se connecter
          </Link>
        )}
      </div>
      <p className="small muted">
        Le serveur vérifie les droits à chaque accès, même si un bouton était affiché.
      </p>
    </div>
  );
}
