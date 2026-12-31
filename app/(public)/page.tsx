import type { Metadata } from "next";
import Link from "next/link";
import { RechercheAccueil } from "@/features/search/RechercheAccueil";
import { getSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Accueil"
};

/* Contenus repris de l'écran « Main » de la maquette (proxymedoc-maquette-complete.html). */

const CODE_EXEMPLE = ["7", "2", "4", "8", "3", "1"];

// Quartiers du bandeau défilant (prototype « version motion »).
const QUARTIERS = ["Akwa", "Bonapriso", "Bonamoussadi", "Deido", "Bastos", "Mvog-Mbi", "Essos", "Mfoundi"];

const ETATS = [
  {
    statut: "Demande envoyée",
    ton: "info",
    titre: "Vous réservez",
    texte: "Choisissez le médicament et l'officine. Votre code de retrait est créé tout de suite."
  },
  {
    statut: "Prête au retrait",
    ton: "pret",
    titre: "L'officine prépare",
    texte: "Elle confirme la réservation et vous prévient dès que tout est prêt."
  },
  {
    statut: "Retirée",
    ton: "fini",
    titre: "Vous retirez",
    texte: "Présentez le code au comptoir. L'officine le valide et il ne sert plus."
  }
] as const;

const GARANTIES = [
  {
    titre: "Pas de diagnostic",
    texte: "ProxyMédoc ne pose aucun diagnostic et ne conserve pas de dossier médical."
  },
  {
    titre: "Pas de partage inutile",
    texte: "Seules les informations nécessaires à la réservation vont à l'officine choisie."
  },
  {
    titre: "Pas d'officine anonyme",
    texte: "Chaque officine est vérifiée avant de pouvoir recevoir des réservations."
  }
];

