const STEPS = [
  {
    status: "EN_ATTENTE",
    label: "Demande envoyée",
    meta: "L'officine vérifie la disponibilité."
  },
  {
    status: "DELAI_PROPOSE",
    label: "Délai proposé",
    meta: "Répondez au délai proposé par l'officine."
  },
  {
    status: "CONFIRMEE",
    label: "Acceptée",
    meta: "Votre réservation est acceptée."
  },
  {
    status: "EN_PREPARATION",
    label: "En préparation",
    meta: "L'officine prépare votre commande."
  },
  {
    status: "PRETE",
    label: "Prête au retrait",
    meta: "Présentez votre code à l'officine."
  },
  {
    status: "RETIREE",
    label: "Retirée",
    meta: "La réservation est terminée."
  }
];

export function ReservationTimeline({ status }: { status: string }) {
  const currentIndex = STEPS.findIndex(step => step.status === status);
  if (currentIndex < 0) return null;

  return (
    <ol className="timeline" aria-label="Progression de la réservation">
      {STEPS.map((step, index) => {
        const reached = index <= currentIndex;
        const current = index === currentIndex;
        return (
          <li
            key={step.status}
            className={[
              "timeline__item",
              reached ? "timeline__item--reached" : "",
              current ? "timeline__item--current" : ""
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <span className="timeline__dot" aria-hidden="true">
              {reached ? "✓" : index + 1}
            </span>
            <div>
              <span className="timeline__label">
                {current ? <span className="visually-hidden">Étape actuelle : </span> : null}
                {step.label}
              </span>
              <span className="timeline__meta">{step.meta}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
