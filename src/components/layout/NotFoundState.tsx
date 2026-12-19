import Link from "next/link";

export function NotFoundState() {
  return (
    <div className="narrow stack">
      <span className="eyebrow">Page introuvable</span>
      <h1>Cette page n&apos;existe pas.</h1>
      <p className="lead">
        Le lien est peut-être incomplet ou la page a été déplacée. Reprenez depuis l&apos;accueil ou
        lancez une nouvelle recherche.
      </p>
      <div className="row">
        <Link className="button button--primary" href="/">
          Retour à l&apos;accueil
        </Link>
        <Link className="button button--ghost" href="/rechercher">
          Rechercher un médicament
        </Link>
      </div>
    </div>
  );
}
