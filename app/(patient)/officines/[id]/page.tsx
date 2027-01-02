import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SignalerOfficineButton } from "@/features/signalements/SignalerOfficineButton";
import { availabilityLabel, availabilityTone, formatFcfa, openStateLabel } from "@/features/search/types";
import { requireSession } from "@/lib/dal";
import { lireOffresOfficine, lireOfficine } from "@/lib/proxymedoc/serveur";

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
  const result = await lireOfficine(session, id);
  if (!result.ok && result.status === 404) notFound();
  if (!result.ok) {
    return (
      <div className="espace espace--serre">
        <Link className="espace__retour" href="/officines">
          ← Officines
        </Link>
        <p className="alert alert--error" role="alert">
          Cette officine ne peut pas être chargée pour le moment.
        </p>
      </div>
    );
  }
  const pharmacy = result.data;
  const offresResult = await lireOffresOfficine(session, pharmacy);
  const offres = offresResult.ok ? offresResult.data : [];
  const ouverture = openStateLabel(pharmacy.openState);

  const itineraire =
    pharmacy.latitude !== null && pharmacy.longitude !== null
      ? `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`
      : null;

  return (
    <div className="espace espace--serre">
      <Link className="espace__retour" href="/officines">
        ← Officines
      </Link>

      <section className="fiche__tete">
        <div className="fiche__identite">
          <span className="row">
            <span className="badge badge--soft">Officine vérifiée</span>
            {pharmacy.onDuty ? <span className="badge badge--warning">De garde</span> : null}
            {ouverture && !pharmacy.onDuty ? (
              <span className={`badge ${pharmacy.openState === "OUVERTE" ? "badge--success" : "badge--muted"}`}>
                {ouverture}
              </span>
            ) : null}
          </span>
          <h1>{pharmacy.name}</h1>
          <span className="fiche__adresse">
            {pharmacy.addressLine ?? "Adresse à confirmer"}
            {pharmacy.district ? `, ${pharmacy.district}` : ""}
            {pharmacy.city ? ` · ${pharmacy.city}` : ""}
          </span>
        </div>
        <div className="row">
          {pharmacy.phone ? (
            <a className="button button--primary" href={`tel:${pharmacy.phone}`}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
              </svg>
              Appeler l&apos;officine
            </a>
          ) : null}
          {itineraire ? (
            <a className="button button--contour" href={itineraire} target="_blank" rel="noreferrer">
              Itinéraire
            </a>
          ) : null}
        </div>
      </section>

      <div className="detail">
        <section className="encart encart--large detail__principal">
          <h2>Coordonnées</h2>
          <dl className="detail__chiffres">
            <div>
              <dt>Adresse</dt>
              <dd>
                {pharmacy.addressLine ?? "À confirmer"}
                {pharmacy.district ? `, ${pharmacy.district}` : ""}
              </dd>
            </div>
            <div>
              <dt>Ville</dt>
              <dd>{pharmacy.city || "Non renseignée"}</dd>
            </div>
            <div>
              <dt>Téléphone</dt>
              <dd>{pharmacy.phone ? <a href={`tel:${pharmacy.phone}`}>{pharmacy.phone}</a> : "Non renseigné"}</dd>
            </div>
          </dl>
        </section>
        <aside className="encart encart--menthe detail__cote">
          <h2>Un médicament ici ?</h2>
          <p className="small">
            Les disponibilités et les prix sont publiés par l&apos;officine. Recherchez un médicament
            pour comparer et réserver.
          </p>
          <Link className="button button--ink" href={`/rechercher?city=${encodeURIComponent(pharmacy.city)}`}>
            Chercher un médicament
          </Link>
        </aside>
      </div>

      <SignalerOfficineButton pharmacieId={pharmacy.id} pharmacieNom={pharmacy.name} />

      <section className="detail__medicaments" aria-labelledby="titre-catalogue">
        <h2 id="titre-catalogue">Médicaments proposés</h2>
        {!offresResult.ok ? (
          <p className="alert alert--error" role="alert">
            Le catalogue de l&apos;officine ne peut pas être chargé pour le moment.
          </p>
        ) : offres.length === 0 ? (
          <p className="empty">Cette officine n&apos;a encore publié aucun médicament.</p>
        ) : (
          <ul className="offer-list">
            {offres.map(offre => (
              <li className="offer" key={offre.medicineId}>
                <div className="stack stack--tight">
                  <h3>{offre.medicineName}</h3>
                  <p className="small muted">
                    {[offre.dosage, offre.form].filter(Boolean).join(" · ")}
                    {offre.prescriptionRequired ? " · ordonnance requise" : ""}
                  </p>
                  <span className={`badge ${availabilityTone(offre.availability)}`}>
                    {availabilityLabel(offre.availability)}
                  </span>
                </div>
                <div className="stack stack--tight">
                  <p className="price">{formatFcfa(offre.priceFcfa)}</p>
                  {offre.quantity > 0 ? (
                    <Link
                      className="button button--contour"
                      href={`/medicaments/${encodeURIComponent(pharmacy.id)}?groupingKey=${encodeURIComponent(offre.groupingKey)}`}
                    >
                      Réserver
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
