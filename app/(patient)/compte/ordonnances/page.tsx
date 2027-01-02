import type { Metadata } from "next";
import Link from "next/link";
import { AnnulerOrdonnanceButton } from "@/features/ordonnances/AnnulerOrdonnanceButton";
import { EnvoyerOrdonnance } from "@/features/ordonnances/EnvoyerOrdonnance";
import { formatDateTime } from "@/features/reservations/types";
import {
  peutAnnulerOrdonnance,
  statutOrdonnanceLabel
} from "@/lib/proxymedoc/mapping";
import { requireSession } from "@/lib/dal";
import { lireOfficines, lireOrdonnances } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mes ordonnances"
};

const TONS_STATUT: Record<string, string> = {
  EN_ATTENTE: "badge--warning",
  VALIDEE: "badge--info",
  PRETE: "badge--success",
  REFUSEE: "badge--danger",
  ANNULEE: "badge--muted"
};

export default async function OrdonnancesPage() {
  const session = await requireSession();
  const [ordonnances, officines] = await Promise.all([
    lireOrdonnances(session),
    lireOfficines(session)
  ]);

  return (
    <div className="espace espace--serre">
      <Link className="espace__retour" href="/compte">
        ← Mon compte
      </Link>

      <header className="espace__tete">
        <h1>Mes ordonnances</h1>
        <p className="espace__note">
          Envoyez une photo ou un scan de votre ordonnance à l&apos;officine de votre choix, puis suivez son traitement.
        </p>
      </header>

      <EnvoyerOrdonnance officines={officines.ok ? officines.data : []} />

      {!ordonnances.ok ? (
        <p className="alert alert--error" role="alert">
          Vos ordonnances ne peuvent pas être chargées pour le moment.
        </p>
      ) : ordonnances.data.length === 0 ? (
        <div className="empty">
          Aucune ordonnance envoyée pour le moment.
          <span className="small muted"> Vous pouvez en envoyer une ci-dessus.</span>
        </div>
      ) : (
        <section className="stack" aria-label="Ordonnances envoyées">
          {ordonnances.data.map(ordonnance => (
            <article className="encart encart--large" key={ordonnance.id}>
              <div className="detail__ligne-haute">
                <h2>Ordonnance n° {ordonnance.id}</h2>
                <span className={`badge ${TONS_STATUT[ordonnance.statut] ?? "badge--soft"}`}>
                  {statutOrdonnanceLabel(ordonnance.statut)}
                </span>
              </div>
              <dl className="detail__chiffres">
                <div>
                  <dt>Officine</dt>
                  <dd>{ordonnance.pharmacieNom}</dd>
                </div>
                <div>
                  <dt>Envoyée le</dt>
                  <dd>{formatDateTime(ordonnance.dateEnvoi)}</dd>
                </div>
                {ordonnance.resultatVerification ? (
                  <div>
                    <dt>Vérification</dt>
                    <dd>{statutOrdonnanceLabel(ordonnance.resultatVerification)}</dd>
                  </div>
                ) : null}
              </dl>
              {ordonnance.commentairePharmacie ? (
                <p className="small muted">Motif de l&apos;officine : {ordonnance.commentairePharmacie}</p>
              ) : null}
              {ordonnance.doublonSuspect ? (
                <p className="small muted">Un doublon suspect a été signalé par l&apos;officine.</p>
              ) : null}
              <div className="row">
                {ordonnance.fichierDisponible ? (
                  <a
                    className="button button--contour"
                    href={`/api/app/api/ordonnances-papier/${encodeURIComponent(ordonnance.id)}/fichier`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Voir l&apos;ordonnance
                  </a>
                ) : null}
                {peutAnnulerOrdonnance(ordonnance.statut) ? (
                  <AnnulerOrdonnanceButton ordonnanceId={ordonnance.id} />
                ) : null}
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
