import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Espace plateforme"
};

export default function PlateformePage() {
  return (
    <div className="stack">
      <header className="stack stack--tight">
        <span className="eyebrow">Espace plateforme</span>
        <h1>Votre espace plateforme.</h1>
        <p className="lead">
          Les outils d&apos;administration et de suivi de la plateforme seront disponibles dans une
          prochaine étape.
        </p>
      </header>

      <section className="card stack stack--tight">
        <h2>Espace en préparation</h2>
        <p className="small muted">
          Utilisez le sélecteur d&apos;espace de l&apos;en-tête pour revenir à votre contexte actif à
          tout moment.
        </p>
        <div className="row">
          <Link className="button button--ghost" href="/compte/profil">
            Voir mon profil
          </Link>
          <Link className="button button--ghost" href="/compte">
            Retour à l&apos;espace patient
          </Link>
        </div>
      </section>
    </div>
  );
}
