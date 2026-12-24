import type { Metadata } from "next";
import Link from "next/link";
import { ProfilePanel } from "@/features/patient/ProfilePanel";
import { ProfessionalDossierSummary } from "@/features/professionals/ProfessionalDossierSummary";
import type { ProfessionalDossier } from "@/features/professionals/types";
import { authedBackendFetch } from "@/lib/backendSession";
import { requireSession } from "@/lib/dal";
import { normalizeActiveSpace } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mon profil"
};

export default async function ProfilPage() {
  const session = await requireSession();
  const activeSpace = normalizeActiveSpace(session.activeSpace);
  const dossierResult = await authedBackendFetch<ProfessionalDossier | null>(
    session,
    "/api/professionals/me",
    activeSpace
  );
  const dossier = dossierResult.ok ? dossierResult.data : null;

  return (
    <div className="stack">
      <header className="stack stack--tight">
        <span className="eyebrow">Profil</span>
        <h1>Votre compte.</h1>
        <p className="lead">
          Les informations d&apos;identité sont gérées par le service d&apos;identité Proxymedoc.
        </p>
      </header>

      <ProfilePanel actorId={session.actorId ?? null} />

      {!dossierResult.ok && dossierResult.status !== 404 ? (
        <p className="alert alert--error" role="alert">
          Votre dossier professionnel ne peut pas être chargé pour le moment.
        </p>
      ) : null}

      {dossier ? (
        <ProfessionalDossierSummary dossier={dossier} />
      ) : (
        <section className="card stack" aria-labelledby="devenir-pro-heading">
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
            <Link className="button button--ghost" href="/compte/dossier-professionnel?kind=PHARMACIEN">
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

      <section className="card stack stack--tight">
        <h2>Mon dossier</h2>
        <p className="small muted">
          Consultez vos informations minimales et l&apos;historique de vos commandes passées.
        </p>
        <Link className="button button--ghost" href="/compte/dossier">
          Mon dossier et mon historique
        </Link>
      </section>

      <div className="card stack stack--tight">
        <h2>Confidentialité</h2>
        <p className="small muted">
          Proxymedoc ne conserve aucune donnée clinique. Vos réservations se limitent aux
          médicaments, quantités et prix nécessaires au retrait.
        </p>
      </div>
    </div>
  );
}
