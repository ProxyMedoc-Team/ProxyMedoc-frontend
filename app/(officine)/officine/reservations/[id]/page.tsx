import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReservationActions } from "@/features/pharmacy/ReservationActions";
import { ReservationMessages } from "@/features/reservations/ReservationMessages";
import { ReservationTimeline } from "@/features/reservations/ReservationTimeline";
import {
  formatDateTime,
  formatFcfa,
  lineTotal,
  reservationStatusLabel,
  reservationStatusTone
} from "@/features/reservations/types";
import { requireSession } from "@/lib/dal";
import { avecPrixOfficine, lireReservation } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Réservation officine"
};

type PageProps = {
  params: Promise<{ id: string }>;
};

const PANNEAUX: Record<string, { titre: string; texte: string }> = {
  EN_ATTENTE: {
    titre: "Nouvelle demande.",
    texte: "Validez si vous pouvez servir ce médicament : les boîtes seront bloquées pour le patient. Sinon, refusez en donnant le motif."
  },
  VALIDE: {
    titre: "À retirer.",
    texte: "Le patient vient au comptoir avec son numéro de réservation. Enregistrez le retrait au moment de la remise."
  },
  RETIREE: {
    titre: "Retirée.",
    texte: "Les médicaments ont été remis au patient. Aucune action n'est nécessaire."
  }
};

export default async function OfficineReservationPage({ params }: PageProps) {
  const { id } = await params;
  const session = await requireSession();
  const result = await lireReservation(session, id);

  if (!result.ok && result.status === 404) notFound();

  if (!result.ok) {
    return (
      <div className="espace espace--serre">
        <Link className="espace__retour" href="/officine">
          ← File d&apos;attente
        </Link>
        <p className="alert alert--error" role="alert">
          Cette réservation ne peut pas être chargée pour le moment.
        </p>
      </div>
    );
  }

  const reservation = await avecPrixOfficine(session, result.data);
  const terminee = ["ANNULEE", "EXPIREE", "REFUSEE"].includes(reservation.status);
  const panneau = PANNEAUX[reservation.status] ?? {
    titre: `${reservationStatusLabel(reservation.status)}.`,
    texte: "Cette réservation est close et ne peut plus être traitée."
  };

  return (
    <div className="espace espace--serre">
      <Link className="espace__retour" href="/officine">
        ← File d&apos;attente
      </Link>

      <div className="detail">
        <section className="detail__principal">
          <div className="encart encart--large">
            <div className="detail__ligne-haute">
              <span className="detail__numero">
                Réservation patient · n° {reservation.id}
              </span>
              <span className={`badge ${reservationStatusTone(reservation.status)}`}>
                {reservationStatusLabel(reservation.status)}
              </span>
            </div>
            <h1>{reservation.patientName ?? "Patient"}</h1>
            <dl className="detail__chiffres">
              <div>
                <dt>Créée le</dt>
                <dd>{formatDateTime(reservation.createdAt)}</dd>
              </div>
              <div>
                <dt>Valable jusqu&apos;au</dt>
                <dd>{formatDateTime(reservation.expiresAt)}</dd>
              </div>
              <div>
                <dt>Total</dt>
                <dd className="price">{formatFcfa(reservation.totalFcfa)}</dd>
              </div>
            </dl>
          </div>

          <div className="encart encart--large">
            <h2>Progression</h2>
            {terminee ? (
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
          </div>

          <div className="detail__medicaments">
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
          </div>

          <ReservationMessages reservationId={reservation.id} space="OFFICINE" />
        </section>

        <aside className="detail__cote panneau" aria-label="Actions sur la réservation">
          <h2>{panneau.titre}</h2>
          <p className="panneau__texte">{panneau.texte}</p>
          <ReservationActions reservationId={reservation.id} status={reservation.status} />
        </aside>
      </div>
    </div>
  );
}
