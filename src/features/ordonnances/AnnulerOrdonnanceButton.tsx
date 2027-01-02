"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { messageErreur } from "@/lib/proxymedoc/mapping";

type Props = {
  ordonnanceId: string;
};

/** PAP-03 : le patient annule son ordonnance tant qu'elle est EN_ATTENTE ou VALIDEE. */
export function AnnulerOrdonnanceButton({ ordonnanceId }: Props) {
  const router = useRouter();
  const [confirmer, setConfirmer] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onCancel() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/app/api/ordonnances-papier/${encodeURIComponent(ordonnanceId)}/statut`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", "X-Active-Space": "MOI" },
          body: JSON.stringify({ statut: "ANNULEE" })
        }
      );
      const data = (await response.json().catch(() => ({}))) as unknown;
      if (!response.ok) {
        setError(messageErreur(data, "L'annulation n'a pas abouti."));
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
          <span>Annuler cette ordonnance ? L&apos;officine sera prévenue.</span>
          <button className="button confirmation__oui" type="button" onClick={onCancel} disabled={pending} autoFocus>
            {pending ? "Annulation…" : "Oui, annuler"}
          </button>
          <button className="button confirmation__non" type="button" onClick={() => setConfirmer(false)} disabled={pending}>
            Garder
          </button>
        </div>
      ) : (
        <button className="button button--danger-contour" type="button" onClick={() => setConfirmer(true)}>
          Annuler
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
