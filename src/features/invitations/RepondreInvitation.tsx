"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { messageErreur } from "@/lib/proxymedoc/mapping";

type Props = {
  invitationId: string;
  pharmacieNom: string;
};

/** IDN-06 : accepter ou refuser une invitation à rejoindre une officine. */
export function RepondreInvitation({ invitationId, pharmacieNom }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState<"accepter" | "refuser" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);

  async function repondre(decision: "accepter" | "refuser") {
    if (decision === "accepter" &&
        !window.confirm(`Rejoindre l'équipe de ${pharmacieNom} ? Cette officine apparaîtra ensuite dans vos espaces.`)) {
      return;
    }
    setPending(decision);
    setError(null);
    setSucces(null);
    try {
      const response = await fetch(
        `/api/app/api/invitations/${encodeURIComponent(invitationId)}/${decision}`,
        { method: "POST", headers: { "X-Active-Space": "MOI" } }
      );
      if (response.status === 401) {
        router.push("/session-expiree?next=%2Fcompte%2Finvitations");
        return;
      }
      const data = (await response.json().catch(() => ({}))) as unknown;
      if (!response.ok) {
        setError(messageErreur(data, "Votre réponse n'a pas pu être enregistrée."));
        return;
      }
      setSucces(
        decision === "accepter"
          ? "Invitation acceptée. L'officine est désormais disponible dans le sélecteur d'espace."
          : "Invitation refusée."
      );
      router.refresh();
    } catch {
      setError("Le service est momentanément indisponible.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div>
      <div className="row">
        <button
          className="button button--primary"
          type="button"
          onClick={() => void repondre("accepter")}
          disabled={pending !== null}
        >
          {pending === "accepter" ? "Acceptation…" : "Accepter"}
        </button>
        <button
          className="button button--contour"
          type="button"
          onClick={() => void repondre("refuser")}
          disabled={pending !== null}
        >
          {pending === "refuser" ? "Refus…" : "Refuser"}
        </button>
      </div>
      {error ? (
        <p className="alert alert--error" role="alert" aria-live="polite" style={{ marginTop: 12 }}>
          {error}
        </p>
      ) : null}
      {succes ? (
        <p className="alert alert--info" role="status" style={{ marginTop: 12 }}>
          {succes}
        </p>
      ) : null}
    </div>
  );
}
