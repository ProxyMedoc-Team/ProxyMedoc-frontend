import Link from "next/link";
import { getSession } from "@/lib/session";

export async function SiteHeader() {
  const session = await getSession();

  return (
    <header className="site-header">
      <div className="container site-header__bar">
        <Link className="brand" href="/" aria-label="Proxymedoc, retour à l'accueil">
          <span className="brand__mark" aria-hidden="true">
            +
          </span>
          <span className="brand__name">Proxymedoc</span>
        </Link>
        <div className="site-actions">
          {session ? (
            <Link className="button button--primary" href="/compte">
              Mon espace
            </Link>
          ) : (
            <>
              <Link className="button button--ghost" href="/connexion">
                Connexion
              </Link>
              <Link className="button button--primary" href="/inscription">
                S&apos;inscrire
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
