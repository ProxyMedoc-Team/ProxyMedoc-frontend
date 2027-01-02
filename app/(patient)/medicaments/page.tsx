import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CreerAlerteButton } from "@/features/alertes/CreerAlerteButton";
import { OfferList } from "@/features/search/OfferList";
import { requireSession } from "@/lib/dal";
import { rechercherOffres } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Médicament"
};

type PageProps = {
  searchParams: Promise<{ q?: string | string[]; groupingKey?: string | string[]; city?: string | string[] }>;
};

function single(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export default async function MedicamentPage({ searchParams }: PageProps) {
  const session = await requireSession();
  const params = await searchParams;
  const q = single(params.q).slice(0, 100);
  const groupingKey = single(params.groupingKey);
  const city = single(params.city);

  const query = new URLSearchParams({ q, groupingKey });
  if (city) query.set("city", city);

  // GET /api/recherche?q= ; on garde le dosage et la forme choisis, et la ville si elle est demandée.
  const result = q ? await rechercherOffres(session, q) : null;
  const sansAccent = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const offers = (result?.ok ? result.data : []).filter(
    offer =>
      (!groupingKey || offer.groupingKey === groupingKey) &&
      (!city || sansAccent(`${offer.addressLine ?? ""} ${offer.city}`).includes(sansAccent(city)))
  );

  if (!q) {
    return (
      <div className="espace espace--serre">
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
      <div className="espace espace--serre">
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
      <div className="espace espace--serre">
        <p className="empty">
          Aucune offre disponible pour ce médicament{city ? ` à ${city}` : ""} pour le moment.
        </p>
        <Link className="button button--ghost" href="/rechercher">
          Nouvelle recherche
        </Link>
      </div>
    );
  }

  // Les coordonnées de l'officine sont déjà dans chaque résultat de recherche.
  const located = offers
    .slice(0, 50)
    .map(offer => ({ ...offer, latitude: offer.latitude ?? null, longitude: offer.longitude ?? null }));
  const avecPosition = located.find(offer => offer.latitude !== null && offer.longitude !== null);
  const fallbackAlerte =
    avecPosition && avecPosition.latitude !== null && avecPosition.longitude !== null
      ? { lat: avecPosition.latitude, lon: avecPosition.longitude }
      : null;
  return (
    <div className="espace espace--serre">
      <Link className="espace__retour" href="/rechercher">
        ← Nouvelle recherche
      </Link>

      <header className="resultats__tete">
        <div>
          <h1 className="resultats__titre">
            {first.medicineName} <span>{first.dosage}</span>
          </h1>
          <p className="muted">
            {offers.length} offre{offers.length > 1 ? "s" : ""} disponible{offers.length > 1 ? "s" : ""} ·{" "}
            {first.prescriptionRequired ? "ordonnance requise" : "sans ordonnance"}
            {city ? ` · ${city}` : ""}
          </p>
          <p className="small muted">
            {[first.dci, first.form].filter(Boolean).join(" · ")}
          </p>
        </div>
        {first.prescriptionRequired ? (
          <span className="badge badge--warning">Ordonnance requise</span>
        ) : null}
      </header>

      <div className="row" style={{ marginBottom: 16 }}>
        <CreerAlerteButton
          denomination={first.medicineName}
          dosage={first.dosage}
          forme={first.form}
          fallback={fallbackAlerte}
        />
      </div>

      <OfferList offers={located} />
    </div>
  );
}
