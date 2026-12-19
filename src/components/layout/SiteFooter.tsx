import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <p className="small">
          © {new Date().getFullYear()} Proxymedoc · Douala &amp; Yaoundé, Cameroun
        </p>
        <nav className="site-footer__links" aria-label="Liens de pied de page">
          <Link href="/">Accueil</Link>
          <Link href="/rechercher">Rechercher</Link>
          <Link href="/officines">Officines</Link>
          <Link href="/connexion">Connexion</Link>
          <Link href="/inscription">Créer un compte</Link>
        </nav>
        <p className="small">Aucune donnée clinique n&apos;est demandée aux patients.</p>
      </div>
    </footer>
  );
}
