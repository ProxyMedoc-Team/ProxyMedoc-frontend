import type { Metadata } from "next";
import Link from "next/link";
import { SupprimerAlerteButton } from "@/features/alertes/SupprimerAlerteButton";
import { formatDateTime } from "@/features/reservations/types";
import {
  formatterZoneAlerte,
  statutAlerteLabel
} from "@/lib/proxymedoc/mapping";
import { requireSession } from "@/lib/dal";
import { lireAlertes } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mes alertes"
};

const TONS_STATUT: Record<string, string> = {
  ACTIVE: "badge--warning",
  DECLENCHEE: "badge--success",
  EXPIREE: "badge--muted"
};

export default async function AlertesPage() {
  const session = await requireSession();
  const result = await lireAlertes(session);
  const alertes = result.ok ? result.data : [];

  return (
    <div className="espace espace--serre">
      <Link className="espace__retour" href="/compte">
        ← Mon compte
      </Link>

      <header className="espace__tete">
        <h1>Mes alertes</h1>
        <p className="espace__note">
          Soyez prévenu dès qu&apos;un médicament redevient disponible près de chez vous. Une alerte
          se déclenche une seule fois et expire après 30 jours (20 alertes actives maximum).
        </p>
      </header>

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          Vos alertes ne peuvent pas être chargées pour le moment.
        </p>
      ) : alertes.length === 0 ? (
        <div className="empty">
          Vous ne suivez aucun médicament pour le moment.
          <span className="small muted"> Lancez une recherche pour créer une alerte.</span>
          <Link className="button button--primary" href="/rechercher" style={{ marginTop: 16 }}>
            Rechercher un médicament
          </Link>
        </div>
      ) : (
        <section className="stack" aria-label="Mes alertes de disponibilité">
          {alertes.map(alerte => (
            <article className="encart encart--large" key={alerte.id}>
              <div className="detail__ligne-haute">
                <h2>{alerte.libelle}</h2>
                <span className={`badge ${TONS_STATUT[alerte.statut] ?? "badge--soft"}`}>
                  {statutAlerteLabel(alerte.statut)}
                </span>
              </div>
              <dl className="detail__chiffres">
                <div>
                  <dt>Zone</dt>
                  <dd>{formatterZoneAlerte(alerte.lat, alerte.lon, alerte.rayonKm)}</dd>
                </div>
                <div>
                  <dt>Créée le</dt>
                  <dd>{formatDateTime(alerte.creeLe)}</dd>
                </div>
                <div>
                  <dt>Expire le</dt>
                  <dd>{formatDateTime(alerte.expireLe)}</dd>
                </div>
                {alerte.declencheeLe ? (
                  <div>
                    <dt>Déclenchée le</dt>
                    <dd>{formatDateTime(alerte.declencheeLe)}</dd>
                  </div>
                ) : null}
              </dl>
              <div className="row">
                {alerte.declencheeLe && alerte.pharmacieId ? (
                  <Link className="button button--contour" href={`/officines/${encodeURIComponent(alerte.pharmacieId)}`}>
                    Voir l&apos;officine
                  </Link>
                ) : null}
                <SupprimerAlerteButton alerteId={alerte.id} />
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
