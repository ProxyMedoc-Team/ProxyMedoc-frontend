import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Accueil"
};

const STEPS = [
  {
    title: "Recherchez",
    body: "Indiquez le médicament ou la molécule. Les officines partenaires affichent leur disponibilité."
  },
  {
    title: "Réservez",
    body: "Choisissez une officine, réservez vos produits et recevez un code de retrait personnel."
  },
  {
    title: "Retirez",
    body: "Présentez votre code à l'officine. Sans file d'attente, sans appel téléphonique."
  }
];

const SPACES = [
  {
    title: "Patients",
    body: "Trouvez, réservez et suivez vos retraits. Vos données de santé restent privées."
  },
  {
    title: "Médecins",
    body: "Transmettez une ordonnance à une officine partenaire et suivez sa prise en charge."
  },
  {
    title: "Officines",
    body: "Publiez vos disponibilités, traitez les réservations et confirmez les retraits."
  }
];

export default async function HomePage() {
  const session = await getSession();
  return (
    <>
      <section className="hero">
        <div className="hero__copy">
          <span className="eyebrow">Réseau d&apos;officines vérifiées · Douala &amp; Yaoundé</span>
          <h1>La pharmacie, sans la file d&apos;attente.</h1>
          <p className="lead">
            Vérifiez la disponibilité d&apos;un médicament, réservez-le dans l&apos;officine la
            plus proche et retirez-le avec un code personnel.
          </p>
          <div className="hero__actions">
            <Link
              className="button button--primary"
              href={session ? "/rechercher" : "/connexion?next=%2Frechercher"}
            >
              Rechercher un médicament
            </Link>
            <Link
              className="button button--ghost"
              href={session ? "/officines" : "/connexion?next=%2Fofficines"}
            >
              Rechercher une pharmacie
            </Link>
          </div>
          <p className="small muted">
            {session
              ? "Gratuit pour les patients. Aucune donnée clinique n'est demandée."
              : "Connexion ou inscription requise pour lancer une recherche."}
          </p>
        </div>
        <aside className="retrieval-ticket" aria-label="Exemple de code de retrait">
          <div className="retrieval-ticket__head">
            <span className="eyebrow">Votre retrait</span>
            <span className="badge badge--success">Prête</span>
          </div>
          <div className="retrieval-ticket__pharmacy">
            <strong>Pharmacie du Mfoundi</strong>
            <span className="small muted">Yaoundé · Centre-ville</span>
          </div>
          <hr className="retrieval-ticket__divider" />
          <div className="retrieval-ticket__code-block">
            <span className="retrieval-ticket__label">Code de retrait</span>
            <span className="retrieval-ticket__code">7 2 4 8</span>
          </div>
          <div className="retrieval-ticket__row">
            <span className="small muted">Valable 24 heures</span>
            <span className="badge badge--muted">2 articles</span>
          </div>
          <ul className="checklist retrieval-ticket__list">
            <li>Présentez ce code à l&apos;officine</li>
            <li>La réservation est confirmée par vos soins</li>
            <li>Vous êtes notifié dès qu&apos;elle est prête</li>
          </ul>
          <p className="small muted">
            Votre code reste confidentiel et n&apos;est jamais partagé avec un tiers.
          </p>
        </aside>
      </section>

      <section className="section" id="fonctionnement">
        <div className="section__head">
          <span className="eyebrow">Comment ça marche</span>
          <h2>Trois étapes, aucune file d&apos;attente.</h2>
        </div>
        <ol className="step-list">
          {STEPS.map((step, index) => (
            <li className="step" key={step.title}>
              <span className="step__index" aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <h3>{step.title}</h3>
                <p className="small muted">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="section" id="espaces">
        <div className="section__head">
          <span className="eyebrow">Un espace pour chacun</span>
          <h2>Patients, médecins et officines, au même endroit.</h2>
        </div>
        <div className="grid grid--three">
          {SPACES.map(space => (
            <article className="card card--flat" key={space.title}>
              <h3>{space.title}</h3>
              <p className="small muted">{space.body}</p>
            </article>
          ))}
        </div>
        <p className="small muted">
          Vous êtes pharmacien ou médecin ?{" "}
          <Link href="/inscription">Créez votre espace professionnel</Link> et attendez la
          vérification de vos justificatifs.
        </p>
      </section>

      <section className="section" id="confiance">
        <div className="card">
          <span className="eyebrow">Confiance</span>
          <h2>Vos données restent les vôtres.</h2>
          <div className="grid grid--two" style={{ marginTop: "16px" }}>
            <p className="small muted">
              Proxymedoc ne pose aucun diagnostic et ne stocke pas de dossier médical. Seuls les
              échanges nécessaires à la réservation sont partagés avec l&apos;officine choisie.
            </p>
            <p className="small muted">
              Chaque officine est vérifiée avant de rejoindre le réseau. Les réservations et les
              retraits sont tracés pour vous protéger.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
