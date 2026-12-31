import type { Metadata } from "next";
import Link from "next/link";
import { ProfilOnglets } from "@/components/layout/ProfilOnglets";
import { ProfilePanel } from "@/features/patient/ProfilePanel";
import { ProfessionalDossierSummary } from "@/features/professionals/ProfessionalDossierSummary";
import { lireDossier } from "@/lib/proxymedoc/serveur";
import { requireSession } from "@/lib/dal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mon profil"
};

export default async function ProfilPage() {
  const session = await requireSession();
  const dossierResult = await lireDossier(session);
  const dossier = dossierResult.ok ? dossierResult.data : null;

  return (
    <div className="espace espace--serre">
      <header className="espace__tete">
        <div>
          <h1>Mon profil.</h1>
          <p className="espace__lead">
            Votre nom, votre e-mail et votre téléphone sont gérés par YowAuth, le service
            d&apos;identité Yowyob.
          </p>
        </div>
      </header>
      <ProfilOnglets actif="compte" />

      <div className="detail">
        <div className="detail__principal">
          <ProfilePanel actorId={session.actorId ?? null} />
        </div>
        <aside className="detail__cote">
          <div className="encart encart--menthe">
            <strong>Sécurité</strong>
            <span className="small">Mot de passe et sessions gérés par YowAuth.</span>
          </div>
          <div className="encart">
            <h2>Confidentialité</h2>
            <p className="small muted">
              ProxyMédoc ne conserve aucune donnée clinique. Vos réservations se limitent aux
              médicaments, quantités et prix nécessaires au retrait.
            </p>
          </div>
        </aside>
      </div>

      {!dossierResult.ok && dossierResult.status !== 404 ? (
        <p className="alert alert--error" role="alert">
          Votre dossier professionnel ne peut pas être chargé pour le moment.
        </p>
      ) : null}

      {dossier ? (
        <ProfessionalDossierSummary dossier={dossier} />
      ) : (
        <section className="encart encart--large" aria-labelledby="devenir-pro-heading">
          <div className="stack stack--tight">
            <h2 id="devenir-pro-heading">Dossier professionnel</h2>
            <p className="small muted">
              Vous exercez une profession de santé ? Constituez votre dossier pour accéder à
              l&apos;espace correspondant après validation.
            </p>
          </div>
          <div className="row">
            <Link className="button button--primary" href="/compte/dossier-professionnel?kind=MEDECIN">
              Devenir médecin
            </Link>
            <Link className="button button--contour" href="/compte/dossier-professionnel?kind=PHARMACIEN">
              Devenir pharmacien
            </Link>
          </div>
          <div>
            <Link className="small" href="/compte/dossier-professionnel">
              Déposer une pièce justificative
            </Link>
          </div>
        </section>
      )}

    </div>
  );
}
