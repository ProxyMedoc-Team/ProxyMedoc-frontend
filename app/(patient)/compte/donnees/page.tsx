import type { Metadata } from "next";
import { ProfilOnglets } from "@/components/layout/ProfilOnglets";
import { DemanderEffacementButton } from "@/features/patient/DemanderEffacementButton";
import { formatDateTime } from "@/features/reservations/types";
import {
  demandeEffacementEnAttente,
  statutEffacementLabel
} from "@/lib/proxymedoc/mapping";
import { requireSession } from "@/lib/dal";
import { lireEffacements } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mes données"
};

const TONS_STATUT: Record<string, string> = {
  EN_ATTENTE: "badge--warning",
  ACCEPTEE: "badge--success",
  REFUSEE: "badge--danger"
};

export default async function DonneesPage() {
  const session = await requireSession();
  const result = await lireEffacements(session);
  const demandes = (result.ok ? result.data : [])
    .slice()
    .sort((a, b) => (b.creeLe ?? "").localeCompare(a.creeLe ?? ""));
  const enAttente = demandeEffacementEnAttente(demandes);

  return (
    <div className="espace espace--serre">
      <header className="espace__tete">
        <div>
          <h1>Mon profil.</h1>
          <p className="espace__lead">
            Exportez vos données ou demandez l&apos;effacement de votre compte.
          </p>
        </div>
      </header>
      <ProfilOnglets actif="donnees" />

      <section className="encart encart--large" aria-labelledby="titre-export-donnees">
        <h2 id="titre-export-donnees">Télécharger mes données</h2>
        <p className="small muted">
          Vous recevez un fichier JSON contenant votre profil, vos ordonnances, vos réservations et
          leurs messages, vos alertes, vos signalements, vos notifications, vos reçus et l&apos;historique
          de vos demandes d&apos;effacement.
        </p>
        <div className="row">
          {/* Téléchargement avec Content-Disposition du backend, pas une navigation de page. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a className="button button--primary" href="/api/app/api/patients/me/export">
            Télécharger mes données (JSON)
          </a>
        </div>
      </section>

      <section className="stack" aria-labelledby="titre-effacement">
        <div>
          <h2 id="titre-effacement">Effacement de mes données</h2>
          <p className="small muted">
            Une demande est examinée par un administrateur, qui motive sa décision. Si elle est
            acceptée, votre compte est anonymisé et vous ne pouvez plus vous connecter. Les données
            que la réglementation impose de conserver restent rattachées au compte anonymisé.
          </p>
        </div>

        {!result.ok ? (
          <p className="alert alert--error" role="alert">
            Vos demandes d&apos;effacement ne peuvent pas être chargées pour le moment.
          </p>
        ) : demandes.length === 0 ? (
          <p className="empty">Aucune demande d&apos;effacement pour le moment.</p>
        ) : (
          demandes.map(demande => (
            <article className="encart encart--large" key={demande.id}>
              <div className="detail__ligne-haute">
                <h3>Demande n° {demande.id}</h3>
                <span className={`badge ${TONS_STATUT[demande.statut] ?? "badge--soft"}`}>
                  {statutEffacementLabel(demande.statut)}
                </span>
              </div>
              <dl className="detail__chiffres">
                <div>
                  <dt>Demandée le</dt>
                  <dd>{formatDateTime(demande.creeLe)}</dd>
                </div>
                {demande.decideLe ? (
                  <div>
                    <dt>Décidée le</dt>
                    <dd>{formatDateTime(demande.decideLe)}</dd>
                  </div>
                ) : null}
              </dl>
              {demande.motifDemande ? (
                <p className="small muted">Votre motif : {demande.motifDemande}</p>
              ) : null}
              {demande.motifDecision ? (
                <p className="small muted">Motif de la décision : {demande.motifDecision}</p>
              ) : null}
            </article>
          ))
        )}

        {result.ok && !enAttente ? <DemanderEffacementButton /> : null}
      </section>
    </div>
  );
}
