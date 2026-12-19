type RegisterFormProps = {
  next?: string;
  erreur?: string;
};

const MESSAGES: Record<string, string> = {
  "sso-indisponible": "Le service d'identité n'est pas configuré. Contactez l'administrateur.",
  "sso-refuse": "L'inscription a été interrompue. Vous pouvez recommencer.",
  "sso-echec": "L'inscription n'a pas pu être finalisée. Recommencez."
};

/** L'inscription se fait sur YowAuth (SSO) : ce composant envoie simplement l'utilisateur là-bas. */
export function RegisterForm({ next = "/compte", erreur }: RegisterFormProps) {
  const href = `/api/auth/sso/start?prompt=create&next=${encodeURIComponent(next)}`;
  const message = erreur ? (MESSAGES[erreur] ?? "Inscription impossible.") : null;

  return (
    <div className="form">
      <p>
        Votre compte Proxymedoc est créé sur le portail sécurisé Yowyob : mot de passe, vérification
        de votre courriel et de votre téléphone s&apos;y font en une seule fois.
      </p>
      {message ? (
        <p className="alert alert--error" role="alert">
          {message}
        </p>
      ) : null}
      {/* Un <a> et non un <Link> : la route redirige vers un autre site. */}
      <a className="button button--primary button--block" href={href}>
        Créer mon compte
      </a>
      <p className="small muted">
        En créant un compte, vous acceptez que Proxymedoc transmette à l&apos;officine choisie les
        informations nécessaires à votre réservation.
      </p>
    </div>
  );
}
