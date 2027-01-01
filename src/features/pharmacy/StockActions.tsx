"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { StockOffre } from "@/lib/proxymedoc/serveur";

export type StockView = StockOffre;

type Mode = "recevoir" | "sortie" | "ajustement" | "inventaire" | "seuil" | "modifier" | "activation";

const MODES: { value: Mode; label: (stock: StockView) => string }[] = [
  { value: "recevoir", label: () => "Recevoir" },
  { value: "sortie", label: () => "Sortie" },
  { value: "ajustement", label: () => "Ajustement" },
  { value: "inventaire", label: () => "Inventaire" },
  { value: "seuil", label: () => "Seuil" },
  { value: "modifier", label: () => "Modifier" },
  { value: "activation", label: stock => (stock.active ? "Désactiver" : "Réactiver") }
];

const MOTIFS: Partial<Record<Mode, string>> = {
  recevoir: "Réception fournisseur",
  sortie: "Sortie comptoir",
  ajustement: "Ajustement de stock",
  inventaire: "Inventaire"
};

async function lireErreur(response: Response, fallback: string) {
  const data = await response.json().catch(() => ({})) as { message?: string };
  return data.message ?? fallback;
}

/** Actions d'une offre du stock : mouvements (ENTREE, SORTIE, INVENTAIRE), seuil, désactivation. */
export function StockActions({ stock }: { stock: StockView }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode | null>(null);
  const [quantite, setQuantite] = useState("");
  const [reason, setReason] = useState("");
  const [threshold, setThreshold] = useState(String(stock.alertThreshold));
  const [prix, setPrix] = useState(String(stock.priceFcfa));
  const [uniteVente, setUniteVente] = useState("boîte");
  const [publiee, setPubliee] = useState(stock.published);
  const [delivrable, setDelivrable] = useState(stock.deliverable);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const base = `/api/app/api/officine/offres/${encodeURIComponent(stock.medicineId)}`;
  const idBase = `stock-${stock.medicineId}`;

  function choisir(value: Mode) {
    setError(null);
    setQuantite(value === "inventaire" ? String(stock.physicalQuantity) : "");
    setReason(MOTIFS[value] ?? "");
    if (value === "modifier") {
      setPrix(String(stock.priceFcfa));
      setPubliee(stock.published);
      setDelivrable(stock.deliverable);
    }
    setMode(current => (current === value ? null : value));
  }

  async function envoyer(path: string, method: "POST" | "PATCH", body: unknown, fallback: string) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`${base}${path}`, {
        method,
        headers: { "Content-Type": "application/json", "X-Active-Space": "OFFICINE" },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      if (!response.ok) {
        setError(await lireErreur(response, fallback));
        return;
      }
      setQuantite("");
      setReason("");
      setMode(null);
      router.refresh();
    } catch {
      setError("Le service est momentanément indisponible.");
    } finally {
      setPending(false);
    }
  }

  function valider(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (mode === "recevoir" || mode === "sortie" || mode === "inventaire" || mode === "ajustement") {
      const value = Number(quantite);
      if (mode === "ajustement") {
        if (!Number.isInteger(value) || value === 0) {
          setError("Saisissez un ajustement non nul (ex. -2 ou 3).");
          return;
        }
      } else {
        const minimum = mode === "inventaire" ? 0 : 1;
        if (!Number.isInteger(value) || value < minimum) {
          setError(mode === "inventaire" ? "Saisissez la quantité comptée (0 ou plus)." : "Saisissez une quantité positive.");
          return;
        }
      }
      if (!reason.trim()) {
        setError("Le motif est obligatoire.");
        return;
      }
      const type = mode === "recevoir" ? "ENTREE" : mode === "sortie" ? "SORTIE" : mode === "ajustement" ? "AJUSTEMENT" : "INVENTAIRE";
      void envoyer("/mouvements", "POST", { type, quantite: value, motif: reason.trim() }, "Le mouvement n'a pas pu être enregistré.");
    } else if (mode === "seuil") {
      const value = Number(threshold);
      if (!Number.isInteger(value) || value < 0) {
        setError("Le seuil doit être un entier positif ou nul.");
        return;
      }
      void envoyer("", "PATCH", { seuilAlerte: value }, "Le seuil n'a pas pu être enregistré.");
    } else if (mode === "modifier") {
      const valuePrix = Number(prix);
      if (!Number.isInteger(valuePrix) || valuePrix < 0) {
        setError("Le prix doit être un entier FCFA positif ou nul.");
        return;
      }
      const body: Record<string, unknown> = { prix: valuePrix, publiee, delivrable };
      if (uniteVente.trim()) body.uniteVente = uniteVente.trim();
      void envoyer("", "PATCH", body, "L'offre n'a pas pu être modifiée.");
    } else if (mode === "activation") {
      void envoyer(stock.active ? "/desactiver" : "/reactiver", "POST", undefined, "La modification n'a pas pu être enregistrée.");
    }
  }

  const avecQuantite = mode === "recevoir" || mode === "sortie" || mode === "inventaire" || mode === "ajustement";

  return (
    <>
      <div className="stock-actions" role="group" aria-label={`Action sur le stock de ${stock.medicineName}`}>
        {MODES.map(item => (
          <button
            key={item.value}
            className={`stock-actions__bouton${mode === item.value ? " stock-actions__bouton--actif" : ""}`}
            type="button"
            aria-pressed={mode === item.value}
            aria-controls={mode === item.value ? `${idBase}-form` : undefined}
            onClick={() => choisir(item.value)}
            disabled={pending}
          >
            {item.label(stock)}
          </button>
        ))}
      </div>

      {mode ? (
        <form className="stock-form" id={`${idBase}-form`} onSubmit={valider}>
          {avecQuantite ? (
            <div className="field">
              <label htmlFor={`${idBase}-quantite`}>
                {mode === "recevoir" ? "Quantité reçue" : mode === "sortie" ? "Quantité sortie" : mode === "ajustement" ? "Ajustement (+/-)" : "Quantité comptée en rayon"}
              </label>
              <input
                id={`${idBase}-quantite`}
                type="number"
                min={mode === "inventaire" ? 0 : mode === "ajustement" ? undefined : 1}
                inputMode="numeric"
                value={quantite}
                onChange={event => setQuantite(event.target.value)}
                autoFocus
              />
            </div>
          ) : null}
          {mode === "modifier" ? (
            <>
              <div className="field">
                <label htmlFor={`${idBase}-prix`}>Prix (FCFA)</label>
                <input id={`${idBase}-prix`} type="number" min="0" step="1" inputMode="numeric" value={prix} onChange={e => setPrix(e.target.value)} autoFocus />
              </div>
              <div className="field">
                <label htmlFor={`${idBase}-unite`}>Unité de vente</label>
                <input id={`${idBase}-unite`} type="text" maxLength={30} value={uniteVente} onChange={e => setUniteVente(e.target.value)} placeholder="boîte, flacon…" />
              </div>
              <label className="small" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="checkbox" checked={publiee} onChange={e => setPubliee(e.target.checked)} />
                Visible dans la recherche patients
              </label>
              <label className="small" style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <input type="checkbox" checked={delivrable} onChange={e => setDelivrable(e.target.checked)} />
                Délivrable
              </label>
            </>
          ) : null}
          {mode === "seuil" ? (
            <div className="field">
              <label htmlFor={`${idBase}-seuil`}>Seuil d&apos;alerte</label>
              <input
                id={`${idBase}-seuil`}
                type="number"
                min="0"
                inputMode="numeric"
                value={threshold}
                onChange={event => setThreshold(event.target.value)}
                autoFocus
              />
            </div>
          ) : null}
          {avecQuantite ? (
            <div className="field">
              <label htmlFor={`${idBase}-motif`}>Motif</label>
              <input
                id={`${idBase}-motif`}
                type="text"
                maxLength={200}
                value={reason}
                onChange={event => setReason(event.target.value)}
                required
              />
            </div>
          ) : null}
          {mode === "activation" ? (
            <p className="small">
              {stock.active
                ? "L'offre disparaîtra de la recherche et ne pourra plus être réservée. Le stock est conservé."
                : "L'offre redeviendra visible et réservable."}
            </p>
          ) : null}
          {error ? <p className="alert alert--error" role="alert">{error}</p> : null}
          <button className="button button--primary" type="submit" disabled={pending}>
            {pending ? "Enregistrement…" : mode === "activation" ? (stock.active ? "Désactiver l'offre" : "Réactiver l'offre") : "Valider"}
          </button>
        </form>
      ) : null}
    </>
  );
}
