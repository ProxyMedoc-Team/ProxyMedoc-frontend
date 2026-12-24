import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Espace médecin"
};

export default function MedecinPage() {
  return (
    <div className="stack">
      <header className="stack stack--tight">
        <span className="eyebrow">Espace médecin</span>
        <h1>Votre espace médecin.</h1>
        <p className="lead">
          Les fonctions d&apos;émission et de transmission d&apos;ordonnances seront disponibles dans
          une prochaine étape.
        </p>
      </header>

      <section className="card stack stack--tight">
        <h2>Espace en préparation</h2>
        <p className="small muted">
          Votre dossier professionnel est vérifié par l&apos;équipe Proxymedoc avant l&apos;ouverture
          des fonctionnalités médecin.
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
