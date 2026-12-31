"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { KeyboardEvent } from "react";

export type Profil = "patient" | "pharmacien" | "medecin";

type RegisterFormProps = {
  /** Destination explicite après inscription (paramètre « next ») ; sinon elle dépend du profil. */
  next?: string;
  erreur?: string;
  profilInitial?: Profil;
};

const MESSAGES: Record<string, string> = {
  "sso-indisponible": "Le service d'identité n'est pas configuré. Contactez l'administrateur.",
  "sso-refuse": "L'inscription a été interrompue. Vous pouvez recommencer.",
  "sso-echec": "L'inscription n'a pas pu être finalisée. Recommencez."
};

const PROFILS: { id: Profil; titre: string; texte: string; icone: string }[] = [
  {
    id: "patient",
    titre: "Patient",
    texte: "Rechercher, réserver, retirer.",
    icone: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"
  },
  {
    id: "pharmacien",
    titre: "Pharmacien",
    texte: "Gérer une officine et ses réservations.",
    icone: "M3 21h18M5 21V7l7-4 7 4v14M10 13h4M12 11v4"
  },
  {
    id: "medecin",
    titre: "Médecin",
    texte: "Transmettre des ordonnances.",
    icone: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M12 18v-6M9 15h6"
  }
];

/** Étapes réelles de l'inscription : compte sur YowAuth, puis dossier pour les professionnels. */
const ETAPES: Record<Profil, string[]> = {
  patient: [
    "Sur YowAuth, indiquez votre nom, votre e-mail ou votre téléphone, et choisissez un mot de passe.",
    "Confirmez votre adresse avec le code reçu.",
    "Vous revenez sur ProxyMédoc, prêt à lancer votre première recherche."
  ],
  pharmacien: [
    "Créez votre compte sur YowAuth : nom, e-mail ou téléphone, mot de passe.",
    "Vous arrivez ensuite sur votre dossier professionnel : officine, numéro de licence, diplôme.",
    "Nous vérifions vos justificatifs avant d'activer votre espace officine."
  ],
  medecin: [
    "Créez votre compte sur YowAuth : nom, e-mail ou téléphone, mot de passe.",
    "Vous arrivez ensuite sur votre dossier professionnel : établissement, numéro d'ordre, diplôme.",
    "Nous vérifions vos justificatifs avant d'activer votre espace médecin."
  ]
};

function destination(profil: Profil, next?: string): string {
  if (profil === "pharmacien") return "/compte/dossier-professionnel?kind=PHARMACIEN";
  if (profil === "medecin") return "/compte/dossier-professionnel?kind=MEDECIN";
  return next ?? "/compte";
}

/** L'inscription se fait sur YowAuth (SSO) : ce composant prépare le profil puis y envoie l'utilisateur. */
export function RegisterForm({ next, erreur, profilInitial = "patient" }: RegisterFormProps) {
  const [profil, setProfil] = useState<Profil>(profilInitial);
  const [ouverture, setOuverture] = useState(false);
  const pro = profil !== "patient";
  const href = `/api/auth/sso/start?prompt=create&next=${encodeURIComponent(destination(profil, next))}`;
  const message = erreur ? (MESSAGES[erreur] ?? "Inscription impossible.") : null;
  const connexion = `/connexion?next=${encodeURIComponent(next ?? "/compte")}`;

  // Retour arrière depuis YowAuth : la page revient du cache, on réaffiche le bouton normal.
  useEffect(() => {
    function surRetour(event: PageTransitionEvent) {
      if (event.persisted) setOuverture(false);
    }
    window.addEventListener("pageshow", surRetour);
    return () => window.removeEventListener("pageshow", surRetour);
  }, []);

  function choisirAuClavier(event: KeyboardEvent<HTMLDivElement>) {
    const sens = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
    if (!sens) return;
    event.preventDefault();
    const i = PROFILS.findIndex(p => p.id === profil);
    const suivant = PROFILS[(i + sens + PROFILS.length) % PROFILS.length];
    setProfil(suivant.id);
    document.getElementById(`profil-${suivant.id}`)?.focus();
  }

  return (
    <div className="inscription">
      <div className="inscription__intro">
        <h1>Rejoignez le réseau.</h1>
        <p className="inscription__lead">
          Choisissez votre profil. Les comptes pharmacien et médecin sont activés après vérification
          de vos justificatifs.
        </p>
        <div className="profils" role="radiogroup" aria-label="Profil" onKeyDown={choisirAuClavier}>
          {PROFILS.map(p => {
            const actif = p.id === profil;
            return (
              <button
                key={p.id}
                id={`profil-${p.id}`}
                type="button"
                role="radio"
                aria-checked={actif}
                tabIndex={actif ? 0 : -1}
                className="profil"
                onClick={() => setProfil(p.id)}
              >
                <span className="profil__icone" aria-hidden="true">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                    <path d={p.icone} />
                  </svg>
                </span>
                <span className="profil__texte">
                  <span className="profil__titre">{p.titre}</span>
                  <span className="profil__aide">{p.texte}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="inscription__carte">
        <h2>{pro ? "Votre espace professionnel" : "Vos informations"}</h2>
        <ol className="inscription__etapes">
          {ETAPES[profil].map((etape, i) => (
            <li key={i}>
              <span className="inscription__numero" aria-hidden="true">
                {i + 1}
              </span>
              <span>{etape}</span>
            </li>
          ))}
        </ol>
        {pro ? (
          <p className="inscription__justificatifs">
            Préparez {profil === "pharmacien" ? "votre licence et votre diplôme" : "votre carte de l'Ordre et votre diplôme"},
            en PDF ou en image.
          </p>
        ) : null}
        {message ? (
          <p className="alert alert--error" role="alert">
            {message}
          </p>
        ) : null}
        {/* Un <a> et non un <Link> : la route redirige vers un autre site. */}
        <a
          className="button button--primary button--block auth-bouton"
          href={href}
          aria-busy={ouverture}
          onClick={() => setOuverture(true)}
        >
          {ouverture ? <span className="accueil-charge" aria-hidden="true" /> : null}
          {ouverture ? "Ouverture de YowAuth…" : pro ? "Créer mon compte et déposer mon dossier" : "Créer mon compte"}
        </a>
        <p className="inscription__note">
          Votre mot de passe se choisit sur YowAuth, le service d&apos;identité Yowyob. En créant un
          compte, vous acceptez que ProxyMédoc transmette à l&apos;officine choisie les informations
          nécessaires à votre réservation.
        </p>
        <p className="inscription__note">
          Déjà inscrit ? <Link href={connexion}>Se connecter</Link>
        </p>
      </div>
    </div>
  );
}
