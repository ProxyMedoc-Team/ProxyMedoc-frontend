import Link from "next/link";

type Espace = "public" | "patient" | "officine";

/** Liens du pied de page, par espace (composant Pied de la maquette). */
const LIENS: Record<Espace, { href: string; label: string }[]> = {
  public: [
    { href: "/", label: "Accueil" },
    { href: "/#etapes", label: "Comment ça marche" },
    { href: "/connexion", label: "Connexion" },
    { href: "/inscription", label: "Créer un compte" }
  ],
  patient: [
    { href: "/compte", label: "Tableau de bord" },
    { href: "/compte/reservations", label: "Réservations" },
    { href: "/rechercher", label: "Rechercher" },
    { href: "/compte/profil", label: "Profil" }
  ],
  officine: [
    { href: "/officine", label: "Demandes" },
    { href: "/officine/stock", label: "Stock" },
    { href: "/officine/notifications", label: "Notifications" }
  ]
};

export function SiteFooter({ espace = "public" }: { espace?: Espace }) {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <span className="site-footer__name">ProxyMédoc</span>
          <span>© {new Date().getFullYear()} · Cameroun · Aucune donnée clinique n&apos;est demandée aux patients.</span>
        </div>
        <nav className="site-footer__links" aria-label="Liens de pied de page">
          {LIENS[espace].map(lien => (
            <Link key={lien.href} href={lien.href}>
              {lien.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
