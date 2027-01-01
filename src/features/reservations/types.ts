export type ReservationItem = {
  medicineId: string;
  medicineName: string;
  quantity: number;
  /** Inconnu tant que le prix de l'offre n'a pas été lu. */
  unitPriceFcfa: number | null;
};

/**
 * Cycle de vie du backend : EN_ATTENTE → VALIDE (ou REFUSEE) → EN_PREPARATION → PRETE → RETIREE ;
 * le patient peut annuler (ANNULEE) ; une réservation non retirée à temps devient EXPIREE.
 */
export type Reservation = {
  id: string;
  patientActorId: string;
  patientName?: string | null;
  pharmacyId: string;
  pharmacyName: string;
  status: string;
  totalFcfa: number | null;
  createdAt: string | null;
  expiresAt: string | null;
  items: ReservationItem[];
  refusalReason?: string | null;
};

export function reservationStatusLabel(status: string): string {
  switch (status) {
    case "EN_ATTENTE":
      return "En attente de l'officine";
    case "VALIDE":
      return "Validée · à retirer";
    case "EN_PREPARATION":
      return "En préparation";
    case "PRETE":
      return "Prête au retrait";
    case "RETIREE":
      return "Retirée";
    case "REFUSEE":
      return "Refusée";
    case "ANNULEE":
      return "Annulée";
    case "EXPIREE":
      return "Expirée";
    default:
      return status;
  }
}

export function reservationStatusTone(status: string): string {
  switch (status) {
    case "VALIDE":
    case "PRETE":
      return "badge--success";
    case "RETIREE":
      return "badge--muted";
    case "REFUSEE":
    case "ANNULEE":
    case "EXPIREE":
      return "badge--danger";
    default:
      return "badge--warning";
  }
}

export function lineTotal(item: ReservationItem): number | null {
  return item.unitPriceFcfa === null ? null : item.unitPriceFcfa * item.quantity;
}

export function formatFcfa(amount: number | null): string {
  if (amount === null) return "Prix à l'officine";
  return `${new Intl.NumberFormat("fr-FR").format(amount)} FCFA`;
}

export function formatDateTime(value: string | null): string {
  if (!value) return "—";
  // Les dates du backend sont souvent des jours sans heure (AAAA-MM-JJ).
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return formatDate(value);
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Douala"
  }).format(date);
}

export function formatDate(value: string | null): string {
  if (!value) return "—";
  const [annee, mois, jour] = value.slice(0, 10).split("-").map(Number);
  if (!annee || !mois || !jour) return "—";
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(Date.UTC(annee, mois - 1, jour))
  );
}

export function activeReservations(reservations: Reservation[]): Reservation[] {
  return reservations.filter(reservation =>
    ["EN_ATTENTE", "VALIDE", "EN_PREPARATION", "PRETE"].includes(reservation.status)
  );
}

export function closedReservations(reservations: Reservation[]): Reservation[] {
  return reservations.filter(reservation =>
    ["RETIREE", "REFUSEE", "ANNULEE", "EXPIREE"].includes(reservation.status)
  );
}

export function shortReference(value: string | null): string {
  if (!value) return "—";
  return value.length > 8 ? `${value.slice(0, 8)}…` : value;
}
