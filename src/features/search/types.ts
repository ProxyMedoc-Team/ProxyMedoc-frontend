export type MedicineOffer = {
  pharmacyId: string;
  pharmacyName: string;
  city: string;
  district: string | null;
  addressLine: string | null;
  onDuty: boolean;
  medicineId: string;
  medicineName: string;
  dci: string;
  form: string;
  dosage: string;
  lab: string | null;
  prescriptionRequired: boolean;
  groupingKey: string;
  priceFcfa: number;
  availability: string;
  quantity: number;
  distanceKm?: number | null;
  latitude?: number | null;
  longitude?: number | null;
  /** État d'ouverture calculé par le backend (OUVERTE, FERMEE, DE_GARDE, INCONNU). */
  openState?: string | null;
};

export type MedicineSuggestion = {
  groupingKey: string;
  name: string;
  dci: string;
  form: string;
  dosage: string;
  prescriptionRequired: boolean;
};

export type PharmacySuggestion = {
  id: string;
  name: string;
  city: string;
  district: string | null;
};

export type MedicineGroup = {
  groupingKey: string;
  medicineName: string;
  dci: string;
  form: string;
  dosage: string;
  prescriptionRequired: boolean;
  offers: MedicineOffer[];
  minPrice: number;
  pharmacyCount: number;
};

export type PharmacySummary = {
  id: string;
  name: string;
  slug: string;
  city: string;
  district: string | null;
  addressLine: string | null;
  phone: string | null;
  onDuty: boolean;
  latitude: number | null;
  longitude: number | null;
  openState?: string | null;
};

export function formatFcfa(amount: number): string {
  return `${new Intl.NumberFormat("fr-FR").format(amount)} FCFA`;
}

export function availabilityLabel(availability: string): string {
  switch (availability) {
    case "IN_STOCK":
      return "En stock";
    case "LOW":
      return "Stock faible";
    case "OUT_OF_STOCK":
      return "Rupture";
    default:
      return availability;
  }
}

export function availabilityTone(availability: string): string {
  switch (availability) {
    case "LOW":
      return "badge--warning";
    case "OUT_OF_STOCK":
      return "badge--danger";
    default:
      return "badge--success";
  }
}

export function groupOffers(offers: MedicineOffer[]): MedicineGroup[] {
  const groups = new Map<string, MedicineOffer[]>();
  for (const offer of offers) {
    const current = groups.get(offer.groupingKey);
    if (current) current.push(offer);
    else groups.set(offer.groupingKey, [offer]);
  }
  return Array.from(groups.entries())
    .map(([groupingKey, groupOffersList]) => {
      const first = groupOffersList[0];
      return {
        groupingKey,
        medicineName: first.medicineName,
        dci: first.dci,
        form: first.form,
        dosage: first.dosage,
        prescriptionRequired: first.prescriptionRequired,
        offers: groupOffersList,
        minPrice: Math.min(...groupOffersList.map(offer => offer.priceFcfa)),
        pharmacyCount: new Set(groupOffersList.map(offer => offer.pharmacyId)).size
      };
    })
    .sort((left, right) => left.medicineName.localeCompare(right.medicineName, "fr"));
}

export function openStateLabel(state: string | null | undefined): string | null {
  switch (state) {
    case "OUVERTE":
      return "Ouverte";
    case "FERMEE":
      return "Fermée";
    case "DE_GARDE":
      return "De garde";
    default:
      return null;
  }
}
