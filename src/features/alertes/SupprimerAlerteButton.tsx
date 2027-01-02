"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { messageErreur } from "@/lib/proxymedoc/mapping";

type Props = {
  alerteId: string;
};

/** NOT-04 : supprimer une alerte de disponibilité (DELETE /api/alertes/{id}). */
export function SupprimerAlerteButton({ alerteId }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSupprimer() {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/app/api/alertes/${encodeURIComponent(alerteId)}`,
        { method: "DELETE", headers: { "X-Active-Space": "MOI" } }
      );
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as unknown;
        setError(messageErreur(data, "La suppression n'a pas abouti."));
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
    <>
      <button className="button button--danger-contour" type="button" onClick={onSupprimer} disabled={pending}>
        {pending ? "Suppression…" : "Supprimer"}
      </button>
      {error ? (
        <p className="alert alert--error" role="alert" aria-live="polite">
          {error}
        </p>
      ) : null}
    </>
  );
}
