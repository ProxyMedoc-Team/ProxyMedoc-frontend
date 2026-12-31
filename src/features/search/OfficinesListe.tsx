"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { PharmacySummary } from "@/features/search/types";

const VILLES = [
  { id: "", label: "Toutes" },
  { id: "douala", label: "Douala" },
  { id: "yaoundé", label: "Yaoundé" }
];

function sansAccents(texte: string): string {
  return texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Liste filtrable des officines (écran « Officines » de la maquette). */
export function OfficinesListe({ officines }: { officines: PharmacySummary[] }) {
  const [filtre, setFiltre] = useState("");
  const [ville, setVille] = useState("");
  const [garde, setGarde] = useState(false);

  const liste = useMemo(() => {
    const q = sansAccents(filtre.trim());
    return officines.filter(o => {
      if (ville && sansAccents(o.city) !== sansAccents(ville)) return false;
      if (garde && !o.onDuty) return false;
      if (!q) return true;
      return sansAccents(`${o.name} ${o.district ?? ""} ${o.addressLine ?? ""}`).includes(q);
    });
  }, [officines, filtre, ville, garde]);

  return (
    <>
      <div className="filtres">
        <label className="filtres__recherche">
          <span className="visually-hidden">Nom ou quartier</span>
          <input
            type="search"
            value={filtre}
            onChange={event => setFiltre(event.target.value)}
            placeholder="Nom ou quartier…"
          />
        </label>
        <div className="tabs" role="group" aria-label="Ville">
          {VILLES.map(v => (
            <button
              key={v.id || "toutes"}
              type="button"
              className={`tab${ville === v.id ? " tab--active" : ""}`}
              aria-pressed={ville === v.id}
              onClick={() => setVille(v.id)}
            >
              {v.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`filtres__garde${garde ? " filtres__garde--actif" : ""}`}
          aria-pressed={garde}
          onClick={() => setGarde(g => !g)}
        >
          <span className="filtres__point" aria-hidden="true" />
          De garde
        </button>
      </div>

      <p className="visually-hidden" aria-live="polite">
        {liste.length} officine{liste.length > 1 ? "s" : ""} affichée{liste.length > 1 ? "s" : ""}.
      </p>

      {liste.length === 0 ? (
        <p className="empty">Aucune officine ne correspond à ces filtres.</p>
      ) : (
        <div className="officines">
          {liste.map(o => (
            <Link className="officine-ligne" href={`/officines/${o.id}`} key={o.id}>
              <span className="officine-ligne__meta">
                <span>{o.city}</span>
                {o.onDuty ? <span className="badge badge--warning">De garde</span> : null}
              </span>
              <span className="officine-ligne__texte">
                <strong>{o.name}</strong>
                <span>{o.addressLine ?? o.district ?? "Adresse à confirmer"}</span>
              </span>
              <span className="accueil-espace__fleche officine-ligne__fleche" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
