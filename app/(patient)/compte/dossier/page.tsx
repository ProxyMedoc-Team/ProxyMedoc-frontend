import type { Metadata } from "next";
import Link from "next/link";
import {
  closedReservations,
  formatDateTime,
  reservationStatusLabel,
  reservationStatusTone
} from "@/features/reservations/types";
import { ProfilOnglets } from "@/components/layout/ProfilOnglets";
import { requireSession } from "@/lib/dal";
import { lireProfil, lireReservations } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mon dossier et historique"
};

function formatDate(value: string | null): string {
  if (!value) return "Non renseignée";
  // Dates du backend au format AAAA-MM-JJ (avec ou sans heure).
  const [annee, mois, jour] = value.slice(0, 10).split("-").map(Number);
  if (!annee || !mois || !jour) return "Non renseignée";
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(annee, mois - 1, jour))
  );
}

export default async function DossierPage() {
  const session = await requireSession();
  const [profileResult, historyResult] = await Promise.all([lireProfil(session), lireReservations(session)]);
  const profile = profileResult.ok ? profileResult.data : null;
  const history = historyResult.ok ? closedReservations(historyResult.data) : [];

  return (
    <div className="espace espace--serre">
      <header className="espace__tete">
        <div>
          <h1>Mon profil.</h1>
          <p className="espace__lead">Vos informations minimales et vos commandes passées.</p>
        </div>
      </header>
      <ProfilOnglets actif="dossier" />

      {!profileResult.ok ? (
        <p className="alert alert--error" role="alert">
          Votre dossier ne peut pas être chargé pour le moment.
        </p>
      ) : null}

      {profile ? (
        <section className="infos" aria-label="Informations">
          <div className="info">
            <span>Membre depuis</span>
            <strong>{formatDate(profile.dateInscription)}</strong>
          </div>
          <div className="info">
            <span>Date de naissance</span>
            <strong>{formatDate(profile.dateNaissance)}</strong>
          </div>
          <div className="info">
            <span>Commandes terminées</span>
            <strong>{history.length}</strong>
          </div>
          <div className="info">
            <span>Référence de compte</span>
            <strong className="info__code">{profile.id}</strong>
          </div>
        </section>
      ) : null}

      <section className="stack">
        <h2>Historique des commandes</h2>

        {!historyResult.ok ? (
          <p className="alert alert--error" role="alert">
            Votre historique ne peut pas être chargé pour le moment.
          </p>
        ) : null}

        {historyResult.ok && history.length === 0 ? (
          <div className="empty">
            Aucune commande terminée pour le moment.{" "}
            <Link href="/rechercher">Trouver un médicament</Link>
          </div>
        ) : null}

        {history.length > 0 ? (
          <div className="lignes lignes--fermees">
            {history.map(reservation => (
              <Link className="ligne" href={`/compte/reservations/${reservation.id}`} key={reservation.id}>
                <span className="ligne__date">{formatDateTime(reservation.createdAt)}</span>
                <span className="ligne__texte">
                  <strong>{reservation.pharmacyName}</strong>
                  <span>
                    {reservation.items.map(item => `${item.medicineName} × ${item.quantity}`).join(", ")}
                    {reservation.status === "REFUSEE" && reservation.refusalReason
                      ? ` · motif : ${reservation.refusalReason}`
                      : ""}
                  </span>
                </span>
                <span className={`badge ${reservationStatusTone(reservation.status)}`}>
                  {reservationStatusLabel(reservation.status)}
                </span>
              </Link>
            ))}
          </div>
        ) : null}
        <p className="small muted">
          Votre dossier ne contient aucune donnée clinique : seulement vos informations de compte et
          vos réservations.
        </p>
      </section>
    </div>
  );
}
