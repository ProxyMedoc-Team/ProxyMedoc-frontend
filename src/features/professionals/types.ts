export type ProfessionalKind = "MEDECIN" | "PHARMACIEN";

export type ProfessionalStatus =
  | "EN_ATTENTE"
  | "VALIDE"
  | "REFUSE"
  | "SUSPENDU"
  | "EXPIRE";

export type ProfessionalDocument = {
  id: string;
  kind: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
};

export type ProfessionalDossier = {
  id: string;
  kind: string;
  status: ProfessionalStatus | string;
  displayName: string | null;
  phone: string | null;
  licenseNumber: string | null;
  specialty: string | null;
  validUntil: string | null;
  pharmacyId: string | null;
  decisionReason: string | null;
  expiresInDays: number | null;
  documents: ProfessionalDocument[];
};

export const PROFESSIONAL_STATUS_LABELS: Record<ProfessionalStatus, string> = {
  EN_ATTENTE: "En attente de validation",
  VALIDE: "Validé",
  REFUSE: "Refusé",
  SUSPENDU: "Suspendu",
  EXPIRE: "Expiré"
};

export function professionalStatusLabel(status: string): string {
  return PROFESSIONAL_STATUS_LABELS[status as ProfessionalStatus] ?? status;
}

export function professionalStatusTone(status: string): string {
  switch (status) {
    case "VALIDE":
      return "badge--success";
    case "EN_ATTENTE":
      return "badge--warning";
    case "REFUSE":
    case "SUSPENDU":
      return "badge--danger";
    case "EXPIRE":
      return "badge--muted";
    default:
      return "badge--info";
  }
}

export function professionalKindLabel(kind: string): string {
  if (kind === "MEDECIN") return "Médecin";
  if (kind === "PHARMACIEN") return "Pharmacien";
  return kind;
}

export function formatProfessionalDate(value: string | null): string {
  if (!value) return "Non renseignée";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Non renseignée";
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeZone: "Africa/Douala"
  }).format(date);
}

export function formatDocumentSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}
