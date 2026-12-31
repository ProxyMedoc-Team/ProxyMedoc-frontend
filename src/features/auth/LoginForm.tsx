"use client";

import { useEffect, useState } from "react";

type LoginFormProps = {
  next: string;
  erreur?: string;
};

const MESSAGES: Record<string, string> = {
  "sso-indisponible": "Le service d'identité n'est pas configuré. Contactez l'administrateur.",
  "sso-refuse": "La connexion a été interrompue. Vous pouvez recommencer.",
  "sso-echec": "La connexion n'a pas pu être finalisée. Recommencez."
};

/** La connexion se fait sur YowAuth (SSO). */
export function LoginForm({ next, erreur }: LoginFormProps) {
  const [ouverture, setOuverture] = useState(false);

  // Retour arrière depuis YowAuth : la page revient du cache, on réaffiche le bouton normal.
  useEffect(() => {
    function surRetour(event: PageTransitionEvent) {
      if (event.persisted) setOuverture(false);
    }
    window.addEventListener("pageshow", surRetour);
    return () => window.removeEventListener("pageshow", surRetour);
  }, []);
  const href = `/api/auth/sso/start?next=${encodeURIComponent(next)}`;
  const message = erreur ? (MESSAGES[erreur] ?? "Connexion impossible.") : null;

  return (
    <div className="form">
      {message ? (
        <p className="alert alert--error" role="alert">
          {message}
        </p>
      ) : null}
      <a
        className="button button--primary button--block auth-bouton"
        href={href}
        aria-busy={ouverture}
        onClick={() => setOuverture(true)}
      >
        {ouverture ? <span className="accueil-charge" aria-hidden="true" /> : null}
        {ouverture ? "Ouverture de YowAuth…" : "Continuer avec YowAuth"}
      </a>
    </div>
  );
}
