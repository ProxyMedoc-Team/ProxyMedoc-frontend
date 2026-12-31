/**
 * Correspondance entre les réponses du backend ProxyMédoc (routes françaises des blocs 1 et 2)
 * et les types utilisés par les écrans. Module pur : utilisable côté serveur comme côté client.
 */
import type { Reservation } from "@/features/reservations/types";
import type {
  MedicineOffer,
  MedicineSuggestion,
  PharmacySuggestion,
  PharmacySummary
} from "@/features/search/types";
import type { AppNotification, NotificationSpace } from "@/features/notifications/types";
import type { ActiveSpace, SpaceEntry, SpacesResponse } from "@/features/spaces/types";

type Brut = Record<string, unknown>;

function objet(value: unknown): Brut | null {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Brut) : null;
}

function texte(value: unknown): string | null {
  if (typeof value === "string") return value.trim() ? value : null;
  if (typeof value === "number") return String(value);
  return null;
}

function nombre(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function id(value: unknown): string {
  return texte(value) ?? "";
}

/** Les listes paginées du backend sont { contenu[], page, taille, total, pages } ; d'autres sont des tableaux. */
export function contenu(value: unknown): Brut[] {
  const liste = Array.isArray(value) ? value : objet(value)?.contenu;
  return Array.isArray(liste) ? liste.map(objet).filter((item): item is Brut => item !== null) : [];
}

// ------------------------------------------------------------------ Réservations

export function versReservation(value: unknown): Reservation | null {
  const r = objet(value);
  if (!r || r.id === undefined || r.id === null) return null;
  const quantite = nombre(r.quantite) ?? 1;
  return {
    id: id(r.id),
    patientActorId: id(r.patientId),
    patientName: texte(r.patientNom),
    pharmacyId: id(r.pharmacieId),
    pharmacyName: texte(r.pharmacieNom) ?? "Officine",
    status: texte(r.statut) ?? "EN_ATTENTE",
    // Le backend ne renvoie pas le prix dans la réservation : il est complété quand on le connaît.
    totalFcfa: null,
    createdAt: texte(r.dateReservation),
    expiresAt: texte(r.dateExpiration),
    items: [
      {
        medicineId: id(r.medicamentId),
        medicineName: texte(r.medicamentNom) ?? "Médicament",
        quantity: quantite,
        unitPriceFcfa: null
      }
    ],
    refusalReason: texte(r.motifRefus)
  };
}

export function versReservations(value: unknown): Reservation[] {
  return contenu(value)
    .map(versReservation)
    .filter((item): item is Reservation => item !== null)
    .sort((a, b) => Number(b.id) - Number(a.id));
}

/** Complète prix unitaire et total quand le prix de l'offre est connu. */
export function avecPrix(reservation: Reservation, prixUnitaire: number | null): Reservation {
  if (prixUnitaire === null) return reservation;
  const items = reservation.items.map(item => ({ ...item, unitPriceFcfa: prixUnitaire }));
  return {
    ...reservation,
    items,
    totalFcfa: items.reduce((total, item) => total + prixUnitaire * item.quantity, 0)
  };
}

// ------------------------------------------------------------------ Recherche et offres

/** Même dénomination, même dosage, même forme : un seul groupe de résultats. */
export function cleRegroupement(denomination: unknown, dosage: unknown, forme: unknown): string {
  return [denomination, dosage, forme]
    .map(part =>
      (texte(part) ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
    )
    .join("~");
}

export function disponibilite(indicateur: unknown): string {
  switch (indicateur) {
    case "STOCK_FAIBLE":
      return "LOW";
    case "RUPTURE":
    case "NON_DELIVRABLE":
      return "OUT_OF_STOCK";
    default:
      return "IN_STOCK";
  }
}

/** Un résultat de GET /api/recherche. */
export function versOffre(value: Brut): MedicineOffer {
  const denomination = texte(value.denomination) ?? "Médicament";
  return {
    pharmacyId: id(value.pharmacieId),
    pharmacyName: texte(value.pharmacieNom) ?? "Officine",
    city: texte(value.ville) ?? "",
    district: texte(value.quartier),
    addressLine: texte(value.adresseComplete) ?? texte(value.adresse),
    onDuty: value.garde === true,
    medicineId: id(value.medicamentId ?? value.id),
    medicineName: denomination,
    dci: texte(value.categorie) ?? "",
    form: texte(value.formeGalenique) ?? "",
    dosage: texte(value.dosage) ?? "",
    lab: null,
    prescriptionRequired: value.exigeOrdonnance === true,
    groupingKey: cleRegroupement(denomination, value.dosage, value.formeGalenique),
    priceFcfa: nombre(value.prix) ?? 0,
    availability: disponibilite(value.indicateur),
    // Le public ne voit jamais la quantité exacte : on borne seulement le sélecteur.
    quantity: value.reservable === false ? 0 : 10,
    distanceKm: nombre(value.distanceKm),
    latitude: nombre(value.latitude),
    longitude: nombre(value.longitude),
    openState: texte(value.etat)
  };
}

export function versOffres(value: unknown): MedicineOffer[] {
  return contenu(value).map(versOffre);
}

/** Une offre de GET /api/pharmacies/{id}/offres, rattachée à son officine. */
export function versOffrePharmacie(value: Brut, pharmacie: PharmacySummary | null): MedicineOffer {
  const offre = versOffre(value);
  return {
    ...offre,
    pharmacyId: offre.pharmacyId || pharmacie?.id || "",
    pharmacyName: pharmacie?.name ?? offre.pharmacyName,
    city: pharmacie?.city ?? offre.city,
    district: pharmacie?.district ?? offre.district,
    addressLine: pharmacie?.addressLine ?? offre.addressLine,
    onDuty: pharmacie?.onDuty ?? offre.onDuty,
    quantity: value.reservable === true ? 10 : 0
  };
}

export function versSuggestions(value: unknown): MedicineSuggestion[] {
  const vues = new Set<string>();
  const suggestions: MedicineSuggestion[] = [];
  for (const item of contenu(value)) {
    const name = texte(item.denomination);
    if (!name) continue;
    const groupingKey = cleRegroupement(name, item.dosage, item.formeGalenique);
    if (vues.has(groupingKey)) continue;
    vues.add(groupingKey);
    suggestions.push({
      groupingKey,
      name,
      dci: texte(item.categorie) ?? "",
      form: texte(item.formeGalenique) ?? "",
      dosage: texte(item.dosage) ?? "",
      prescriptionRequired: item.exigeOrdonnance === true
    });
  }
  return suggestions;
}

// ------------------------------------------------------------------ Officines

function slug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function versOfficine(value: unknown): PharmacySummary | null {
  const p = objet(value);
  if (!p || p.id === undefined || p.id === null) return null;
  const name = texte(p.nom) ?? "Officine";
  return {
    id: id(p.id),
    name,
    slug: slug(name),
    city: texte(p.ville) ?? "",
    district: texte(p.quartier),
    addressLine: texte(p.adresseComplete) ?? texte(p.adresse),
    phone: texte(p.telephone) ?? texte(p.contact),
    onDuty: p.garde === true || p.estDeGarde === true,
    latitude: nombre(p.latitude),
    longitude: nombre(p.longitude),
    openState: texte(p.etat)
  };
}

export function versOfficines(value: unknown): PharmacySummary[] {
  return contenu(value)
    .map(versOfficine)
    .filter((item): item is PharmacySummary => item !== null)
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));
}

