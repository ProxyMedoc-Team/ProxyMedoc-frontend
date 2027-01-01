import type { Metadata } from "next";
import Link from "next/link";
import {
  formatDateTime,
  reservationStatusLabel,
  reservationStatusTone
} from "@/features/reservations/types";
import { requireSession } from "@/lib/dal";
import { lireAlertesStock, lireReservations } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "File d'attente officine"
};

const FILTERS = [
  { label: "Toutes", value: "" },
  { label: "À valider", value: "EN_ATTENTE" },
  { label: "À retirer", value: "VALIDE" },
  { label: "En préparation", value: "EN_PREPARATION" },
  { label: "Prêtes", value: "PRETE" },
  { label: "Retirées", value: "RETIREE" },
  { label: "Refusées", value: "REFUSEE" },
  { label: "Annulées", value: "ANNULEE" },
  { label: "Expirées", value: "EXPIREE" }
];

const STATS = [
  { label: "À valider", value: "EN_ATTENTE" },
  { label: "À retirer", value: "VALIDE" },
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

function lienFiltre(value: string) {
  return value ? `/officine?status=${value}` : "/officine";
}

export default async function OfficineQueuePage({ searchParams }: PageProps) {
  const status = selectedStatus((await searchParams).status);
  const session = await requireSession();
  // GET /api/reservations (contexte officine) : une seule lecture, filtrée ici pour garder des compteurs justes.
  const [result, alertes] = await Promise.all([lireReservations(session), lireAlertesStock(session)]);
  const toutes = result.ok ? result.data : [];
  const reservations = status ? toutes.filter(reservation => reservation.status === status) : toutes;
  const compter = (value: string) =>
    value ? toutes.filter(reservation => reservation.status === value).length : toutes.length;
  const sousSeuil = alertes.ok ? alertes.data.length : 0;

  return (
    <div className="espace espace--serre">
      <header className="espace__tete">
        <div>
          <h1>Les demandes du jour.</h1>
          <p className="espace__lead">
            Traitez les réservations qui attendent une action et suivez leur préparation.
          </p>
        </div>
        {sousSeuil > 0 ? (
          <Link className="alerte-stock" href="/officine/stock">
            <span className="alerte-stock__point" aria-hidden="true" />
            {sousSeuil} produit{sousSeuil > 1 ? "s" : ""} en alerte de stock
          </Link>
        ) : null}
      </header>

      {result.ok ? (
        <section className="compteurs" aria-label="Résumé des demandes">
          {STATS.map(stat => (
            <Link
              key={stat.value}
              className={`compteur${status === stat.value ? " compteur--actif" : ""}`}
              href={lienFiltre(stat.value)}
              aria-current={status === stat.value ? "page" : undefined}
            >
              <span className="compteur__libelle">{stat.label}</span>
              <strong className="compteur__nombre">{compter(stat.value)}</strong>
            </Link>
          ))}
        </section>
      ) : null}

      <nav className="tabs" aria-label="Filtrer les réservations">
        {FILTERS.map(filter => {
          const active = status === filter.value;
          const nombre = compter(filter.value);
          return (
            <Link
              key={filter.value || "all"}
              className={`tab${active ? " tab--active" : ""}`}
              href={lienFiltre(filter.value)}
              aria-current={active ? "page" : undefined}
            >
              {filter.label}
              {result.ok && nombre > 0 ? <span className="tab__nombre">{nombre}</span> : null}
            </Link>
          );
        })}
      </nav>

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          {result.status === 403
            ? "Votre compte n'est pas rattaché à une officine active. Choisissez l'espace officine dans le sélecteur d'espace."
            : "Les réservations ne peuvent pas être chargées pour le moment."}
        </p>
      ) : null}

      {result.ok && reservations.length === 0 ? (
        <div className="empty">
          {status
            ? "Aucune réservation avec ce statut."
            : "Aucune réservation pour le moment. Les nouvelles demandes apparaîtront ici."}
        </div>
      ) : null}

      {reservations.length > 0 ? (
        <ul className="tickets">
          {reservations.map(reservation => (
            <li key={reservation.id} className="ticket ticket--liste">
              <div className="ticket__haut">
                <div className="ticket--liste__tete">
                  <div>
                    <h2>
                      {reservation.items.map(item => item.medicineName).join(", ") || "Réservation"}
                    </h2>
                    <span className="muted">
                      {reservation.patientName ?? "Patient"} · {reservation.items[0]?.quantity ?? 1} boîte
                      {(reservation.items[0]?.quantity ?? 1) > 1 ? "s" : ""} · n° {reservation.id}
                    </span>
                  </div>
                  <span className={`badge ${reservationStatusTone(reservation.status)}`}>
                    {reservationStatusLabel(reservation.status)}
                  </span>
                </div>
              </div>
              <div className="ticket__bas ticket--liste__bas">
                <span className="small muted">
                  {reservation.status === "VALIDE"
                    ? `À retirer avant le ${formatDateTime(reservation.expiresAt)}`
                    : `Créée le ${formatDateTime(reservation.createdAt)}`}
                </span>
                <Link
                  className="accueil-lien"
                  href={`/officine/reservations/${reservation.id}`}
                  aria-label={`Ouvrir la réservation n° ${reservation.id}`}
                >
                  Ouvrir →
                </Link>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
