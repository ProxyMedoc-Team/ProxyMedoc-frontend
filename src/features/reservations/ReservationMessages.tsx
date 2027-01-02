"use client";

import { useEffect, useState, type FormEvent } from "react";
import { versConversation, messageErreur, type ConversationReservation } from "@/lib/proxymedoc/mapping";

type Props = {
  reservationId: string;
  space: "MOI" | "OFFICINE";
};

async function lireConversation(reservationId: string, space: Props["space"]): Promise<ConversationReservation | null> {
  const res = await fetch(`/api/app/api/reservations/${encodeURIComponent(reservationId)}/messages`, {
    headers: { "X-Active-Space": space },
    cache: "no-store"
  });
  if (!res.ok) throw new Error(String(res.status));
  return versConversation(await res.json().catch(() => null));
}

export function ReservationMessages({ reservationId, space }: Props) {
  const [conversation, setConversation] = useState<ConversationReservation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [texte, setTexte] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await lireConversation(reservationId, space);
        if (!cancelled) setConversation(data);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error && e.message === "403" ? "Vous n'avez pas accès à cette conversation." : "La conversation ne peut pas être chargée.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [reservationId, space]);

  async function onSend(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = texte.trim();
    if (!value) return;
    setSending(true);
    setSendError(null);
    try {
      const res = await fetch(`/api/app/api/reservations/${encodeURIComponent(reservationId)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Active-Space": space },
        body: JSON.stringify({ texte: value })
      });
      const data = (await res.json().catch(() => ({}))) as unknown;
      if (!res.ok) {
        setSendError(res.status === 409 ? "La conversation n'est plus ouverte." : messageErreur(data, "Le message n'a pas pu être envoyé."));
        return;
      }
      setTexte("");
      const refreshed = await lireConversation(reservationId, space).catch(() => null);
      if (refreshed) setConversation(refreshed);
    } catch {
      setSendError("Service momentanément indisponible.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="encart encart--large">
      <h2>{space === "MOI" ? "Messages avec l'officine" : "Messages avec le patient"}</h2>
      {loading ? <p className="small muted">Chargement…</p> : null}
      {error ? <p className="alert alert--error" role="alert">{error}</p> : null}
      {conversation && conversation.messages.length === 0 ? <p className="muted">Aucun message pour le moment.</p> : null}
      {conversation && conversation.messages.length > 0 ? (
        <ul className="lignes">
          {conversation.messages.map(m => (
            <li className="ligne" key={m.id}>
              <span className="ligne__texte">
                <strong>{m.cote === "OFFICINE" ? "Officine" : m.cote === "PATIENT" ? "Patient" : "Message"}</strong>
                <span>{m.texte}</span>
              </span>
              <span className="small muted">{m.creeLe ? new Date(m.creeLe).toLocaleString("fr-FR") : ""}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {conversation ? (
        <form className="form" onSubmit={onSend} style={{ marginTop: 16 }}>
          {!conversation.ouverte ? <p className="small muted">La conversation est fermée.</p> : null}
          <div className="field">
            <label htmlFor={`msg-${reservationId}`}>Votre message</label>
            <input id={`msg-${reservationId}`} type="text" maxLength={500} value={texte} onChange={e => setTexte(e.target.value)} disabled={!conversation.ouverte || sending} placeholder={space === "MOI" ? "Écrire un message à l'officine…" : "Écrire un message au patient…"} />
          </div>
          {sendError ? <p className="alert alert--error" role="alert">{sendError}</p> : null}
          <div className="row">
            <button className="button button--primary" type="submit" disabled={!conversation.ouverte || sending || !texte.trim()}>
              {sending ? "Envoi…" : "Envoyer"}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
