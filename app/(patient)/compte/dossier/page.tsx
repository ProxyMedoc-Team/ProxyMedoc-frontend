import type { Metadata } from "next";
import Link from "next/link";
import {
  formatDateTime,
  formatFcfa,
  reservationStatusLabel,
  reservationStatusTone,
  type Reservation
} from "@/features/reservations/types";
import { requireSession } from "@/lib/dal";
import { authedBackendFetch } from "@/lib/backendSession";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mon dossier et historique"
};

type PatientProfile = {
  actorId: string;
  birthDate: string | null;
  memberSince: string | null;
};

function formatDate(value: string | null): string {
  if (!value) return "Non renseignée";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Non renseignée";
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeZone: "Africa/Douala"
  }).format(date);
}

export default async function DossierPage() {
  const session = await requireSession();
  const [profileResult, historyResult] = await Promise.all([
    authedBackendFetch<PatientProfile>(session, "/api/patient/profile"),
    authedBackendFetch<Reservation[]>(session, "/api/patient/reservations/history")
  ]);
  const profile = profileResult.ok ? profileResult.data : null;
  const history = historyResult.ok ? historyResult.data : [];

  return (
    <div className="stack">
      <Link className="small" href="/compte/profil">
        ← Mon profil
      </Link>

      <header className="stack stack--tight">
        <span className="eyebrow">Dossier patient</span>
        <h1>Mon dossier et mon historique.</h1>
        <p className="lead">Vos informations minimales et vos commandes passées.</p>
      </header>

      {!profileResult.ok ? (
        <p className="alert alert--error" role="alert">
          Votre dossier ne peut pas être chargé pour le moment.
        </p>
      ) : null}

      {profile ? (
        <section className="card stack">
          <h2>Informations</h2>
          <dl className="detail-grid">
            <dt>Référence de compte</dt>
            <dd>
              <code>{profile.actorId}</code>
            </dd>
            <dt>Date de naissance</dt>
            <dd>{formatDate(profile.birthDate)}</dd>
            <dt>Membre depuis</dt>
            <dd>{formatDate(profile.memberSince)}</dd>
          </dl>
          <p className="small muted">
            Les informations d&apos;identité sont gérées par le service d&apos;identité Proxymedoc.
            Toute correction passe par une demande tracée.
          </p>
        </section>
      ) : null}

      <section className="stack">
        <h2>Historique des commandes</h2>

        {!historyResult.ok ? (
          <p className="alert alert--error" role="alert">
            Votre historique ne peut pas être chargé pour le moment.
          </p>
        ) : null}

        {historyResult.ok && history.length === 0 ? (
          <div className="empty">
            Aucune commande terminée pour le moment.{" "}
            <Link href="/rechercher">Trouver un médicament</Link>
          </div>
        ) : null}

        {history.length > 0 ? (
          <ul className="result-list result-list--cards">
            {history.map(reservation => (
              <li key={reservation.id} className="result-card">
                <div className="result-card__head">
                  <div>
                    <h2>{reservation.pharmacyName}</h2>
                    <p className="small muted">
                      {reservation.items.length} médicament
                      {reservation.items.length > 1 ? "s" : ""} ·{" "}
                      {formatFcfa(reservation.totalFcfa)}
                    </p>
                  </div>
                  <span className={`badge ${reservationStatusTone(reservation.status)}`}>
                    {reservationStatusLabel(reservation.status)}
                  </span>
                </div>
                <p className="small muted">Créée le {formatDateTime(reservation.createdAt)}</p>
                {reservation.status === "REFUSEE" && reservation.refusalReason ? (
                  <p className="small muted">Motif : {reservation.refusalReason}</p>
                ) : null}
                <Link
                  className="button button--ghost"
                  href={`/compte/reservations/${reservation.id}`}
                >
                  Voir le détail
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </div>
  );
}
