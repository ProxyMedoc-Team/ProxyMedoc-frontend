import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OfferList } from "@/features/search/OfferList";
import type { MedicineOffer, PharmacySummary } from "@/features/search/types";
import { fetchPublic, fetchPublicResult } from "@/lib/publicBackend";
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

  const result = groupingKey
    ? await fetchPublicResult<MedicineOffer[]>(`/api/public/search/offers?${query.toString()}`, session.token)
    : null;
  const offers = result?.ok ? result.data : [];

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

  // Une erreur n'est pas une absence d'offres : on la traite avant.
  if (result && !result.ok) {
    if (result.status === 401) redirect("/session-expiree");
    return (
      <div className="stack">
        <p className="alert alert--error" role="alert">
          {result.status === 429
            ? "Trop de recherches en peu de temps. Patientez quelques instants."
            : "Les résultats sont momentanément indisponibles. Réessayez dans quelques instants."}
        </p>
        <a className="button button--primary" href={`/medicaments?${query.toString()}`}>
          Réessayer
        </a>
      </div>
    );
  }

  const first = offers[0];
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

  // 20 offres au plus : une requête par officine pour obtenir ses coordonnées.
  const located = await Promise.all(
    offers.slice(0, 20).map(async offer => {
      const pharmacy = await fetchPublic<PharmacySummary>(
        `/api/public/pharmacies/${offer.pharmacyId}`,
        session.token
      );
      return {
        ...offer,
        latitude: pharmacy?.latitude ?? null,
        longitude: pharmacy?.longitude ?? null
      };
    })
  );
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

      <OfferList offers={located} />
    </div>
  );
}
