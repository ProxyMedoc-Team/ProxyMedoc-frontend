"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { messageErreur } from "@/lib/proxymedoc/mapping";

const MESSAGE_MAX = 1000;
const TYPES = [
  { value: "PRIX", label: "Prix affiché" },
  { value: "STOCK", label: "Disponibilité" },
  { value: "HORAIRES", label: "Horaires" }
] as const;

type Props = {
  pharmacieId: string;
  pharmacieNom: string;
};

/** SIG-01 : signaler un prix, un stock ou des horaires à l'officine. */
export function SignalerOfficineButton({ pharmacieId, pharmacieNom }: Props) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [type, setType] = useState<string>("PRIX");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [succes, setSucces] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSucces(false);
    if (!message.trim()) {
      setError("Décrivez le problème constaté.");
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/app/api/signalements", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Active-Space": "MOI" },
        body: JSON.stringify({
          pharmacieId: Number(pharmacieId),
          type,
          message: message.trim()
        })
      });
      if (response.status === 401) {
        router.push("/session-expiree?next=%2Fcompte%2Fsignalements");
        return;
      }
      const data = (await response.json().catch(() => ({}))) as unknown;
      if (!response.ok) {
        setError(messageErreur(data, "Le signalement n'a pas pu être envoyé."));
        return;
      }
      setMessage("");
      setOuvert(false);
      setSucces(true);
    } catch {
      setError("Le service est momentanément indisponible.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="encart">
      <h2>Signaler une information</h2>
      <p className="small muted">
        Un prix, une disponibilité ou des horaires inexacts ? Prévenez {pharmacieNom} : l&apos;officine
        répondra sans connaître votre identité.
      </p>
      {succes ? (
        <p className="alert alert--info" role="status">
          Signalement envoyé.{" "}
          <Link className="accueil-lien" href="/compte/signalements">Suivre mes signalements →</Link>
        </p>
      ) : null}
      <button
        className="button button--contour"
        type="button"
        aria-expanded={ouvert}
        onClick={() => {
          setOuvert(current => !current);
          setError(null);
        }}
      >
        {ouvert ? "Fermer" : "Signaler un problème"}
      </button>
      {ouvert ? (
        <form className="form" onSubmit={onSubmit} style={{ marginTop: 16 }}>
          <div className="field">
            <label htmlFor="signalement-type">Type de problème</label>
            <select
              id="signalement-type"
              value={type}
              onChange={e => setType(e.target.value)}
              disabled={pending}
            >
              {TYPES.map(item => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="signalement-message">Votre message *</label>
            <textarea
              id="signalement-message"
              rows={3}
              required
              maxLength={MESSAGE_MAX}
              value={message}
              onChange={e => setMessage(e.target.value)}
              placeholder="Ex. : le prix indiqué pour ce produit n'est pas celui appliqué…"
              disabled={pending}
            />
          </div>
          {error ? (
            <p className="alert alert--error" role="alert" aria-live="polite">
              {error}
            </p>
          ) : null}
          <div className="row">
            <button className="button button--primary" type="submit" disabled={pending}>
              {pending ? "Envoi…" : "Envoyer le signalement"}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
