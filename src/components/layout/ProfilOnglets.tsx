import Link from "next/link";

/** Onglets « Mon compte » / « Mon dossier » / « Mes données » du profil patient. */
export function ProfilOnglets({ actif }: { actif: "compte" | "dossier" | "donnees" }) {
  return (
    <nav className="tabs" aria-label="Sections du profil">
      <Link className={`tab${actif === "compte" ? " tab--active" : ""}`} href="/compte/profil" aria-current={actif === "compte" ? "page" : undefined}>
        Mon compte
      </Link>
      <Link className={`tab${actif === "dossier" ? " tab--active" : ""}`} href="/compte/dossier" aria-current={actif === "dossier" ? "page" : undefined}>
        Mon dossier
      </Link>
      <Link className={`tab${actif === "donnees" ? " tab--active" : ""}`} href="/compte/donnees" aria-current={actif === "donnees" ? "page" : undefined}>
        Mes données
      </Link>
    </nav>
  );
}