function Fleche() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export default async function HomePage() {
  const session = await getSession();
  const connecte = Boolean(session);

  const espaces = [
    {
      titre: "Patient",
      texte: "Trouvez, réservez et suivez vos retraits.",
      action: connecte ? "Ouvrir mon espace" : "Créer mon compte",
      href: connecte ? "/compte" : "/inscription"
    },
    {
      titre: "Pharmacien",
      texte: "Publiez la disponibilité de votre officine et traitez les réservations.",
      action: "Inscrire mon officine",
      href: connecte ? "/compte/dossier-professionnel?kind=PHARMACIEN" : "/inscription?profil=pharmacien"
    },
    {
      titre: "Médecin",
      texte: "Transmettez une ordonnance à une officine partenaire et suivez sa prise en charge.",
      action: "Créer mon espace",
      href: connecte ? "/compte/dossier-professionnel?kind=MEDECIN" : "/inscription?profil=medecin"
    }
  ];

  return (
    <div className="accueil">
      <section className="accueil-hero" aria-labelledby="accueil-titre">
        <div className="accueil-halo accueil-halo--ambre" aria-hidden="true" />
        <div className="accueil-halo accueil-halo--vert" aria-hidden="true" />
        <div className="accueil-hero__texte">
          <h1 id="accueil-titre" className="accueil-monte">
            La pharmacie, sans la file d&apos;attente.
          </h1>
          <p className="accueil-hero__lead accueil-monte accueil-monte--1">
            Vérifiez qu&apos;une officine proche a votre médicament, réservez-le, puis retirez-le au
            comptoir avec un code à 6 chiffres.
          </p>
          <div className="accueil-monte accueil-monte--2">
            <RechercheAccueil connecte={connecte} />
          </div>
          <Link className="accueil-lien accueil-monte accueil-monte--3" href="/officines">
            Ou trouver une officine de garde →
          </Link>
        </div>

        <div className="accueil-hero__ticket accueil-monte accueil-monte--2">
          <div className="ticket">
            <div className="ticket__haut">
              <div className="ticket__entete">
                <span className="ticket__titre">Ticket de retrait</span>
                <span className="ticket__exemple">Exemple</span>
              </div>
              <p className="ticket__officine">Pharmacie du Mfoundi</p>
              <p className="ticket__lieu">Yaoundé · 2 médicaments</p>
              <div className="ticket__code" role="img" aria-label={`Code de retrait : ${CODE_EXEMPLE.join(" ")}`}>
                {CODE_EXEMPLE.map((chiffre, i) => (
                  <span className="ticket__chiffre" aria-hidden="true" key={i}>
                    {chiffre}
                  </span>
                ))}
              </div>
            </div>
            <div className="ticket__bas">
              <dl className="ticket__infos">
                <dt>À retirer avant</dt>
                <dt>Statut</dt>
                <dd>21 déc., 09:12</dd>
                <dd>
                  <span className="accueil-pulse" aria-hidden="true" />
                  Prête au retrait
                </dd>
              </dl>
            </div>
            <span className="ticket__tampon" aria-hidden="true">
              PRÊTE
            </span>
          </div>
        </div>
      </section>

      <div className="accueil-defile" aria-label="Quartiers de Douala et Yaoundé">
        <ul className="accueil-defile__piste">
          {[...QUARTIERS, ...QUARTIERS].map((quartier, i) => (
            <li key={i} aria-hidden={i >= QUARTIERS.length ? true : undefined}>
              {quartier}
              <span className="accueil-defile__puce" aria-hidden="true">
                +
              </span>
            </li>
          ))}
        </ul>
      </div>

      <section className="accueil-section" id="etapes" aria-labelledby="etapes-titre">
        <div className="accueil-pile accueil-section__tete accueil-apparait">
          <h2 id="etapes-titre">Un ticket, trois états.</h2>
          <p>
            Le même code vous suit de la réservation au comptoir. Vous savez toujours où en est votre
            demande.
          </p>
        </div>
        <ol className="accueil-etats accueil-apparait">
          {ETATS.map((etat, i) => (
            <li className="accueil-etat" key={etat.statut}>
              <span className="accueil-etat__numero">{i + 1}</span>
              <span className={`accueil-etat__statut accueil-etat__statut--${etat.ton}`}>{etat.statut}</span>
              <span className={`accueil-etat__code accueil-etat__code--${etat.ton}`} aria-hidden="true">
                724831
              </span>
              <h3>{etat.titre}</h3>
              <p>{etat.texte}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="accueil-espaces" aria-labelledby="espaces-titre">
        <div className="accueil-pile accueil-espaces__grille accueil-apparait">
          <div className="accueil-espaces__intro">
            <h2 id="espaces-titre">Un espace selon votre rôle.</h2>
            <p>
              Les comptes de pharmacien et de médecin sont activés après vérification de leurs
              justificatifs.
            </p>
          </div>
          <ul className="accueil-espaces__liste">
            {espaces.map(espace => (
              <li key={espace.titre}>
                <Link className="accueil-espace" href={espace.href}>
                  <span className="accueil-espace__titre">{espace.titre}</span>
                  <span className="accueil-espace__fleche" aria-hidden="true">
                    <Fleche />
                  </span>
                  <span className="accueil-espace__texte">
                    {espace.texte} <span className="accueil-espace__action">{espace.action}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="accueil-section" aria-labelledby="garanties-titre">
        <div className="accueil-pile accueil-apparait">
          <h2 id="garanties-titre">Ce que nous ne faisons pas.</h2>
          <dl className="accueil-garanties">
            {GARANTIES.map(garantie => (
              <div className="accueil-garantie" key={garantie.titre}>
                <dt>{garantie.titre}</dt>
                <dd>{garantie.texte}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="accueil-appel accueil-apparait" aria-label="Lancer une recherche">
        <p>Votre médicament est peut-être à deux rues.</p>
        <a className="button accueil-appel__bouton" href="#recherche-accueil">
          Rechercher un médicament
        </a>
      </section>
    </div>
  );
}
