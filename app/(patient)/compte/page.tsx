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
import { avecPrixPublic, lireInvitations, lireReservations } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mon espace"
};

function pluriel(n: number, mot: string): string {
  return `${n} ${mot}${n > 1 ? "s" : ""}`;
}

function resume(reservation: Reservation): string {
  return reservation.items.map(item => `${item.medicineName} × ${item.quantity}`).join(", ");
}

export default async function ComptePage() {
  const session = await requireSession();
  const [result, invitations] = await Promise.all([
    lireReservations(session),
    lireInvitations(session)
  ]);
  const reservations = result.ok ? result.data : [];
  const actives = activeReservations(reservations);
  const pretes = actives.filter(reservation => reservation.status === "VALIDE" || reservation.status === "PRETE");
  const retirees = reservations.filter(reservation => reservation.status === "RETIREE");
  const premiere = pretes[0] ?? actives[0];
  const autres = actives.filter(reservation => reservation.id !== premiere?.id).slice(0, 3);
  // Le prix n'est pas dans la réservation : il est lu dans le catalogue de l'officine.
  const vedette = premiere ? await avecPrixPublic(session, premiere) : undefined;

  return (
    <div className="espace">
      <header className="espace__tete">
        <h1>Bonjour.</h1>
        <p className="espace__resume">
          {pretes.length > 0 ? (
            <strong>
              {pluriel(pretes.length, "réservation")} {pretes.length > 1 ? "sont prêtes au retrait" : "est prête au retrait"}.
            </strong>
          ) : (
            <strong>Aucune réservation prête pour le moment.</strong>
          )}{" "}
          <Link href="/compte/reservations">
            {actives.length} en cours · {pluriel(retirees.length, "retirée")}
          </Link>
        </p>
      </header>

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          Vos réservations ne peuvent pas être chargées pour le moment. Réessayez dans un instant.
        </p>
      ) : null}

      <div className="espace__grille">
        <section className="espace__principal" aria-labelledby="titre-vedette">
          {vedette ? (
            <Link className="ticket ticket--carte" href={`/compte/reservations/${vedette.id}`}>
              <div className="ticket__haut">
                <div className="ticket__entete">
                  <span className={`badge ${reservationStatusTone(vedette.status)}`}>
                    {reservationStatusLabel(vedette.status)}
                  </span>
                  <span className="ticket__titre">Ticket de retrait</span>
                </div>
                <h2 id="titre-vedette" className="ticket__officine">
                  {vedette.pharmacyName}
                </h2>
                <p className="ticket__lieu">
                  {resume(vedette)} · {formatFcfa(vedette.totalFcfa)}
                </p>
                {vedette.status === "VALIDE" ? (
                  <p className="ticket__numero">
                    <span>N° de réservation</span>
                    <strong>{vedette.id}</strong>
                  </p>
                ) : (
                  <p className="ticket__attente">
                    L&apos;officine vérifie la disponibilité. Vous serez prévenu dès qu&apos;elle aura validé.
                  </p>
                )}
              </div>
              <div className="ticket__bas ticket__bas--ligne">
                <span>
                  <span className="muted">
                    {vedette.status === "VALIDE" ? "À retirer avant le " : "Créée le "}
                  </span>
                  <strong>
                    {formatDateTime(vedette.status === "VALIDE" ? vedette.expiresAt : vedette.createdAt)}
                  </strong>
                </span>
                <span className="ticket__action">Voir le détail →</span>
              </div>
            </Link>
          ) : (
            <div className="empty">
              <h2 id="titre-vedette" className="visually-hidden">
                Réservation en cours
              </h2>
              Aucune réservation en cours. <Link href="/rechercher">Rechercher un médicament</Link>
            </div>
          )}

          {autres.length > 0 ? (
            <div className="lignes">
              <div className="lignes__tete">
                <h2>Autres réservations</h2>
                <Link href="/compte/reservations">Tout voir →</Link>
              </div>
              {autres.map(reservation => (
                <Link className="ligne" href={`/compte/reservations/${reservation.id}`} key={reservation.id}>
                  <span className="ligne__texte">
                    <strong>{reservation.pharmacyName}</strong>
                    <span>{resume(reservation)}</span>
                  </span>
                  <span className={`badge ${reservationStatusTone(reservation.status)}`}>
                    {reservationStatusLabel(reservation.status)}
                  </span>
                </Link>
              ))}
            </div>
          ) : null}
        </section>

        <aside className="espace__cote">
          <form className="encart encart--recherche" action="/rechercher" method="get" role="search">
            <h2>Besoin d&apos;un autre médicament ?</h2>
            <div className="field">
              <label htmlFor="recherche-espace">Nom ou molécule</label>
              <input id="recherche-espace" type="search" name="q" maxLength={100} placeholder="Ex. paracétamol" />
            </div>
            <button className="button button--contour button--block" type="submit">
              Rechercher
            </button>
            <Link className="accueil-lien" href="/officines">
              Parcourir les officines →
            </Link>
          </form>
          <div className="encart">
            <h2>Mes services</h2>
            <div className="stack stack--tight">
              <Link className="accueil-lien" href="/compte/prescriptions">Mes ordonnances numériques →</Link>
              <Link className="accueil-lien" href="/compte/ordonnances">Mes ordonnances papier →</Link>
              <Link className="accueil-lien" href="/compte/alertes">Mes alertes de disponibilité →</Link>
              <Link className="accueil-lien" href="/compte/signalements">Mes signalements →</Link>
              <Link className="accueil-lien" href="/compte/invitations">
                Mes invitations{invitations.ok && invitations.data.length > 0 ? ` (${invitations.data.length})` : ""} →
              </Link>
              <Link className="accueil-lien" href="/compte/donnees">Mes données personnelles →</Link>
            </div>
          </div>
          <p className="espace__note">
            Vous gérez une officine ? <Link href="/officine">Ouvrir l&apos;espace officine</Link>
          </p>
        </aside>
      </div>
    </div>
  );
}
