import type { Metadata } from "next";
import Link from "next/link";
import { SuggestInput } from "@/features/search/SuggestInput";
import type { PharmacySummary } from "@/features/search/types";
import { fetchPublic } from "@/lib/publicBackend";
import { requireSession } from "@/lib/dal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Officines"
};

export default async function OfficinesPage() {
  const session = await requireSession();
  const pharmacies =
    (await fetchPublic<PharmacySummary[]>("/api/public/pharmacies", session.token)) ?? [];

  return (
    <div className="stack">
      <header className="stack stack--tight">
        <span className="eyebrow">Officines</span>
        <h1>Les officines partenaires.</h1>
        <p className="lead">
          Toutes les officines listées ont été vérifiées avant de rejoindre Proxymedoc.
        </p>
      </header>

      <SuggestInput kind="pharmacy" placeholder="Nom, quartier ou ville…" />

      {pharmacies.length === 0 ? (
        <p className="empty">Aucune officine ne correspond à ces critères.</p>
      ) : (
        <ul className="result-list result-list--cards">
          {pharmacies.map(pharmacy => (
            <li className="result-card" key={pharmacy.id}>
              <div className="result-card__head">
                <div>
                  <h2>{pharmacy.name}</h2>
                  <p className="small muted">
                    {pharmacy.addressLine ?? pharmacy.district ?? "Adresse à confirmer"} ·{" "}
                    {pharmacy.city}
                  </p>
                </div>
                {pharmacy.onDuty ? <span className="badge">De garde</span> : null}
              </div>
              <div className="row row--between">
                {pharmacy.phone ? (
                  <a className="small" href={`tel:${pharmacy.phone}`}>
                    {pharmacy.phone}
                  </a>
                ) : (
                  <span className="small muted">Téléphone non renseigné</span>
                )}
                <Link className="button button--ghost" href={`/officines/${pharmacy.id}`}>
                  Voir l&apos;officine
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
