import type { Metadata } from "next";
import Link from "next/link";
import {
  formatDateTime,
  formatFcfa,
  reservationStatusLabel,
  reservationStatusTone,
  shortReference,
  type Reservation
} from "@/features/reservations/types";
import { authedBackendFetch } from "@/lib/backendSession";
import { requireSession } from "@/lib/dal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "File d'attente officine"
};

const FILTERS = [
  { label: "Toutes", value: "" },
  { label: "À confirmer", value: "EN_ATTENTE" },
  { label: "Réponse attendue", value: "DELAI_PROPOSE" },
  { label: "Acceptées", value: "CONFIRMEE" },
  { label: "En préparation", value: "EN_PREPARATION" },
  { label: "Prêtes", value: "PRETE" },
  { label: "Retirées", value: "RETIREE" },
  { label: "Refusées", value: "REFUSEE" }
];

type PageProps = {
  searchParams: Promise<{ status?: string | string[] }>;
};

function selectedStatus(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && FILTERS.some(filter => filter.value === raw) ? raw : "";
}

export default async function OfficineQueuePage({ searchParams }: PageProps) {
  const status = selectedStatus((await searchParams).status);
  const session = await requireSession();
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  const result = await authedBackendFetch<Reservation[]>(
    session,
    `/api/pharmacy/reservations${query}`,
    "OFFICINE"
  );
  const reservations = result.ok ? result.data : [];

  return (
    <div className="stack">
      <header className="stack stack--tight">
        <span className="eyebrow">Espace officine</span>
        <h1>Tableau de bord officine</h1>
        <p className="lead">
          Consultez les demandes qui attendent une action et suivez leur préparation.
        </p>
      </header>

      {result.ok ? (
        <section className="dashboard-grid" aria-label="Résumé des demandes">
          <Link className="card stack stack--tight" href="/officine?status=EN_ATTENTE">
            <span className="eyebrow">À confirmer</span>
            <strong className="heading-xl">
              {reservations.filter(reservation => reservation.status === "EN_ATTENTE").length}
            </strong>
          </Link>
          <Link className="card stack stack--tight" href="/officine?status=DELAI_PROPOSE">
            <span className="eyebrow">Délais proposés</span>
            <strong className="heading-xl">
              {reservations.filter(reservation => reservation.status === "DELAI_PROPOSE").length}
            </strong>
          </Link>
          <Link className="card stack stack--tight" href="/officine?status=EN_PREPARATION">
            <span className="eyebrow">En préparation</span>
            <strong className="heading-xl">
              {reservations.filter(reservation => reservation.status === "EN_PREPARATION").length}
            </strong>
          </Link>
          <Link className="card stack stack--tight" href="/officine?status=PRETE">
            <span className="eyebrow">Prêtes au retrait</span>
            <strong className="heading-xl">
              {reservations.filter(reservation => reservation.status === "PRETE").length}
            </strong>
          </Link>
        </section>
      ) : null}

      <nav className="tabs" aria-label="Filtrer les réservations">
        {FILTERS.map(filter => {
          const active = status === filter.value;
          return (
            <Link
              key={filter.value || "all"}
              className={`tab${active ? " tab--active" : ""}`}
              href={filter.value ? `/officine?status=${filter.value}` : "/officine"}
              aria-current={active ? "page" : undefined}
            >
              {filter.label}
            </Link>
          );
        })}
      </nav>

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          {result.status === 403
            ? "Votre compte n'est pas rattaché à une officine active."
            : "Les réservations ne peuvent pas être chargées pour le moment."}
        </p>
      ) : null}

      {result.ok && reservations.length === 0 ? (
        <div className="empty">
          Aucune réservation dans cette vue. Les nouvelles demandes apparaîtront ici.
        </div>
      ) : null}

      {reservations.length > 0 ? (
        <ul className="result-list result-list--cards">
          {reservations.map(reservation => (
            <li key={reservation.id} className="result-card">
              <div className="result-card__head">
                <div>
                  <h2>
                    {reservation.items.map(item => item.medicineName).join(", ") ||
                      "Réservation"}
                  </h2>
                  <p className="small muted">
                    Patient {shortReference(reservation.patientActorId)} ·{" "}
                    {reservation.items.length} ligne{reservation.items.length > 1 ? "s" : ""} ·{" "}
                    {formatFcfa(reservation.totalFcfa)}
                  </p>
                </div>
                <span className={`badge ${reservationStatusTone(reservation.status)}`}>
                  {reservationStatusLabel(reservation.status)}
                </span>
              </div>
              <p className="small muted">
                {reservation.pharmacyName} · Créée le {formatDateTime(reservation.createdAt)}
              </p>
              <Link
                className="button button--ghost"
                href={`/officine/reservations/${reservation.id}`}
              >
                Ouvrir
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
