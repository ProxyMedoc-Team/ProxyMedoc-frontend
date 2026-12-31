"use client";

import { useState } from "react";
import { formatFcfa } from "@/features/search/types";
import { useRouter } from "next/navigation";

type ReserveButtonProps = {
  pharmacyId: string;
  medicineId: string;
  medicineName: string;
  pharmacyName: string;
  unitPrice: number;
  maxQuantity: number;
};

export function ReserveButton({
  pharmacyId,
  medicineId,
  medicineName,
  pharmacyName,
  unitPrice,
  maxQuantity
}: ReserveButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/app/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Active-Space": "MOI" },
        body: JSON.stringify({
          medicamentId: Number(medicineId),
          pharmacieId: Number(pharmacyId),
          quantite: quantity
        })
      });
      const data = (await response.json().catch(() => ({}))) as {
        id?: string | number;
        message?: string;
      };
      if (!response.ok) {
        setError(data.message ?? "La réservation n'a pas pu être créée.");
        return;
      }
      if (!data.id) {
        setError("La réservation a été créée mais son identifiant est indisponible.");
        return;
      }
      router.push(`/compte/reservations/${encodeURIComponent(String(data.id))}`);
      router.refresh();
    } catch {
      setError("Le service est momentanément injoignable. Réessayez dans un instant.");
    } finally {
      setPending(false);
    }
  }

  if (!open) {
    return (
      <button className="button button--contour" type="button" onClick={() => setOpen(true)}>
        Réserver
      </button>
    );
  }

  return (
    <form className="reserve-form" onSubmit={onSubmit}>
      <div className="quantite">
        <span className="quantite__libelle" id={`quantite-${medicineId}`}>
          Quantité
        </span>
        <span className="quantite__choix" role="group" aria-labelledby={`quantite-${medicineId}`}>
          <button
            type="button"
            aria-label="Retirer une boîte"
            onClick={() => setQuantity(q => Math.max(1, q - 1))}
            disabled={quantity <= 1 || pending}
          >
            −
          </button>
          <output aria-live="polite">{quantity}</output>
          <button
            type="button"
            aria-label="Ajouter une boîte"
            onClick={() => setQuantity(q => Math.min(maxQuantity, q + 1))}
            disabled={quantity >= maxQuantity || pending}
          >
            +
          </button>
        </span>
      </div>
      <p className="small">
        {quantity} × {medicineName} chez {pharmacyName}. L’officine doit encore valider la demande ; les boîtes vous sont réservées 7 jours.
      </p>
      {error ? (
        <p className="alert alert--error" role="alert" aria-live="polite">
          {error}
        </p>
      ) : null}
      <button className="button button--primary" type="submit" disabled={pending}>
        {pending ? "Envoi…" : `Confirmer · ${formatFcfa(quantity * unitPrice)}`}
      </button>
      <button className="button button--ghost" type="button" onClick={() => setOpen(false)} disabled={pending}>
        Annuler
      </button>
    </form>
  );
}
