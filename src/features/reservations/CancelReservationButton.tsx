"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type CancelReservationButtonProps = {
  reservationId: string;
};

export function CancelReservationButton({ reservationId }: CancelReservationButtonProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onCancel() {
    if (!window.confirm("Annuler définitivement cette réservation ?")) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/app/api/patient/reservations/${encodeURIComponent(reservationId)}/cancel`,
        { method: "POST" }
      );
      const data = (await response.json().catch(() => ({}))) as { message?: string };
      if (!response.ok) {
        setError(data.message ?? "L'annulation n'a pas abouti.");
        return;
      }
      router.refresh();
    } catch {
      setError("Le service est momentanément injoignable. Réessayez dans un instant.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="stack stack--tight">
      <button className="button button--ghost" type="button" onClick={onCancel} disabled={pending}>
        {pending ? "Annulation…" : "Annuler la réservation"}
      </button>
      {error ? (
        <p className="alert alert--error" role="alert" aria-live="polite">
          {error}
        </p>
      ) : null}
    </div>
  );
}
