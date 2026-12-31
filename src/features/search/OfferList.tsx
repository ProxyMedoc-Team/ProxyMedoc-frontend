"use client";

import { useState } from "react";
import Link from "next/link";
import { formatFcfa, type MedicineOffer } from "./types";

export type LocatedOffer = MedicineOffer & { latitude: number | null; longitude: number | null };
type Position = { latitude: number; longitude: number };

/** Distance à vol d'oiseau en km (formule de haversine). */
function distanceKm(from: Position, offer: LocatedOffer): number | null {
  if (offer.latitude === null || offer.longitude === null) return null;
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const a =
    Math.sin(rad(offer.latitude - from.latitude) / 2) ** 2 +
    Math.cos(rad(from.latitude)) *
      Math.cos(rad(offer.latitude)) *
      Math.sin(rad(offer.longitude - from.longitude) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(a));
}

/** Prix sans l'unité, pour l'afficher en grand. */
function montant(value: number): string {
  return new Intl.NumberFormat("fr-FR").format(value);
}

export function OfferList({ offers }: { offers: LocatedOffer[] }) {
  const [position, setPosition] = useState<Position | null>(null);
  const [sort, setSort] = useState<"distance" | "price">("price");
  const [message, setMessage] = useState("");

  // La position reste dans le navigateur : elle n'est pas envoyée au serveur.
  function trierParDistance() {
    if (position) {
      setSort("distance");
      return;
    }
    if (!navigator.geolocation) {
      setMessage("Votre navigateur ne permet pas la géolocalisation.");
      return;
    }
    setMessage("Recherche de votre position…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosition({ latitude: coords.latitude, longitude: coords.longitude });
        setSort("distance");
        setMessage("Distances à vol d’oiseau depuis votre position.");
      },
      () => setMessage("Position indisponible. Les officines restent classées par prix."),
      { timeout: 10000 }
    );
  }

  const rows = offers
    .map(offer => ({ offer, km: position ? distanceKm(position, offer) : null }))
    .sort((a, b) =>
      sort === "distance"
        ? (a.km ?? Infinity) - (b.km ?? Infinity)
        : a.offer.priceFcfa - b.offer.priceFcfa
    );

  return (
    <section className="offres">
      <div className="offres__outils">
        <div className="tabs" role="group" aria-label="Trier par">
          <button
            type="button"
            className={`tab${sort === "price" ? " tab--active" : ""}`}
            aria-pressed={sort === "price"}
            onClick={() => setSort("price")}
          >
            Moins chères
          </button>
          <button
            type="button"
            className={`tab${sort === "distance" ? " tab--active" : ""}`}
            aria-pressed={sort === "distance"}
            onClick={trierParDistance}
          >
            Plus proches
          </button>
        </div>
        <p className="small muted" aria-live="polite">
          {message || "« Plus proches » utilise votre position, qui reste dans votre navigateur."}
        </p>
      </div>
      <ul className="offres__grille">
        {rows.map(({ offer, km }) => (
          <li className="offre" key={`${offer.pharmacyId}-${offer.medicineId}`}>
            <div className="offre__haut">
              <span className={`badge ${offer.onDuty ? "badge--warning" : "badge--soft"}`}>
                {offer.onDuty ? "De garde" : "Disponible"}
              </span>
              {km !== null ? <span className="offre__distance">{km.toFixed(1).replace(".", ",")} km</span> : null}
            </div>
            <div className="offre__officine">
              <Link href={`/officines/${offer.pharmacyId}`}>{offer.pharmacyName}</Link>
              <span>
                {offer.addressLine ?? offer.district ?? ""}
                {offer.addressLine || offer.district ? " · " : ""}
                {offer.city}
              </span>
            </div>
            <span className="offre__prix" aria-label={formatFcfa(offer.priceFcfa)}>
              {montant(offer.priceFcfa)} <span>FCFA</span>
            </span>
            <Link
              className="button button--contour"
              href={`/medicaments/${offer.pharmacyId}?groupingKey=${encodeURIComponent(offer.groupingKey)}`}
            >
              Réserver
            </Link>
          </li>
        ))}
      </ul>
      <p className="small muted">
        Les quantités exactes en stock ne sont pas affichées : seule la disponibilité est indiquée.
      </p>
    </section>
  );
}