export function versSuggestionsOfficines(value: unknown, requete: string, limite = 8): PharmacySuggestion[] {
  const cible = slug(requete);
  return versOfficines(value)
    .filter(p => slug(`${p.name} ${p.district ?? ""} ${p.city}`).includes(cible))
    .slice(0, limite)
    .map(p => ({ id: p.id, name: p.name, city: p.city, district: p.district }));
}

// ------------------------------------------------------------------ Notifications

export function versNotifications(value: unknown, space: NotificationSpace): AppNotification[] {
  return contenu(value).map(n => {
    const message = texte(n.message) ?? "";
    return {
      id: id(n.id),
      space,
      type: texte(n.type) ?? "INFO",
      title: message || "Notification",
      body: null,
      targetPath: null,
      read: n.estLue === true,
      createdAt: texte(n.dateEnvoi) ?? new Date().toISOString()
    };
  });
}

// ------------------------------------------------------------------ Contextes (espaces)

export type ContexteBack = {
  role: string;
  pharmacieId: number | null;
  pharmacieNom: string | null;
  statutPharmacie: string | null;
  actif: boolean;
};

export function versContextes(value: unknown): ContexteBack[] {
  return contenu(value).map(c => ({
    role: (texte(c.role) ?? "patient").toLowerCase(),
    pharmacieId: nombre(c.pharmacieId),
    pharmacieNom: texte(c.pharmacieNom),
    statutPharmacie: texte(c.statutPharmacie),
    actif: c.actif === true
  }));
}

export function espaceDuContexte(contexte: ContexteBack): ActiveSpace {
  if (contexte.pharmacieId !== null || contexte.role === "pharmacie") return "OFFICINE";
  if (contexte.role === "medecin") return "MEDECIN";
  if (contexte.role === "admin") return "PLATEFORME";
  return "MOI";
}

const ATTERRISSAGE: Record<ActiveSpace, string> = {
  MOI: "/compte",
  OFFICINE: "/officine",
  MEDECIN: "/medecin",
  PLATEFORME: "/plateforme"
};

export function atterrissage(space: ActiveSpace): string {
  return ATTERRISSAGE[space];
}

