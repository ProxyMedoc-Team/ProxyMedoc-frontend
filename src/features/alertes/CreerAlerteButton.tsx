"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { messageErreur } from "@/lib/proxymedoc/mapping";

type Position = { lat: number; lon: number };

type Props = {
  denomination: string;
  dosage?: string | null;
  forme?: string | null;
  /** Coordonnées de l'officine affichée, utilisées si la géolocalisation est refusée. */
  fallback: Position | null;
};

const RAYONS = [5, 10, 20];

function positionNavigateur(): Promise<Position | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return Promise.resolve(null);
  return new Promise(resolve => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lon: coords.longitude }),
      () => resolve(null),
      { timeout: 8000, maximumAge: 600000 }
    );
  });
}

/** NOT-04 : créer une alerte « de nouveau disponible » pour le produit affiché. */
export function CreerAlerteButton({ denomination, dosage, forme, fallback }: Props) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [rayonKm, setRayonKm] = useState(5);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [succes, setSucces] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSucces(false);

    const position = await positionNavigateur() ?? fallback;
    if (!position) {
      setError("Activez la géolocalisation pour définir la zone de votre alerte.");
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/app/api/alertes", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Active-Space": "MOI" },
        body: JSON.stringify({
          denomination,
          dosage: dosage?.trim() ? dosage.trim() : null,
          forme: forme?.trim() ? forme.trim() : null,
          lat: position.lat,
          lon: position.lon,
          rayonKm
        })
      });
      if (response.status === 401) {
        router.push("/session-expiree?next=%2Fcompte%2Falertes");
        return;
      }
      const data = (await response.json().catch(() => ({}))) as unknown;
      if (!response.ok) {
        setError(messageErreur(data, "L'alerte n'a pas pu être créée."));
        return;
      }
      setSucces(true);
      setOuvert(false);
    } catch {
      setError("Le service est momentanément indisponible.");
    } finally {
      setPending(false);
    }
  }

  if (succes) {
    return (
      <p className="alert alert--info" role="status">
        Alerte créée : vous serez prévenu quand ce produit redeviendra disponible.{" "}
        <Link className="accueil-lien" href="/compte/alertes">Voir mes alertes →</Link>
      </p>
    );
  }

  return (
    <div>
      <button
        className="button button--contour"
        type="button"
        aria-expanded={ouvert}
        onClick={() => {
          setOuvert(current => !current);
          setError(null);
        }}
      >
        {ouvert ? "Fermer" : "Me prévenir"}
      </button>
      {ouvert ? (
        <form className="form" onSubmit={onSubmit} style={{ marginTop: 16 }}>
          <p className="small muted">
            Vous recevrez une notification une fois, si ce produit redevient disponible dans une officine
            autour de vous (ou autour de l&apos;officine affichée si votre position est indisponible).
          </p>
          <div className="field">
            <label htmlFor={`rayon-${encodeURIComponent(denomination)}`}>Zone autour de vous</label>
            <select
              id={`rayon-${encodeURIComponent(denomination)}`}
              value={rayonKm}
              onChange={e => setRayonKm(Number(e.target.value))}
              disabled={pending}
            >
              {RAYONS.map(km => (
                <option key={km} value={km}>{km} km</option>
              ))}
            </select>
          </div>
          {error ? (
            <p className="alert alert--error" role="alert" aria-live="polite">
              {error}{" "}
              <Link className="accueil-lien" href="/compte/alertes">Gérer mes alertes →</Link>
            </p>
          ) : null}
          <div className="row">
            <button className="button button--primary" type="submit" disabled={pending}>
              {pending ? "Création…" : "Créer l'alerte"}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
