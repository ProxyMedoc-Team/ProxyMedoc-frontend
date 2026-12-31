const STEPS = [
  {
    status: "EN_ATTENTE",
    label: "Demande envoyée",
    meta: "L'officine vérifie la disponibilité."
  },
  {
    status: "VALIDE",
    label: "Validée · à retirer",
    meta: "Les boîtes vous sont réservées jusqu'à la date limite."
  },
  {
    status: "RETIREE",
    label: "Retirée",
    meta: "Les médicaments ont été remis au comptoir."
  }
];

export function ReservationTimeline({ status }: { status: string }) {
  const steps = STEPS;
  const currentIndex = steps.findIndex(step => step.status === status);
  if (currentIndex < 0) return null;

  return (
    <ol className="timeline" aria-label="Progression de la réservation">
      {steps.map((step, index) => {
        const reached = index < currentIndex || status === "RETIREE";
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
