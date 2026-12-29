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
      const response = await fetch("/api/app/api/patient/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pharmacyId,
          items: [{ medicineId, quantity }]
        })
      });
      const data = (await response.json().catch(() => ({}))) as {
        id?: string;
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
      router.push(`/compte/reservations/${data.id}`);
      router.refresh();
    } catch {
      setError("Le service est momentanément injoignable. Réessayez dans un instant.");
    } finally {
      setPending(false);
    }
  }

  if (!open) {
    return (
      <button className="button button--primary" type="button" onClick={() => setOpen(true)}>
        Réserver
      </button>
    );
  }

  return (
    <form className="reserve-form" onSubmit={onSubmit}>
      <p className="small">
        Réserver <strong>{medicineName}</strong> dans cette officine.
      </p>
      <div className="field">
        <label htmlFor={`quantity-${medicineId}`}>Quantité</label>
        <select
          id={`quantity-${medicineId}`}
          value={quantity}
          onChange={event => setQuantity(Number(event.target.value))}
        >
          {Array.from({ length: maxQuantity }, (_, index) => index + 1).map(value => (
            <option value={value} key={value}>
              {value}
            </option>
          ))}
        </select>
      </div>
      <p className="small">
        Vérifiez votre demande : {quantity} × {medicineName} chez {pharmacyName}, total estimé{" "}
        <strong>{formatFcfa(quantity * unitPrice)}</strong>. La pharmacie doit encore l’accepter.
      </p>
      {error ? (
        <p className="alert alert--error" role="alert" aria-live="polite">
          {error}
        </p>
      ) : null}
      <div className="row">
        <button className="button button--primary" type="submit" disabled={pending}>
          {pending ? "Envoi…" : "Envoyer la demande"}
        </button>
        <button
          className="button button--ghost"
          type="button"
          onClick={() => setOpen(false)}
          disabled={pending}
        >
          Annuler
        </button>
      </div>
    </form>
  );
}
