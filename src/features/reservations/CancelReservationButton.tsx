"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type CancelReservationButtonProps = {
  reservationId: string;
};

/** Annulation avec confirmation dans la page (écran « Détail réservation » de la maquette). */
export function CancelReservationButton({ reservationId }: CancelReservationButtonProps) {
  const router = useRouter();
  const [confirmer, setConfirmer] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onCancel() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/app/api/reservations/${encodeURIComponent(reservationId)}/statut`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", "X-Active-Space": "MOI" },
          body: JSON.stringify({ statut: "ANNULEE" })
        }
      );
      const data = (await response.json().catch(() => ({}))) as { message?: string };
      if (!response.ok) {
        setError(data.message ?? "L'annulation n'a pas abouti.");
        return;
      }
      setConfirmer(false);
      router.refresh();
    } catch {
      setError("Le service est momentanément injoignable. Réessayez dans un instant.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {confirmer ? (
        <div className="confirmation" role="alertdialog" aria-label="Confirmer l'annulation">
          <span>Annuler cette réservation ? L&apos;officine sera prévenue et les boîtes seront libérées.</span>
          <button className="button confirmation__oui" type="button" onClick={onCancel} disabled={pending} autoFocus>
            {pending ? "Annulation…" : "Oui, annuler"}
          </button>
          <button className="button confirmation__non" type="button" onClick={() => setConfirmer(false)} disabled={pending}>
            Garder
          </button>
        </div>
      ) : (
        <button className="button button--danger-contour" type="button" onClick={() => setConfirmer(true)}>
          Annuler la réservation
        </button>
      )}
      {error ? (
        <p className="alert alert--error" role="alert" aria-live="polite">
          {error}
        </p>
      ) : null}
    </>
  );
}
