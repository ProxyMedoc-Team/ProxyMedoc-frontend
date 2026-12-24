"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type StockView = {
  medicineId: string;
  medicineName: string;
  priceFcfa: number;
  availability: string;
  physicalQuantity: number;
  blockedQuantity: number;
  availableQuantity: number;
  alertThreshold: number;
  blocked: boolean;
};

export function StockActions({ stock }: { stock: StockView }) {
  const router = useRouter();
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("");
  const [threshold, setThreshold] = useState(String(stock.alertThreshold));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function adjust(receive: boolean) {
    const value = Number(delta);
    if (!Number.isInteger(value) || value <= 0) {
      setError(receive ? "Saisissez une quantité reçue positive." : "Saisissez une quantité valide.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/app/api/pharmacy/stock/${encodeURIComponent(stock.medicineId)}/${receive ? "receive" : "adjust"}`,
        {
          method: receive ? "POST" : "POST",
          headers: { "Content-Type": "application/json", "X-Active-Space": "OFFICINE" },
          body: JSON.stringify(receive ? { quantity: value, reason } : { quantityDelta: -value, reason })
        }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({})) as { message?: string };
        setError(data.message ?? "L'ajustement n'a pas pu être enregistré.");
        return;
      }
      setDelta("");
      setReason("");
      router.refresh();
    } catch {
      setError("Le service est momentanément indisponible.");
    } finally {
      setPending(false);
    }
  }

  async function setBlocked(blocked: boolean) {
    if (!reason.trim()) {
      setError("Un motif est obligatoire pour bloquer ou débloquer un produit.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/app/api/pharmacy/stock/${encodeURIComponent(stock.medicineId)}/block`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", "X-Active-Space": "OFFICINE" },
          body: JSON.stringify({ blocked, reason })
        }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({})) as { message?: string };
        setError(data.message ?? "La modification n'a pas pu être enregistrée.");
        return;
      }
      setReason("");
      router.refresh();
    } catch {
      setError("Le service est momentanément indisponible.");
    } finally {
      setPending(false);
    }
  }

  async function setAlertThreshold() {
    const value = Number(threshold);
    if (!Number.isInteger(value) || value < 0) {
      setError("Le seuil doit être un entier positif ou nul.");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/app/api/pharmacy/stock/${encodeURIComponent(stock.medicineId)}/threshold`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", "X-Active-Space": "OFFICINE" },
          body: JSON.stringify({ threshold: value })
        }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({})) as { message?: string };
        setError(data.message ?? "Le seuil n'a pas pu être enregistré.");
        return;
      }
      router.refresh();
    } catch {
      setError("Le service est momentanément indisponible.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="stack stack--tight">
      {error ? <p className="alert alert--error" role="alert">{error}</p> : null}
      <div className="row">
        <input
          aria-label={`Quantité pour ${stock.medicineName}`}
          className="input"
          type="number"
          min="1"
          value={delta}
          onChange={event => setDelta(event.target.value)}
          placeholder="Quantité"
        />
      </div>
      <div className="field">
        <label htmlFor={`reason-${stock.medicineId}`}>Motif</label>
        <input
          id={`reason-${stock.medicineId}`}
          type="text"
          maxLength={200}
          value={reason}
          onChange={event => setReason(event.target.value)}
        />
      </div>
      <div className="row">
        <input
          aria-label={`Seuil d'alerte pour ${stock.medicineName}`}
          className="input"
          type="number"
          min="0"
          value={threshold}
          onChange={event => setThreshold(event.target.value)}
        />
        <button className="button button--ghost" type="button" onClick={setAlertThreshold} disabled={pending}>Définir le seuil</button>
      </div>
      <div className="row">
        <button className="button button--primary" type="button" onClick={() => adjust(true)} disabled={pending}>Recevoir</button>
        <button className="button button--ghost" type="button" onClick={() => adjust(false)} disabled={pending}>Sortie</button>
        <button className="button button--ghost" type="button" onClick={() => setBlocked(!stock.blocked)} disabled={pending}>
          {stock.blocked ? "Débloquer" : "Bloquer"}
        </button>
      </div>
    </div>
  );
}
