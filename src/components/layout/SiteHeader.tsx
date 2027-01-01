import Link from "next/link";
import { BrandMark } from "@/components/layout/BrandMark";
import { DesktopNav, MobileNav, type NavItem } from "@/components/layout/NavMenu";
import { landingPathForSpace } from "@/features/spaces/types";
import { getSession, normalizeActiveSpace } from "@/lib/session";

// Liens publics de la maquette.
const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Accueil", match: "exact" },
  { href: "/#etapes", label: "Comment ça marche", match: "none" },
  { href: "/rechercher", label: "Rechercher", match: "prefix" },
  { href: "/officines", label: "Officines", match: "prefix" }
];

export async function SiteHeader() {
  const session = await getSession();
  const espaceHref = session ? landingPathForSpace(normalizeActiveSpace(session.activeSpace)) : "/connexion";

  return (
    <header className="site-header">
      <div className="container">
        <div className="site-header__bar">
          <Link className="brand" href="/" aria-label="ProxyMédoc, retour à l'accueil">
            <BrandMark />
            <span className="brand__name">ProxyMédoc</span>
          </Link>
          <DesktopNav items={NAV_ITEMS} label="Navigation principale" />
          <div className="site-actions">
            {session ? (
              <Link className="button button--primary" href={espaceHref}>
                Mon espace
              </Link>
            ) : (
              <>
                <Link className="button button--ghost hide-xs" href="/connexion">
                  Connexion
                </Link>
                <Link className="button button--ink" href="/inscription">
                  S&apos;inscrire
                </Link>
              </>
            )}
            <MobileNav
              items={session ? NAV_ITEMS : [...NAV_ITEMS, { href: "/connexion", label: "Connexion", match: "exact" }]}
              label="Navigation principale"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
