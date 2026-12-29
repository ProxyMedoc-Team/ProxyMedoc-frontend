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

export function OfferList({ offers }: { offers: LocatedOffer[] }) {
  const [position, setPosition] = useState<Position | null>(null);
  const [sort, setSort] = useState<"distance" | "price">("price");
  const [message, setMessage] = useState("");

  // La position reste dans le navigateur : elle n'est pas envoyée au serveur.
  function locate() {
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
      () => setMessage("Position indisponible. Les pharmacies restent classées par prix."),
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
    <section className="stack">
      <p className="small muted">Votre position sert à calculer les distances.</p>
      <div className="row">
        <button className="button button--ghost" type="button" onClick={locate}>
          Partager ma position
        </button>
        {position ? (
          <button
            className="button button--ghost"
            type="button"
            onClick={() => setSort(sort === "distance" ? "price" : "distance")}
          >
            Trier par {sort === "distance" ? "prix" : "distance"}
          </button>
        ) : null}
      </div>
      <p className="small" aria-live="polite">{message}</p>
      <ul className="offer-list offer-list--split">
        {rows.map(({ offer, km }) => (
          <li className="offer" key={`${offer.pharmacyId}-${offer.medicineId}`}>
            <div className="stack stack--tight">
              <h3>{offer.pharmacyName}</h3>
              <p className="small muted">
                {offer.district ? `${offer.district} · ` : ""}
                {offer.city}
              </p>
              {offer.onDuty ? <span className="badge">De garde</span> : null}
            </div>
            <div className="offer__price">
              <p className="price">{formatFcfa(offer.priceFcfa)}</p>
              {km !== null ? <p className="small">{km.toFixed(1).replace(".", ",")} km</p> : null}
              <Link
                className="button button--primary"
                href={`/medicaments/${offer.pharmacyId}?groupingKey=${encodeURIComponent(offer.groupingKey)}`}
              >
                Détails
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
