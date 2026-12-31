import type { Metadata } from "next";
import Link from "next/link";
import {
  activeReservations,
  closedReservations,
  formatDateTime,
  reservationStatusLabel,
  reservationStatusTone,
  type Reservation
} from "@/features/reservations/types";
import { requireSession } from "@/lib/dal";
import { lireReservations } from "@/lib/proxymedoc/serveur";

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
  const result = await lireReservations(session);
  const reservations = result.ok ? result.data : [];
  const tab = selectedTab((await searchParams).onglet);

  // Les réservations à retirer d'abord, puis les plus récentes.
  const inProgress = activeReservations(reservations).sort((a, b) => {
    const left = a.status === "VALIDE" ? 0 : 1;
    const right = b.status === "VALIDE" ? 0 : 1;
    return left !== right ? left - right : newestFirst(a, b);
  });
  const finished = closedReservations(reservations).sort(newestFirst);
  const list = tab === "terminees" ? finished : inProgress;

  return (
    <div className="espace espace--serre">
      <header className="espace__tete">
        <h1>Mes réservations.</h1>
        <Link className="button button--contour" href="/rechercher">
          Nouvelle réservation
        </Link>
      </header>

      <nav className="tabs" aria-label="Filtrer les réservations">
        <Link
          className={`tab${tab === "en-cours" ? " tab--active" : ""}`}
          href="/compte/reservations"
          aria-current={tab === "en-cours" ? "page" : undefined}
        >
          En cours <span className="tab__nombre">{inProgress.length}</span>
        </Link>
        <Link
          className={`tab${tab === "terminees" ? " tab--active" : ""}`}
          href="/compte/reservations?onglet=terminees"
          aria-current={tab === "terminees" ? "page" : undefined}
        >
          Terminées <span className="tab__nombre">{finished.length}</span>
        </Link>
      </nav>

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          Vos réservations ne peuvent pas être chargées pour le moment.
        </p>
      ) : null}

      {result.ok && list.length === 0 ? (
        <p className="empty">
          {tab === "terminees" ? (
            "Aucune réservation dans cette liste."
          ) : (
            <>
              Aucune réservation en cours. <Link href="/rechercher">Rechercher un médicament</Link>
            </>
          )}
        </p>
      ) : null}

      {list.length > 0 ? (
        <ul className="tickets">
          {list.map(reservation => (
            <li key={reservation.id} className="ticket ticket--liste">
              <div className="ticket__haut">
                <div className="ticket--liste__tete">
                  <div>
                    <h2>{reservation.pharmacyName}</h2>
                    <span className="muted">Réservation n° {reservation.id}</span>
                  </div>
                  <span className={`badge ${reservationStatusTone(reservation.status)}`}>
                    {reservationStatusLabel(reservation.status)}
                  </span>
                </div>
                <ul className="ticket--liste__lignes">
                  {reservation.items.map(item => (
                    <li key={item.medicineId}>
                      <span>
                        {item.medicineName} × {item.quantity}
                      </span>
                    </li>
                  ))}
                </ul>
                {reservation.status === "VALIDE" ? (
                  <p className="small">
                    À retirer avant le <strong>{formatDateTime(reservation.expiresAt)}</strong>.
                  </p>
                ) : null}
              </div>
              <div className="ticket__bas ticket--liste__bas">
                <span className="small muted">
                  {reservation.status === "REFUSEE" && reservation.refusalReason
                    ? `Motif : ${reservation.refusalReason}`
                    : `Créée le ${formatDateTime(reservation.createdAt)}`}
                </span>
                <Link className="accueil-lien" href={`/compte/reservations/${reservation.id}`}>
                  Voir le détail →
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
