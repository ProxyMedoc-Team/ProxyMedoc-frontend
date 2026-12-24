import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatDateTime,
  formatFcfa,
  lineTotal,
  reservationStatusLabel,
  reservationStatusTone,
  type PatientReservationDetail
} from "@/features/reservations/types";
import { ReservationTimeline } from "@/features/reservations/ReservationTimeline";
import { CancelReservationButton } from "@/features/reservations/CancelReservationButton";
import { DelayResponseButtons } from "@/features/reservations/DelayResponseButtons";
import { requireSession } from "@/lib/dal";
import { authedBackendFetch } from "@/lib/backendSession";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Détail de la réservation"
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ReservationDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await requireSession();
  const result = await authedBackendFetch<PatientReservationDetail>(
    session,
    `/api/patient/reservations/${encodeURIComponent(id)}`
  );

  if (!result.ok && result.status === 404) notFound();

  if (!result.ok) {
    return (
      <div className="stack">
        <Link className="small" href="/compte/reservations">
          ← Mes réservations
        </Link>
        <p className="alert alert--error" role="alert">
          Cette réservation ne peut pas être chargée pour le moment.
        </p>
      </div>
    );
  }

  const { reservation, withdrawalCode } = result.data;
  const canWithdraw = reservation.status === "PRETE";
  const canCancel = ["EN_ATTENTE", "DELAI_PROPOSE", "CONFIRMEE", "EN_PREPARATION", "PRETE"].includes(
    reservation.status
  );
  const failed = ["ANNULEE", "EXPIREE", "REFUSEE"].includes(reservation.status);

  return (
    <div className="stack">
      <Link className="small" href="/compte/reservations">
        ← Mes réservations
      </Link>

      <header className="card stack">
        <div className="row row--between">
          <div>
            <span className="eyebrow">Réservation</span>
            <h1>{reservation.pharmacyName}</h1>
          </div>
          <span className={`badge ${reservationStatusTone(reservation.status)}`}>
            {reservationStatusLabel(reservation.status)}
          </span>
        </div>
        <dl className="detail-grid">
          <dt>Créée le</dt>
          <dd>{formatDateTime(reservation.createdAt)}</dd>
          <dt>Valable jusqu&apos;au</dt>
          <dd>{formatDateTime(reservation.expiresAt)}</dd>
          <dt>Total</dt>
          <dd className="price">{formatFcfa(reservation.totalFcfa)}</dd>
        </dl>
        <div className="row">
          <Link className="button button--ghost" href={`/officines/${reservation.pharmacyId}`}>
            Voir l&apos;officine
          </Link>
          {canWithdraw ? <span className="badge badge--success">Prête au retrait</span> : null}
          {canCancel ? <CancelReservationButton reservationId={reservation.id} /> : null}
        </div>
      </header>

      <div className="dashboard-grid">
        <div className="dashboard-grid__main">
          <section className="card stack">
            <h2>Suivi de la réservation</h2>
            {failed ? (
              <div className="stack stack--tight">
                <p className="alert alert--error" role="alert">
                  Cette réservation est {reservationStatusLabel(reservation.status).toLowerCase()}.
                  Lancez une nouvelle recherche pour trouver une officine disponible.
                </p>
                {reservation.status === "REFUSEE" && reservation.refusalReason ? (
                  <p className="small muted">Motif : {reservation.refusalReason}</p>
                ) : null}
              </div>
            ) : (
              <ReservationTimeline status={reservation.status} />
            )}
            {reservation.status === "DELAI_PROPOSE" ? (
              <div className="stack stack--tight">
                <p className="small muted">
                  L&apos;officine propose une mise à disposition le{" "}
                  {formatDateTime(reservation.proposedReadyAt ?? null)}.
                </p>
                <DelayResponseButtons reservationId={reservation.id} />
              </div>
            ) : null}
          </section>

          <section className="stack">
            <h2>Médicaments</h2>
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
        </div>

        <aside className="dashboard-grid__aside">
          <section className="card stack stack--tight">
            <span className="eyebrow">Retrait</span>
            <h2>Votre code personnel.</h2>
            {withdrawalCode ? (
              <p className="withdrawal-code" role="status" aria-live="polite">
                <strong>{withdrawalCode}</strong>
              </p>
            ) : (
              <p className="small muted">
                Dès que la commande est prête, votre code de retrait apparaîtra ici, dans votre espace
                privé.
              </p>
            )}
            <p className="small muted">
              Présentez ce code à l&apos;officine pour récupérer vos médicaments.
            </p>
            <Link className="button button--ghost button--block" href="/compte/notifications">
              Voir mes notifications
            </Link>
          </section>

          <section className="card card--flat stack stack--tight">
            <h3>Besoin d&apos;aide ?</h3>
            <p className="small muted">
              Contactez directement l&apos;officine pour toute question sur votre réservation.
            </p>
            <Link className="small" href={`/officines/${reservation.pharmacyId}`}>
              Coordonnées de l&apos;officine
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