/** Un espace par contexte ; pour l'officine, la première officine (ou celle du contexte actif). */
export function versEspaces(value: unknown, espaceSession: ActiveSpace): SpacesResponse {
  const contextes = versContextes(value);
  const entries = new Map<ActiveSpace, SpaceEntry>();
  let actif: ActiveSpace | null = null;
  for (const contexte of contextes) {
    const space = espaceDuContexte(contexte);
    if (contexte.actif) actif = space;
    if (entries.has(space) && !contexte.actif) continue;
    entries.set(space, {
      space,
      role: contexte.role,
      label: space === "OFFICINE" && contexte.pharmacieNom ? contexte.pharmacieNom : space,
      landingPath: atterrissage(space)
    });
  }
  if (!entries.has("MOI")) {
    entries.set("MOI", { space: "MOI", role: "patient", label: "MOI", landingPath: "/compte" });
  }
  const activeSpace = actif ?? espaceSession;
  return {
    activeSpace,
    defaultSpace: "MOI",
    landingPath: atterrissage(activeSpace),
    spaces: Array.from(entries.values())
  };
}

/** Corps de POST /api/auth/contexte pour entrer dans un espace. */
export function corpsContexte(value: unknown, space: ActiveSpace): { pharmacieId: number | null } | null {
  if (space === "MOI") return { pharmacieId: null };
  const contextes = versContextes(value);
  const candidat =
    contextes.find(c => espaceDuContexte(c) === space && c.actif) ??
    contextes.find(c => espaceDuContexte(c) === space);
  return candidat ? { pharmacieId: candidat.pharmacieId } : null;
}

// ------------------------------------------------------------------ Habilitations

export type Habilitation = {
  id: string;
  type: string;
  numero: string | null;
  statut: string;
  valide: boolean;
  motif: string | null;
  dateExpiration: string | null;
  dateDemande: string | null;
  dateDecision: string | null;
  nombrePieces: number;
  pieces: string[];
  titulaire: { nom: string | null; email: string | null; telephone: string | null; role: string | null } | null;
};

export function versHabilitations(value: unknown): Habilitation[] {
  return contenu(value).map(h => {
    const t = objet(h.titulaire);
    return {
      id: id(h.id),
      type: texte(h.type) ?? "",
      numero: texte(h.numero),
      statut: texte(h.statut) ?? "DEMANDEE",
      valide: h.valide === true,
      motif: texte(h.motif),
      dateExpiration: texte(h.dateExpiration),
      dateDemande: texte(h.dateDemande),
      dateDecision: texte(h.dateDecision),
      nombrePieces: nombre(h.nombrePieces) ?? 0,
      pieces: Array.isArray(h.pieces) ? h.pieces.filter((p): p is string => typeof p === "string") : [],
      titulaire: t
        ? { nom: texte(t.nom), email: texte(t.email), telephone: texte(t.telephone), role: texte(t.role) }
        : null
    };
  });
}

// ------------------------------------------------------------------ Divers

/** Message d'erreur métier du backend ({ message } ou { error }). */
export function messageErreur(value: unknown, defaut: string): string {
  const o = objet(value);
  return texte(o?.message) ?? texte(o?.error) ?? texte(o?.detail) ?? defaut;
}

const STATUTS_DOSSIER: Record<string, string> = {
  DEMANDEE: "EN_ATTENTE",
  VALIDEE: "VALIDE",
  REJETEE: "REFUSE",
  SUSPENDUE: "SUSPENDU",
  EXPIREE: "EXPIRE"
};

/** La demande d'habilitation la plus récente, au format « dossier professionnel » des écrans. */
export function versDossier(value: unknown): import("@/features/professionals/types").ProfessionalDossier | null {
  const h = versHabilitations(value)[0];
  if (!h) return null;
  const expire = h.dateExpiration ? Date.parse(`${h.dateExpiration.slice(0, 10)}T00:00:00Z`) : NaN;
  return {
    id: h.id,
    kind: h.type === "MEDECIN" ? "MEDECIN" : "PHARMACIEN",
    status: STATUTS_DOSSIER[h.statut] ?? h.statut,
    displayName: null,
    phone: null,
    licenseNumber: h.numero,
    specialty: null,
    validUntil: h.dateExpiration,
    pharmacyId: null,
    decisionReason: h.motif,
    expiresInDays: Number.isNaN(expire) ? null : Math.ceil((expire - Date.now()) / 86_400_000),
    documents: Array.from({ length: h.nombrePieces }, (_, index) => ({
      id: `${h.id}-${index + 1}`,
      kind: "PIECE",
      fileName: `Pièce ${index + 1}`,
      contentType: "",
      sizeBytes: 0,
      uploadedAt: h.dateDemande ?? ""
    }))
  };
}

/** Demande d'ouverture d'officine (GET /api/pharmacies/mes-demandes). */
export type DemandeOfficine = {
  id: string;
  nom: string;
  statut: string;
  motif: string | null;
  ville: string | null;
  quartier: string | null;
  dateCreation: string | null;
  documentsFournis: boolean;
};

export function versDemandesOfficine(value: unknown): DemandeOfficine[] {
  return contenu(value).map(p => ({
    id: id(p.id),
    nom: texte(p.nom) ?? "Officine",
    statut: texte(p.statut) ?? "EN_ATTENTE",
    motif: texte(p.motifStatut),
    ville: texte(p.ville),
    quartier: texte(p.quartier),
    dateCreation: texte(p.dateCreation),
    documentsFournis: p.documentsFournis === true
  }));
}
