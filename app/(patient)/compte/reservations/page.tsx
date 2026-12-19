import type { Metadata } from "next";
import Link from "next/link";
import {
  activeReservations,
  closedReservations,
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
  title: "Mes réservations"
};

type PageProps = {
  searchParams: Promise<{ onglet?: string | string[] }>;
};

function selectedTab(value: string | string[] | undefined): "en-cours" | "terminees" {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw === "terminees" ? "terminees" : "en-cours";
}

function newestFirst(a: Reservation, b: Reservation): number {
  const left = a.createdAt ? new Date(a.createdAt).getTime() : 0;
  const right = b.createdAt ? new Date(b.createdAt).getTime() : 0;
  return right - left;
}

export default async function ReservationsPage({ searchParams }: PageProps) {
  const session = await requireSession();
  const result = await authedBackendFetch<Reservation[]>(session, "/api/patient/reservations");
  const reservations = result.ok ? result.data : [];
  const tab = selectedTab((await searchParams).onglet);

  const inProgress = activeReservations(reservations).sort((a, b) => {
    const left = a.status === "DELAI_PROPOSE" ? 0 : 1;
    const right = b.status === "DELAI_PROPOSE" ? 0 : 1;
    return left !== right ? left - right : newestFirst(a, b);
  });
  const finished = closedReservations(reservations).sort(newestFirst);
  const list = tab === "terminees" ? finished : inProgress;

  return (
    <div className="stack">
      <header className="row row--between">
        <div className="stack stack--tight">
          <span className="eyebrow">Réservations</span>
          <h1>Mes réservations.</h1>
        </div>
        <Link className="button button--ghost" href="/rechercher">
          Nouvelle recherche
        </Link>
      </header>

      <nav className="tabs" aria-label="Filtrer les réservations">
        <Link
          className={`tab${tab === "en-cours" ? " tab--active" : ""}`}
          href="/compte/reservations"
          aria-current={tab === "en-cours" ? "page" : undefined}
        >
          En cours ({inProgress.length})
        </Link>
        <Link
          className={`tab${tab === "terminees" ? " tab--active" : ""}`}
          href="/compte/reservations?onglet=terminees"
          aria-current={tab === "terminees" ? "page" : undefined}
        >
          Terminées
        </Link>
      </nav>

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          Vos réservations ne peuvent pas être chargées pour le moment.
        </p>
      ) : null}

      {result.ok && list.length === 0 ? (
        tab === "terminees" ? (
          <div className="empty">Aucune réservation terminée pour le moment.</div>
        ) : (
          <div className="empty">
            Aucune réservation en cours.{" "}
            <span className="muted">Recherchez un médicament pour en réserver un.</span>{" "}
            <Link href="/rechercher">Rechercher un médicament</Link>
          </div>
        )
      ) : null}

      {list.length > 0 ? (
        <ul className="result-list result-list--cards">
          {list.map(reservation => (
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
              {reservation.status === "DELAI_PROPOSE" ? (
                <Link
                  className="button button--primary"
                  href={`/compte/reservations/${reservation.id}`}
                >
                  Répondre
                </Link>
              ) : (
                <Link
                  className="button button--ghost"
                  href={`/compte/reservations/${reservation.id}`}
                >
                  Voir le détail
                </Link>
              )}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
