"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { messageErreur } from "@/lib/proxymedoc/mapping";

const MOTIF_MAX = 1000;

/** CNF-02 : demander l'anonymisation du compte (POST /api/patients/me/effacement). */
export function DemanderEffacementButton() {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(false);
  const [motif, setMotif] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/app/api/patients/me/effacement", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Active-Space": "MOI" },
        body: JSON.stringify({ motif: motif.trim() ? motif.trim() : null })
      });
      if (response.status === 401) {
        router.push("/session-expiree?next=%2Fcompte%2Fdonnees");
        return;
      }
      const data = (await response.json().catch(() => ({}))) as unknown;
      if (!response.ok) {
        setError(messageErreur(data, "La demande n'a pas pu être enregistrée."));
        return;
      }
      setOuvert(false);
      setMotif("");
      router.refresh();
    } catch {
      setError("Le service est momentanément indisponible.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button
        className="button button--danger-contour"
        type="button"
        aria-expanded={ouvert}
        onClick={() => {
          setOuvert(current => !current);
          setError(null);
        }}
      >
        {ouvert ? "Annuler" : "Demander l'effacement de mes données"}
      </button>

      {ouvert ? (
        <form className="form" onSubmit={onSubmit} style={{ marginTop: 16 }}>
          <div className="confirmation" role="alertdialog" aria-label="Confirmer la demande d'effacement">
            <span>
              Votre compte sera anonymisé si la demande est acceptée. Vous ne pourrez plus vous connecter.
              Les données que la loi impose de conserver (ordonnances, réservations, reçus) resteront
              rattachées au compte anonymisé.
            </span>
          </div>
          <div className="field">
            <label htmlFor="motif-effacement">Motif de votre demande (facultatif)</label>
            <textarea
              id="motif-effacement"
              rows={3}
              maxLength={MOTIF_MAX}
              value={motif}
              onChange={e => setMotif(e.target.value)}
              placeholder="Ex. : je n'utilise plus le service…"
              disabled={pending}
            />
          </div>
          {error ? (
            <p className="alert alert--error" role="alert" aria-live="polite">
              {error}
            </p>
          ) : null}
          <div className="row">
            <button className="button confirmation__oui" type="submit" disabled={pending} autoFocus>
              {pending ? "Envoi…" : "Confirmer la demande"}
            </button>
            <button
              className="button button--contour"
              type="button"
              onClick={() => setOuvert(false)}
              disabled={pending}
            >
              Garder mon compte
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
