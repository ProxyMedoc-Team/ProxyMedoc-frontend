"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type DelayResponseButtonsProps = {
  reservationId: string;
};

export function DelayResponseButtons({ reservationId }: DelayResponseButtonsProps) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function respond(action: "accept-delay" | "decline-delay") {
    setPending(action);
    setError(null);
    try {
      const response = await fetch(
        `/api/app/api/patient/reservations/${encodeURIComponent(reservationId)}/${action}`,
        { method: "POST" }
      );
      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as { message?: string };
        setError(data.message ?? "La réponse n'a pas abouti.");
        return;
      }
      router.refresh();
    } catch {
      setError("Le service est momentanément injoignable. Réessayez dans un instant.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="stack stack--tight">
      <div className="row">
        <button
          className="button button--primary"
          type="button"
          onClick={() => respond("accept-delay")}
          disabled={pending !== null}
        >
          {pending === "accept-delay" ? "Acceptation…" : "Accepter le délai"}
        </button>
        <button
          className="button button--ghost"
          type="button"
          onClick={() => respond("decline-delay")}
          disabled={pending !== null}
        >
          {pending === "decline-delay" ? "Annulation…" : "Refuser le délai"}
        </button>
      </div>
      {error ? (
        <p className="alert alert--error" role="alert" aria-live="polite">
          {error}
        </p>
      ) : null}
    </div>
  );
}
