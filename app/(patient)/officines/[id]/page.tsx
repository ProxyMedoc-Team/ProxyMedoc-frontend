import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { PharmacySummary } from "@/features/search/types";
import { fetchPublic } from "@/lib/publicBackend";
import { requireSession } from "@/lib/dal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Officine"
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function OfficinePage({ params }: PageProps) {
  const session = await requireSession();
  const { id } = await params;
  const pharmacy = await fetchPublic<PharmacySummary>(`/api/public/pharmacies/${id}`, session.token);

  if (!pharmacy) notFound();

  const mapUrl =
    pharmacy.latitude !== null && pharmacy.longitude !== null
      ? `https://www.openstreetmap.org/?mlat=${pharmacy.latitude}&mlon=${pharmacy.longitude}#map=17/${pharmacy.latitude}/${pharmacy.longitude}`
      : null;

  return (
    <div className="stack">
      <Link className="small" href="/officines">
        ← Toutes les officines
      </Link>

      <header className="card stack">
        <div className="row row--between">
          <div>
            <span className="eyebrow">Officine</span>
            <h1>{pharmacy.name}</h1>
          </div>
          {pharmacy.onDuty ? <span className="badge">De garde</span> : null}
        </div>

        <dl className="detail-grid">
          <dt>Adresse</dt>
          <dd>
            {pharmacy.addressLine ?? "À confirmer"}
            {pharmacy.district ? `, ${pharmacy.district}` : ""}
            {` · ${pharmacy.city}`}
          </dd>

          <dt>Téléphone</dt>
          <dd>
            {pharmacy.phone ? (
              <a href={`tel:${pharmacy.phone}`}>{pharmacy.phone}</a>
            ) : (
              <span className="muted">Non renseigné</span>
            )}
          </dd>

          <dt>Coordonnées</dt>
          <dd>
            {pharmacy.latitude !== null && pharmacy.longitude !== null
              ? `${pharmacy.latitude}, ${pharmacy.longitude}`
              : "Non renseignées"}
          </dd>
        </dl>

        <div className="row">
          {mapUrl ? (
            <a className="button button--ghost" href={mapUrl} target="_blank" rel="noreferrer">
              Voir sur la carte
            </a>
          ) : null}
          <Link className="button button--primary" href={`/rechercher?city=${encodeURIComponent(pharmacy.city)}`}>
            Chercher un médicament
          </Link>
        </div>
      </header>

      <p className="small muted">
        Les disponibilités et les prix sont publiés par l&apos;officine. Confirmez-les au moment du
        retrait.
      </p>
    </div>
  );
}
