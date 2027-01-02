import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  formatDateTime,
  formatFcfa,
  lineTotal,
  reservationStatusLabel,
  reservationStatusTone,
} from "@/features/reservations/types";
import { ReservationTimeline } from "@/features/reservations/ReservationTimeline";
import { ReservationMessages } from "@/features/reservations/ReservationMessages";
import { CancelReservationButton } from "@/features/reservations/CancelReservationButton";
import { requireSession } from "@/lib/dal";
import { avecPrixPublic, lireReservation } from "@/lib/proxymedoc/serveur";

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
  const result = await lireReservation(session, id);

  if (!result.ok && result.status === 404) notFound();

  if (!result.ok) {
    return (
      <div className="espace espace--serre">
        <Link className="espace__retour" href="/compte/reservations">
          ← Mes réservations
        </Link>
        <p className="alert alert--error" role="alert">
          Cette réservation ne peut pas être chargée pour le moment.
        </p>
      </div>
    );
  }

  const reservation = await avecPrixPublic(session, result.data);
  // Le patient peut annuler tant que la réservation n'est pas retirée (EN_ATTENTE ou VALIDE).
  const canCancel = ["EN_ATTENTE", "VALIDE"].includes(reservation.status);
  const failed = ["ANNULEE", "EXPIREE", "REFUSEE"].includes(reservation.status);

  return (
    <div className="espace espace--serre">
      <Link className="espace__retour" href="/compte/reservations">
        ← Mes réservations
      </Link>

      <div className="detail">
        <section className="detail__principal">
          <div className="encart encart--large">
            <div className="detail__ligne-haute">
              <span className="detail__numero">Réservation n° {reservation.id}</span>
              <span className={`badge ${reservationStatusTone(reservation.status)}`}>
                {reservationStatusLabel(reservation.status)}
              </span>
            </div>
            <h1>{reservation.pharmacyName}</h1>
            <dl className="detail__chiffres">
              <div>
                <dt>Créée le</dt>
                <dd>{formatDateTime(reservation.createdAt)}</dd>
              </div>
              <div>
                <dt>À retirer avant</dt>
                <dd>{formatDateTime(reservation.expiresAt)}</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd className="price">{formatFcfa(reservation.totalFcfa)}</dd>
              </div>
            </dl>
            <div className="row">
              <Link className="button button--soft" href={`/officines/${reservation.pharmacyId}`}>
                Voir l&apos;officine
              </Link>
              {canCancel ? <CancelReservationButton reservationId={reservation.id} /> : null}
            </div>
          </div>

          <div className="encart encart--large">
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
          </div>

          <ReservationMessages reservationId={reservation.id} space="MOI" />

          <div className="detail__medicaments">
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
          </div>
        </section>

        <aside className="detail__cote">
          <div className="ticket ticket--code">
            <div className="ticket__haut">
              <h2>Au comptoir</h2>
              <p className="ticket__numero ticket__numero--grand">
                <span>N° de réservation</span>
                <strong>{reservation.id}</strong>
              </p>
            </div>
            <div className="ticket__bas ticket--code__bas">
              <p className="small muted">
                {reservation.status === "VALIDE"
                  ? `Présentez-vous avant le ${formatDateTime(reservation.expiresAt)} et donnez ce numéro au comptoir.`
                  : reservation.status === "EN_ATTENTE"
                    ? "Attendez que l'officine valide la demande avant de vous déplacer."
                    : "Cette réservation n'est plus active."}
              </p>
            </div>
          </div>
          <div className="encart encart--menthe">
            <strong>Besoin d&apos;aide ?</strong>
            <span className="small">
              Contactez directement l&apos;officine pour toute question sur votre réservation.
            </span>
            <Link className="button button--ink" href={`/officines/${reservation.pharmacyId}`}>
              Coordonnées de l&apos;officine
            </Link>
          </div>
          <Link className="accueil-lien" href="/compte/notifications">
            Voir mes notifications →
          </Link>
        </aside>
      </div>
    </div>
  );
}
