import type { Metadata } from "next";
import Link from "next/link";
import { formatDateTime } from "@/features/reservations/types";
import {
  statutSignalementLabel,
  typeSignalementLabel
} from "@/lib/proxymedoc/mapping";
import { requireSession } from "@/lib/dal";
import { lireSignalements } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mes signalements"
};

const TONS_STATUT: Record<string, string> = {
  OUVERT: "badge--warning",
  TRAITE: "badge--success"
};

export default async function SignalementsPage() {
  const session = await requireSession();
  const result = await lireSignalements(session);
  const signalements = result.ok ? result.data : [];

  return (
    <div className="espace espace--serre">
      <Link className="espace__retour" href="/compte">
        ← Mon compte
      </Link>

      <header className="espace__tete">
        <h1>Mes signalements</h1>
        <p className="espace__note">
          Suivez les signalements envoyés aux officines et leurs réponses. L&apos;officine ne voit
          jamais votre identité.
        </p>
      </header>

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          Vos signalements ne peuvent pas être chargés pour le moment.
        </p>
      ) : signalements.length === 0 ? (
        <div className="empty">
          Vous n&apos;avez envoyé aucun signalement.
          <span className="small muted"> Depuis une fiche officine, signalez un prix, un stock ou des horaires inexacts.</span>
          <Link className="button button--primary" href="/officines" style={{ marginTop: 16 }}>
            Voir les officines
          </Link>
        </div>
      ) : (
        <section className="stack" aria-label="Mes signalements">
          {signalements.map(signalement => (
            <article className="encart encart--large" key={signalement.id}>
              <div className="detail__ligne-haute">
                <h2>{typeSignalementLabel(signalement.type)} · signalement n° {signalement.id}</h2>
                <span className={`badge ${TONS_STATUT[signalement.statut] ?? "badge--soft"}`}>
                  {statutSignalementLabel(signalement.statut)}
                </span>
              </div>
              <dl className="detail__chiffres">
                <div>
                  <dt>Envoyé le</dt>
                  <dd>{formatDateTime(signalement.creeLe)}</dd>
                </div>
                {signalement.traiteLe ? (
                  <div>
                    <dt>Traité le</dt>
                    <dd>{formatDateTime(signalement.traiteLe)}</dd>
                  </div>
                ) : null}
              </dl>
              <p className="small muted">Votre message : {signalement.message}</p>
              {signalement.reponse ? (
                <p className="small">Réponse de l&apos;officine : {signalement.reponse}</p>
              ) : null}
              {signalement.pharmacieId ? (
                <div className="row">
                  <Link className="button button--contour" href={`/officines/${encodeURIComponent(signalement.pharmacieId)}`}>
                    Voir l&apos;officine
                  </Link>
                </div>
              ) : null}
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
