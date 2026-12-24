import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReservationActions, WithdrawalForm } from "@/features/pharmacy/ReservationActions";
import { ReservationTimeline } from "@/features/reservations/ReservationTimeline";
import {
  formatDateTime,
  formatFcfa,
  lineTotal,
  reservationStatusLabel,
  reservationStatusTone,
  shortReference,
  type Reservation
} from "@/features/reservations/types";
import { authedBackendFetch } from "@/lib/backendSession";
import { requireSession } from "@/lib/dal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Réservation officine"
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function OfficineReservationPage({ params }: PageProps) {
  const { id } = await params;
  const session = await requireSession();
  const result = await authedBackendFetch<Reservation>(
    session,
    `/api/pharmacy/reservations/${encodeURIComponent(id)}`,
    "OFFICINE"
  );

  if (!result.ok && result.status === 404) notFound();

  if (!result.ok) {
    return (
      <div className="stack">
        <Link className="small" href="/officine">
          ← File d&apos;attente
        </Link>
        <p className="alert alert--error" role="alert">
          Cette réservation ne peut pas être chargée pour le moment.
        </p>
      </div>
    );
  }

  const reservation = result.data;

  return (
    <div className="stack">
      <Link className="small" href="/officine">
        ← File d&apos;attente
      </Link>

      <header className="card stack">
        <div className="row row--between">
          <div>
            <span className="eyebrow">Réservation patient</span>
            <h1>{reservation.pharmacyName}</h1>
          </div>
          <span className={`badge ${reservationStatusTone(reservation.status)}`}>
            {reservationStatusLabel(reservation.status)}
          </span>
        </div>
        <dl className="detail-grid">
          <dt>Patient</dt>
          <dd>{shortReference(reservation.patientActorId)}</dd>
          <dt>Créée le</dt>
          <dd>{formatDateTime(reservation.createdAt)}</dd>
          <dt>Valable jusqu&apos;au</dt>
          <dd>{formatDateTime(reservation.expiresAt)}</dd>
          {reservation.proposedReadyAt ? (
            <>
              <dt>Mise à disposition proposée</dt>
              <dd>{formatDateTime(reservation.proposedReadyAt)}</dd>
            </>
          ) : null}
          <dt>Total</dt>
          <dd className="price">{formatFcfa(reservation.totalFcfa)}</dd>
        </dl>
        <ReservationActions reservationId={reservation.id} status={reservation.status} />
      </header>

      <section className="card stack">
        <h2>Progression</h2>
        {["ANNULEE", "EXPIREE", "REFUSEE"].includes(reservation.status) ? (
          <div className="stack stack--tight">
            <p className="alert alert--error" role="alert">
              Cette réservation est {reservationStatusLabel(reservation.status).toLowerCase()} et ne
              peut plus être traitée.
            </p>
            {reservation.status === "REFUSEE" && reservation.refusalReason ? (
              <p className="small muted">Motif : {reservation.refusalReason}</p>
            ) : null}
          </div>
        ) : (
          <ReservationTimeline status={reservation.status} />
        )}
      </section>

      <section className="stack">
        <h2>Médicaments demandés</h2>
        <ul className="offer-list">
          {reservation.items.map(item => (
            <li className="offer" key={item.medicineId}>
              <div className="stack stack--tight">
                <h3>{item.medicineName}</h3>
                <p className="small muted">
                  {item.quantity} × {formatFcfa(item.unitPriceFcfa)}
                </p>
              </div>
              <p className="price">{formatFcfa(lineTotal(item))}</p>
            </li>
          ))}
        </ul>
      </section>

      {reservation.status === "PRETE" ? (
        <section className="card stack">
          <WithdrawalForm reservationId={reservation.id} />
        </section>
      ) : null}
    </div>
  );
}
