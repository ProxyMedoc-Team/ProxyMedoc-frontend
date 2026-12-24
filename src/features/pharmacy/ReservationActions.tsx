"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type ActionsProps = {
  reservationId: string;
  status: string;
};

type ErrorBody = { message?: string };

async function readError(response: Response, fallback: string): Promise<string> {
  const data = (await response.json().catch(() => ({}))) as ErrorBody;
  return data.message ?? fallback;
}

export function ReservationActions({ reservationId, status }: ActionsProps) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [readyConfirmed, setReadyConfirmed] = useState(false);
  const [refusing, setRefusing] = useState(false);
  const [reason, setReason] = useState("");
  const [proposing, setProposing] = useState(false);
  const [delayValue, setDelayValue] = useState("");

  async function run(
    action: "confirm" | "prepare" | "ready" | "cancel" | "refuse" | "propose-delay"
  ) {
    if (action === "propose-delay" && !delayValue) return;
    setPending(action);
    setError(null);
    try {
      let body: string | undefined;
      if (action === "refuse") {
        body = JSON.stringify({ reason });
      } else if (action === "propose-delay") {
        body = JSON.stringify({ proposedReadyAt: new Date(delayValue).toISOString() });
      }
      const response = await fetch(
        `/api/app/api/pharmacy/reservations/${encodeURIComponent(reservationId)}/${action}`,
        {
          method: "POST",
          headers: { ...(body ? { "Content-Type": "application/json" } : {}), "X-Active-Space": "OFFICINE" },
          body
        }
      );
      if (!response.ok) {
        setError(await readError(response, "L'action n'a pas pu être enregistrée."));
        return;
      }
      if (action === "ready") {
        // Le code de retrait reste exclusivement dans l'espace privé du patient (D-SEC3).
        await response.json().catch(() => null);
        setReadyConfirmed(true);
        return;
      }
      router.refresh();
    } catch {
      setError("Le service est momentanément injoignable. Réessayez dans un instant.");
    } finally {
      setPending(null);
    }
  }

  if (readyConfirmed) {
    return (
      <div className="card stack stack--tight" role="status" aria-live="polite">
        <strong>Commande marquée comme prête</strong>
        <p className="small muted">
          Le patient consulte son code de retrait dans son espace privé. Demandez-lui de le
          présenter au comptoir lors de la remise.
        </p>
        <button className="button button--primary" type="button" onClick={() => router.refresh()}>
          Retour à la réservation
        </button>
      </div>
    );
  }

  const canConfirm = status === "EN_ATTENTE";
  const canPropose = status === "EN_ATTENTE";
  const canPrepare = status === "CONFIRMEE";
  const canReady = status === "EN_PREPARATION";
  const canRefuse = status === "EN_ATTENTE" || status === "CONFIRMEE";
  const canCancel = status === "EN_ATTENTE" || status === "CONFIRMEE" || status === "EN_PREPARATION";

  if (!canConfirm && !canPrepare && !canReady && !canRefuse && !canCancel) return null;

  return (
    <div className="stack stack--tight">
      {error ? (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      ) : null}
      {refusing ? (
        <div className="card stack stack--tight">
          <div className="field">
            <label htmlFor="refusal-reason">Motif du refus (facultatif)</label>
            <input
              id="refusal-reason"
              type="text"
              maxLength={200}
              value={reason}
              onChange={event => setReason(event.target.value)}
              placeholder="Ex. stock insuffisant"
            />
          </div>
          <div className="row">
            <button
              className="button button--primary"
              type="button"
              onClick={() => run("refuse")}
              disabled={pending !== null}
            >
              {pending === "refuse" ? "Envoi…" : "Confirmer le refus"}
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
      ) : proposing ? (
        <div className="card stack stack--tight">
          <div className="field">
            <label htmlFor="proposed-ready-at">Mise à disposition prévue</label>
            <input
              id="proposed-ready-at"
              type="datetime-local"
              value={delayValue}
              onChange={event => setDelayValue(event.target.value)}
              required
            />
          </div>
          <div className="row">
            <button
              className="button button--primary"
              type="button"
              onClick={() => run("propose-delay")}
              disabled={pending !== null || !delayValue}
            >
              {pending === "propose-delay" ? "Envoi…" : "Proposer ce délai"}
            </button>
            <button
              className="button button--ghost"
              type="button"
              onClick={() => setProposing(false)}
              disabled={pending !== null}
            >
              Retour
            </button>
          </div>
        </div>
      ) : (
        <div className="row">
          {canConfirm ? (
            <button
              className="button button--primary"
              type="button"
              onClick={() => run("confirm")}
              disabled={pending !== null}
            >
              {pending === "confirm" ? "Confirmation…" : "Confirmer la demande"}
            </button>
          ) : null}
          {canPrepare ? (
            <button
              className="button button--primary"
              type="button"
              onClick={() => run("prepare")}
              disabled={pending !== null}
            >
              {pending === "prepare" ? "Démarrage…" : "Démarrer la préparation"}
            </button>
          ) : null}
          {canReady ? (
            <button
              className="button button--primary"
              type="button"
              onClick={() => run("ready")}
              disabled={pending !== null}
            >
              {pending === "ready" ? "Préparation…" : "Marquer prête"}
            </button>
          ) : null}
          {canPropose ? (
            <button
              className="button button--ghost"
              type="button"
              onClick={() => setProposing(true)}
              disabled={pending !== null}
            >
              Proposer un délai
            </button>
          ) : null}
          {canRefuse ? (
            <button
              className="button button--ghost"
              type="button"
              onClick={() => setRefusing(true)}
              disabled={pending !== null}
            >
              Refuser
            </button>
          ) : null}
          {canCancel ? (
            <button
              className="button button--ghost"
              type="button"
              onClick={() => run("cancel")}
              disabled={pending !== null}
            >
              {pending === "cancel" ? "Annulation…" : "Annuler"}
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}

export function WithdrawalForm({ reservationId }: { reservationId: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/app/api/pharmacy/reservations/${encodeURIComponent(reservationId)}/withdraw`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Active-Space": "OFFICINE" },
          body: JSON.stringify({ code })
        }
      );
      if (!response.ok) {
        setError(await readError(response, "Le retrait n'a pas pu être enregistré."));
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
    <form className="stack stack--tight" onSubmit={onSubmit}>
      <h2>Valider le retrait</h2>
      <p className="small muted">
        Saisissez le code à 6 chiffres présenté par le patient.
      </p>
      <div className="field code-input">
        <label htmlFor="withdrawal-code">Code de retrait</label>
        <input
          id="withdrawal-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]{6}"
          maxLength={6}
          value={code}
          onChange={event => setCode(event.target.value.replace(/\D/g, ""))}
          required
        />
      </div>
      {error ? (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="button button--primary" type="submit" disabled={pending || code.length !== 6}>
        {pending ? "Validation…" : "Confirmer le retrait"}
      </button>
    </form>
  );
}
