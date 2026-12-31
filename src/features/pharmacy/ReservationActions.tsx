"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type ActionsProps = {
  reservationId: string;
  status: string;
};

type Statut = "VALIDE" | "REFUSEE" | "RETIREE";

async function readError(response: Response, fallback: string): Promise<string> {
  const data = (await response.json().catch(() => ({}))) as { message?: string };
  return data.message ?? fallback;
}

/**
 * Actions de l'officine sur une réservation (PATCH /api/reservations/{id}/statut) :
 * EN_ATTENTE → VALIDE ou REFUSEE (motif requis), VALIDE → RETIREE au comptoir.
 */
export function ReservationActions({ reservationId, status }: ActionsProps) {
  const router = useRouter();
  const [pending, setPending] = useState<Statut | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refusing, setRefusing] = useState(false);
  const [confirmRetrait, setConfirmRetrait] = useState(false);
  const [reason, setReason] = useState("");

  async function changer(statut: Statut) {
    if (statut === "REFUSEE" && !reason.trim()) {
      setError("Indiquez le motif du refus : le patient le verra.");
      return;
    }
    setPending(statut);
    setError(null);
    try {
      const response = await fetch(
        `/api/app/api/reservations/${encodeURIComponent(reservationId)}/statut`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json", "X-Active-Space": "OFFICINE" },
          body: JSON.stringify(statut === "REFUSEE" ? { statut, motif: reason.trim() } : { statut })
        }
      );
      if (!response.ok) {
        setError(
          response.status === 409
            ? "La réservation a changé entre-temps. Rechargez la page avant de réessayer."
            : await readError(response, "L'action n'a pas pu être enregistrée.")
        );
        return;
      }
      setRefusing(false);
      setConfirmRetrait(false);
      router.refresh();
    } catch {
      setError("Le service est momentanément injoignable. Réessayez dans un instant.");
    } finally {
      setPending(null);
    }
  }

  if (status !== "EN_ATTENTE" && status !== "VALIDE") return null;

  return (
    <div className="stack stack--tight">
      {error ? (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      ) : null}

      {status === "EN_ATTENTE" && refusing ? (
        <div className="stack stack--tight">
          <div className="field">
            <label htmlFor="refusal-reason">Motif du refus</label>
            <input
              id="refusal-reason"
              type="text"
              maxLength={200}
              value={reason}
              onChange={event => setReason(event.target.value)}
              placeholder="Ex. stock insuffisant"
              required
              autoFocus
            />
          </div>
          <div className="row">
            <button
              className="button button--primary"
              type="button"
              onClick={() => changer("REFUSEE")}
              disabled={pending !== null}
            >
              {pending === "REFUSEE" ? "Envoi…" : "Confirmer le refus"}
            </button>
            <button
              className="button button--ghost"
              type="button"
              onClick={() => setRefusing(false)}
              disabled={pending !== null}
            >
              Retour
            </button>
          </div>
        </div>
      ) : null}

      {status === "EN_ATTENTE" && !refusing ? (
        <div className="row">
          <button
            className="button button--primary"
            type="button"
            onClick={() => changer("VALIDE")}
            disabled={pending !== null}
          >
            {pending === "VALIDE" ? "Validation…" : "Valider la demande"}
          </button>
          <button
            className="button button--ghost"
            type="button"
            onClick={() => setRefusing(true)}
            disabled={pending !== null}
          >
            Refuser
          </button>
        </div>
      ) : null}

      {status === "VALIDE" ? (
        confirmRetrait ? (
          <div className="stack stack--tight" role="alertdialog" aria-label="Confirmer le retrait">
            <p className="small">
              Les boîtes réservées sortiront du stock. Confirmez seulement si le patient est au comptoir.
            </p>
            <div className="row">
              <button
                className="button button--primary"
                type="button"
                onClick={() => changer("RETIREE")}
                disabled={pending !== null}
                autoFocus
              >
                {pending === "RETIREE" ? "Enregistrement…" : "Oui, remis au patient"}
              </button>
              <button
                className="button button--ghost"
                type="button"
                onClick={() => setConfirmRetrait(false)}
                disabled={pending !== null}
              >
                Retour
              </button>
            </div>
          </div>
        ) : (
          <div className="row">
            <button
              className="button button--primary"
              type="button"
              onClick={() => setConfirmRetrait(true)}
              disabled={pending !== null}
            >
              Enregistrer le retrait
            </button>
          </div>
        )
      ) : null}
    </div>
  );
}
