import type { Metadata } from "next";
import Link from "next/link";
import { formatDateTime } from "@/features/reservations/types";
import { etatPrescriptionLabel } from "@/lib/proxymedoc/mapping";
import { requireSession } from "@/lib/dal";
import { lirePrescriptions } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mes ordonnances numériques"
};

const TONS_STATUT: Record<string, string> = {
  BROUILLON: "badge--muted",
  EMISE: "badge--info",
  PARTIELLEMENT_DELIVREE: "badge--warning",
  TOTALEMENT_DELIVREE: "badge--success",
  ANNULEE: "badge--danger",
  EXPIREE: "badge--muted",
  REMPLACEE: "badge--muted"
};

function resumeLignes(lignes: { denomination: string; reliquat: number | null; unite: string | null }[]): string {
  return lignes
    .map(ligne => `${ligne.denomination}${ligne.reliquat !== null ? ` (reliquat ${ligne.reliquat}${ligne.unite ? ` ${ligne.unite}` : ""})` : ""}`)
    .join(" · ");
}

export default async function PrescriptionsPage() {
  const session = await requireSession();
  const result = await lirePrescriptions(session);
  const prescriptions = result.ok ? result.data : [];

  return (
    <div className="espace espace--serre">
      <Link className="espace__retour" href="/compte">
        ← Mon compte
      </Link>

      <header className="espace__tete">
        <h1>Mes ordonnances numériques</h1>
        <p className="espace__note">
          Consultez vos ordonnances électroniques, leur reliquat et les officines qui peuvent les
          délivrer. Pour une ordonnance papier, utilisez{" "}
          <Link className="accueil-lien" href="/compte/ordonnances">Mes ordonnances papier →</Link>.
        </p>
      </header>

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          Vos ordonnances numériques ne peuvent pas être chargées pour le moment.
        </p>
      ) : prescriptions.length === 0 ? (
        <div className="empty">
          Aucune ordonnance numérique émise à votre nom pour le moment.
          <span className="small muted"> Votre médecin peut vous en transmettre une après son émission.</span>
        </div>
      ) : (
        <section className="stack" aria-label="Ordonnances numériques">
          {prescriptions.map(prescription => (
            <article className="encart encart--large" key={prescription.id}>
              <div className="detail__ligne-haute">
                <h2>
                  {prescription.code ? `Ordonnance ${prescription.code}` : `Ordonnance n° ${prescription.id.slice(0, 8)}`}
                </h2>
                <span className={`badge ${TONS_STATUT[prescription.statut] ?? "badge--soft"}`}>
                  {etatPrescriptionLabel(prescription.statut)}
                </span>
              </div>
              <dl className="detail__chiffres">
                <div>
                  <dt>Médecin</dt>
                  <dd>{prescription.medecinNom ?? "—"}</dd>
                </div>
                <div>
                  <dt>Émise le</dt>
                  <dd>{formatDateTime(prescription.dateEmission ?? prescription.dateCreation)}</dd>
                </div>
                {prescription.dateExpiration ? (
                  <div>
                    <dt>Expire le</dt>
                    <dd>{formatDateTime(prescription.dateExpiration)}</dd>
                  </div>
                ) : null}
                {prescription.partage ? (
                  <div>
                    <dt>Transmise à</dt>
                    <dd>{prescription.partage.pharmacieNom ?? `Officine n° ${prescription.partage.pharmacieId}`}</dd>
                  </div>
                ) : null}
              </dl>
              {prescription.lignes.length > 0 ? (
                <p className="small muted">{resumeLignes(prescription.lignes)}</p>
              ) : null}
              <div className="row">
                <Link
                  className="button button--primary"
                  href={`/compte/prescriptions/${encodeURIComponent(prescription.id)}`}
                >
                  Voir l&apos;ordonnance et son partage
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
