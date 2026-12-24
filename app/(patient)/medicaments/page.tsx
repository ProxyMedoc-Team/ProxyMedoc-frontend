import type { Metadata } from "next";
import Link from "next/link";
import {
  availabilityLabel,
  availabilityTone,
  formatFcfa,
  type MedicineOffer
} from "@/features/search/types";
import { ReserveButton } from "@/features/reservations/ReserveButton";
import { fetchPublic } from "@/lib/publicBackend";
import { requireSession } from "@/lib/dal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Médicament"
};

type PageProps = {
  searchParams: Promise<{ groupingKey?: string | string[]; city?: string | string[] }>;
};

function single(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export default async function MedicamentPage({ searchParams }: PageProps) {
  const session = await requireSession();
  const params = await searchParams;
  const groupingKey = single(params.groupingKey);
  const city = single(params.city);

  const query = new URLSearchParams({ groupingKey });
  if (city) query.set("city", city);

  const offers = groupingKey
    ? (await fetchPublic<MedicineOffer[]>(`/api/public/search/offers?${query.toString()}`, session.token)) ?? []
    : [];

  if (!groupingKey) {
    return (
      <div className="stack">
        <p className="empty">Choisissez un médicament depuis la recherche.</p>
        <Link className="button button--primary" href="/rechercher">
          Rechercher un médicament
        </Link>
      </div>
    );
  }

  const first = offers[0];
  const authenticated = true;

  if (!first) {
    return (
      <div className="stack">
        <p className="empty">
          Aucune offre disponible pour ce médicament{city ? ` à ${city}` : ""} pour le moment.
        </p>
        <Link className="button button--ghost" href="/rechercher">
          Nouvelle recherche
        </Link>
      </div>
    );
  }

  const currentPath = `/medicaments?${query.toString()}`;

  return (
    <div className="stack">
      <Link className="small" href="/rechercher">
        ← Nouvelle recherche
      </Link>

      <header className="card stack">
        <div className="row row--between">
          <div>
            <span className="eyebrow">Médicament</span>
            <h1>{first.medicineName}</h1>
            <p className="small muted">
              {first.dci} · {first.form} · {first.dosage}
              {first.lab ? ` · ${first.lab}` : ""}
            </p>
          </div>
          {first.prescriptionRequired ? (
            <span className="badge badge--warning">Ordonnance requise</span>
          ) : (
            <span className="badge">Sans ordonnance</span>
          )}
        </div>
        <p className="small muted">
          Prix et disponibilité publiés par chaque officine. Le retrait se fait sur place, avec un
          code de retrait.
        </p>
      </header>

      <section className="stack">
        <h2>
          {offers.length} offre{offers.length > 1 ? "s" : ""} disponible
          {offers.length > 1 ? "s" : ""}
        </h2>
        <ul className="offer-list offer-list--split">
          {offers.map(offer => (
            <li className="offer" key={`${offer.pharmacyId}-${offer.medicineId}`}>
              <div className="stack stack--tight">
                <h3>
                  <Link href={`/officines/${offer.pharmacyId}`}>{offer.pharmacyName}</Link>
                </h3>
                <p className="small muted">
                  {offer.addressLine ?? offer.district ?? "Adresse à confirmer"} · {offer.city}
                </p>
                <div className="offer__meta">
                  <span className={`badge ${availabilityTone(offer.availability)}`}>
                    {availabilityLabel(offer.availability)}
                  </span>
                  {offer.onDuty ? <span className="badge">De garde</span> : null}
                  {offer.district ? (
                    <span className="badge badge--muted">{offer.district}</span>
                  ) : null}
                </div>
              </div>
              <div className="offer__price">
                <p className="price">{formatFcfa(offer.priceFcfa)}</p>
                <ReserveButton
                  pharmacyId={offer.pharmacyId}
                  medicineId={offer.medicineId}
                  medicineName={offer.medicineName}
                  authenticated={authenticated}
                  nextPath={currentPath}
                />
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
