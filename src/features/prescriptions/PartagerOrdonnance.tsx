"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  messageErreur,
  peutTransmettrePrescription,
  type CouvertureOrdonnance,
  type PartagePrescription
} from "@/lib/proxymedoc/mapping";

type OfficineOption = { id: string; name: string };

type Props = {
  prescriptionId: string;
  statut: string;
  partage: PartagePrescription | null;
  officines: OfficineOption[];
  couvertures: CouvertureOrdonnance[];
};

type Action = "partager" | "transferer" | null;

/** PAR-01 / PAR-02 : transmettre, transférer ou révoquer le partage d'une ordonnance. */
export function PartagerOrdonnance({
  prescriptionId,
  statut,
  partage,
  officines,
  couvertures
}: Props) {
  const router = useRouter();
  const [action, setAction] = useState<Action>(null);
  const [pharmacieId, setPharmacieId] = useState("");
  const [revocation, setRevocation] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const transmettable = peutTransmettrePrescription({ statut });
  const couvertureParId = new Map(couvertures.map(c => [c.pharmacieId, c]));
  const base = `/api/app/api/prescriptions/${encodeURIComponent(prescriptionId)}/partages`;
  const retours = `/session-expiree?next=${encodeURIComponent(`/compte/prescriptions/${prescriptionId}`)}`;

  const choix = officines.filter(o => action !== "transferer" || o.id !== partage?.pharmacieId);

  function annuler() {
    setAction(null);
    setRevocation(false);
    setPharmacieId("");
    setError(null);
  }

  async function envoyer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pharmacieId) {
      setError("Choisissez une officine.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const url = action === "transferer" ? `${base}/transferer` : base;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Active-Space": "MOI" },
        body: JSON.stringify({ pharmacieId: Number(pharmacieId) })
      });
      if (response.status === 401) {
        router.push(retours);
        return;
      }
      const data = (await response.json().catch(() => ({}))) as unknown;
      if (!response.ok) {
        setError(messageErreur(data, "Le partage n'a pas pu être enregistré."));
        return;
      }
      annuler();
      router.refresh();
    } catch {
      setError("Le service est momentanément indisponible.");
    } finally {
      setPending(false);
    }
  }

  async function revoquer() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`${base}/actif`, {
        method: "DELETE",
        headers: { "X-Active-Space": "MOI" }
      });
      if (response.status === 401) {
        router.push(retours);
        return;
      }
      const data = (await response.json().catch(() => ({}))) as unknown;
      if (!response.ok) {
        setError(messageErreur(data, "Le partage n'a pas pu être révoqué."));
        return;
      }
      annuler();
      router.refresh();
    } catch {
      setError("Le service est momentanément indisponible.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="encart encart--large" aria-labelledby="titre-partage-ordonnance">
      <h2 id="titre-partage-ordonnance">Partage avec une officine</h2>
      {partage ? (
        <>
          <p className="small muted">
            Ordonnance transmise à <strong>{partage.pharmacieNom ?? `officine n° ${partage.pharmacieId}`}</strong>
            {partage.depuis ? ` depuis le ${partage.depuis.slice(0, 10)}` : ""}.
          </p>
          {revocation ? (
            <div className="confirmation" role="alertdialog" aria-label="Confirmer la révocation">
              <span>
                Révoquer ce partage ? L&apos;officine ne pourra plus consulter cette ordonnance. Une
                réservation en cours chez cette officine bloque la révocation.
              </span>
              <button className="button confirmation__oui" type="button" onClick={revoquer} disabled={pending}>
                {pending ? "Révocation…" : "Confirmer la révocation"}
              </button>
              <button className="button confirmation__non" type="button" onClick={() => setRevocation(false)} disabled={pending}>
                Annuler
              </button>
            </div>
          ) : null}
          {error ? (
            <p className="alert alert--error" role="alert" aria-live="polite">
              {error}
            </p>
          ) : null}
          <div className="row">
            {transmettable ? (
              <button
                className="button button--contour"
                type="button"
                aria-expanded={action === "transferer"}
                onClick={() => {
                  setAction(action === "transferer" ? null : "transferer");
                  setPharmacieId("");
                  setRevocation(false);
                  setError(null);
                }}
              >
                {action === "transferer" ? "Annuler le transfert" : "Transférer à une autre officine"}
              </button>
            ) : null}
            <button
              className="button button--contour"
              type="button"
              aria-expanded={revocation}
              onClick={() => {
                setRevocation(current => !current);
                setAction(null);
                setError(null);
              }}
            >
              Révoquer le partage
            </button>
          </div>
        </>
      ) : transmettable ? (
        <>
          <p className="small muted">
            Transmettez cette ordonnance à une officine pour qu&apos;elle prépare vos médicaments.
          </p>
          {error ? (
            <p className="alert alert--error" role="alert" aria-live="polite">
              {error}
            </p>
          ) : null}
          <button
            className="button button--primary"
            type="button"
            aria-expanded={action === "partager"}
            onClick={() => {
              setAction(action === "partager" ? null : "partager");
              setPharmacieId("");
              setError(null);
            }}
          >
            {action === "partager" ? "Annuler" : "Transmettre à une officine"}
          </button>
        </>
      ) : (
        <p className="small muted">Cette ordonnance n&apos;est plus active : elle ne peut plus être transmise.</p>
      )}

      {action && !revocation ? (
        <form className="form" onSubmit={envoyer} style={{ marginTop: 16 }}>
          <div className="field">
            <label htmlFor={`officine-partage-${action}`}>
              {action === "transferer" ? "Nouvelle officine destinataire" : "Officine destinataire"} *
            </label>
            <select
              id={`officine-partage-${action}`}
              value={pharmacieId}
              onChange={e => setPharmacieId(e.target.value)}
              disabled={pending}
              required
              autoFocus
            >
              <option value="">Choisir une officine…</option>
              {choix.map(officine => {
                const couverture = couvertureParId.get(officine.id);
                const precision = couverture
                  ? couverture.complete
                    ? "couvre toute l'ordonnance"
                    : `couvre ${couverture.lignesCouvertes}/${couverture.lignesTotal} lignes`
                  : null;
                return (
                  <option key={officine.id} value={officine.id}>
                    {officine.name}{precision ? ` — ${precision}` : ""}
                  </option>
                );
              })}
            </select>
          </div>
          <div className="row">
            <button className="button button--primary" type="submit" disabled={pending || choix.length === 0}>
              {pending
                ? "Envoi…"
                : action === "transferer" ? "Transférer l'ordonnance" : "Transmettre l'ordonnance"}
            </button>
            <button className="button button--contour" type="button" onClick={annuler} disabled={pending}>
              Annuler
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
