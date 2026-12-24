export type ReservationItem = {
  medicineId: string;
  medicineName: string;
  quantity: number;
  unitPriceFcfa: number;
};

export type Reservation = {
  id: string;
  patientActorId: string;
  pharmacyId: string;
  pharmacyName: string;
  status: string;
  totalFcfa: number;
  createdAt: string | null;
  expiresAt: string | null;
  items: ReservationItem[];
  refusalReason?: string | null;
  proposedReadyAt?: string | null;
};

export type PatientReservationDetail = {
  reservation: Reservation;
  withdrawalCode: string | null;
};

export function reservationStatusLabel(status: string): string {
  switch (status) {
    case "EN_ATTENTE":
      return "En attente de l'officine";
    case "DELAI_PROPOSE":
      return "Votre réponse est attendue";
    case "CONFIRMEE":
      return "Acceptée";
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
    case "PRETE":
      return "badge--success";
    case "CONFIRMEE":
    case "EN_PREPARATION":
      return "badge--info";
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

export function lineTotal(item: ReservationItem): number {
  return item.unitPriceFcfa * item.quantity;
}

export function formatFcfa(amount: number): string {
  return `${new Intl.NumberFormat("fr-FR").format(amount)} FCFA`;
}

export function formatDateTime(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Douala"
  }).format(date);
}

export function activeReservations(reservations: Reservation[]): Reservation[] {
  return reservations.filter(reservation =>
    ["EN_ATTENTE", "DELAI_PROPOSE", "CONFIRMEE", "EN_PREPARATION", "PRETE"].includes(
      reservation.status
    )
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
