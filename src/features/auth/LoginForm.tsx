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
  const href = `/api/auth/sso/start?next=${encodeURIComponent(next)}`;
  const message = erreur ? (MESSAGES[erreur] ?? "Connexion impossible.") : null;

  return (
    <div className="form">
      {message ? (
        <p className="alert alert--error" role="alert">
          {message}
        </p>
      ) : null}
      <a className="button button--primary button--block" href={href}>
        Se connecter avec Yowyob
      </a>
    </div>
  );
}
