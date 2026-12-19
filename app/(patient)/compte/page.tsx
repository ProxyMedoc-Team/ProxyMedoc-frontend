import type { Metadata } from "next";
import Link from "next/link";
import {
  activeReservations,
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
  title: "Mon espace"
};

export default async function ComptePage() {
  const session = await requireSession();
  const result = await authedBackendFetch<Reservation[]>(session, "/api/patient/reservations");
  const reservations = result.ok ? result.data : [];
  const active = activeReservations(reservations);
  const ready = reservations.filter(reservation => reservation.status === "PRETE");
  const next = active[0];

  return (
    <div className="stack">
      <header className="stack stack--tight">
        <span className="eyebrow">Espace patient</span>
        <h1>Votre tableau de bord.</h1>
        <p className="lead">Suivez vos réservations et préparez votre passage en officine.</p>
      </header>

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          Vos réservations ne peuvent pas être chargées pour le moment. Réessayez dans un instant.
        </p>
      ) : null}

      <section className="stat-grid" aria-label="Résumé des réservations">
        <Link className="stat" href="/compte/reservations">
          <span className="stat__value">{active.length}</span>
          <span className="stat__label">En cours</span>
        </Link>
        <Link className="stat" href="/compte/reservations">
          <span className="stat__value">{ready.length}</span>
          <span className="stat__label">Prêtes</span>
        </Link>
        <Link className="stat" href="/compte/reservations">
          <span className="stat__value">{reservations.length}</span>
          <span className="stat__label">Total</span>
        </Link>
      </section>

      <div className="dashboard-grid">
        <div className="dashboard-grid__main">
          <section className="stack">
            <div className="row row--between">
              <h2>Réservation en cours</h2>
              <Link className="small" href="/compte/reservations">
                Tout voir
              </Link>
            </div>
            {next ? (
              <Link
                className="card card--link stack stack--tight"
                href={`/compte/reservations/${next.id}`}
              >
                <div className="row row--between">
                  <h3>{next.pharmacyName}</h3>
                  <span className={`badge ${reservationStatusTone(next.status)}`}>
                    {reservationStatusLabel(next.status)}
                  </span>
                </div>
                <p className="small muted">
                  {next.items.length} médicament{next.items.length > 1 ? "s" : ""} ·{" "}
                  {formatFcfa(next.totalFcfa)}
                </p>
                <p className="small muted">Créée le {formatDateTime(next.createdAt)}</p>
              </Link>
            ) : (
              <div className="empty">
                Aucune réservation en cours.{" "}
                <Link href="/rechercher">Rechercher un médicament</Link>
              </div>
            )}
          </section>
        </div>

        <aside className="dashboard-grid__aside">
          <section className="card stack stack--tight">
            <h2>Besoin d&apos;un médicament ?</h2>
            <p className="small muted">
              Comparez les prix et la disponibilité des officines vérifiées de Douala et Yaoundé.
            </p>
            <div className="row">
              <Link className="button button--primary" href="/rechercher">
                Lancer une recherche
              </Link>
              <Link className="button button--ghost" href="/officines">
                Parcourir les officines
              </Link>
            </div>
          </section>

          <section className="card card--flat stack stack--tight">
            <h3>Vous gérez une officine ?</h3>
            <p className="small muted">
              Confirmez les demandes, préparez les commandes et validez les retraits.
            </p>
            <Link className="button button--ghost" href="/officine">
              Ouvrir l&apos;espace officine
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
