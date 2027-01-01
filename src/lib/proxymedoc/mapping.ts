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

// ------------------------------------------------------------------ Messages réservation

export type MessageReservation = {
  id: string;
  cote: string | null;
  auteurId: string | null;
  texte: string;
  creeLe: string | null;
};

export type ConversationReservation = {
  messages: MessageReservation[];
  ouverte: boolean;
};

export function versMessageReservation(value: unknown): MessageReservation | null {
  const m = objet(value);
  if (!m) return null;
  return {
    id: id(m.id),
    cote: texte(m.cote),
    auteurId: texte(m.auteurId),
    texte: texte(m.texte) ?? "",
    creeLe: texte(m.creeLe)
  };
}

export function versConversation(value: unknown): ConversationReservation {
  const o = objet(value);
  const raw = Array.isArray(value) ? value : o?.messages;
  const messages = Array.isArray(raw)
    ? raw.map(versMessageReservation).filter((x): x is MessageReservation => x !== null)
    : [];
  return { messages, ouverte: o?.ouverte === true };
}

// ------------------------------------------------------------------ Signalements officine

export type SignalementOfficine = {
  id: string;
  type: string | null;
  offreId: string | null;
  message: string | null;
  statut: string;
  creeLe: string | null;
  reponse: string | null;
  traiteLe: string | null;
};

export function versSignalementOfficine(value: unknown): SignalementOfficine | null {
  const s = objet(value);
  if (!s) return null;
  return {
    id: id(s.id),
    type: texte(s.type),
    offreId: s.offreId == null ? null : id(s.offreId),
    message: texte(s.message),
    statut: texte(s.statut) ?? "OUVERT",
    creeLe: texte(s.creeLe),
    reponse: texte(s.reponse),
    traiteLe: texte(s.traiteLe)
  };
}

export function versSignalementsOfficine(value: unknown): SignalementOfficine[] {
  return contenu(value).map(versSignalementOfficine).filter((x): x is SignalementOfficine => x !== null);
}

// ------------------------------------------------------------------ Ma pharmacie

export type MaPharmacie = {
  id: string;
  nom: string;
  adresse: string | null;
  rue: string | null;
  quartier: string | null;
  ville: string | null;
  pointRepere: string | null;
  telephone: string | null;
  contact: string | null;
  numeroLicence: string | null;
  horairesTexte: string | null;
  latitude: number | null;
  longitude: number | null;
  estDeGarde: boolean;
  statut: string | null;
  photo1Url: string | null;
  photo2Url: string | null;
  photo3Url: string | null;
};

export function versMaPharmacie(value: unknown): MaPharmacie | null {
  const o = objet(value);
  if (!o) return null;
  return {
    id: id(o.id),
    nom: texte(o.nom) ?? "Mon officine",
    adresse: texte(o.adresse),
    rue: texte(o.rue),
    quartier: texte(o.quartier),
    ville: texte(o.ville),
    pointRepere: texte(o.pointRepere),
    telephone: texte(o.telephone),
    contact: texte(o.contact),
    numeroLicence: texte(o.licence) ?? texte(o.numeroLicence),
    horairesTexte: texte(o.horaires),
    latitude: nombre(o.latitude),
    longitude: nombre(o.longitude),
    estDeGarde: o.garde === true || o.estDeGarde === true,
    statut: texte(o.statut),
    photo1Url: texte(o.photo1Url),
    photo2Url: texte(o.photo2Url),
    photo3Url: texte(o.photo3Url)
  };
}

// ------------------------------------------------------------------ Horaires / gardes

export type PlageHoraire = { jour: number; ouverture: string; fermeture: string };
export type ExceptionHoraire = { id: string; date: string | null; fermee: boolean; ouverture: string | null; fermeture: string | null; libelle: string | null };
export type GardeOfficine = { id: string; debut: string | null; fin: string | null; statut: string | null; motifRejet: string | null; dateDemande: string | null; dateDecision: string | null };
export type HorairesOfficine = { etat: string | null; semaine: PlageHoraire[]; exceptions: ExceptionHoraire[]; gardes: GardeOfficine[] };

function versPlage(value: unknown): PlageHoraire | null {
  const o = objet(value); if (!o) return null;
  const jour = nombre(o.jour);
  const ouverture = texte(o.ouverture);
  const fermeture = texte(o.fermeture);
  if (jour === null || !ouverture || !fermeture) return null;
  return { jour, ouverture: ouverture.slice(0,5), fermeture: fermeture.slice(0,5) };
}
function versException(value: unknown): ExceptionHoraire | null {
  const o = objet(value); if (!o) return null;
  return {
    id: id(o.id),
    date: texte(o.date),
    fermee: o.fermee === true,
    ouverture: texte(o.ouverture)?.slice(0,5) ?? null,
    fermeture: texte(o.fermeture)?.slice(0,5) ?? null,
    libelle: texte(o.libelle)
  };
}
export function versGarde(value: unknown): GardeOfficine | null {
  const o = objet(value); if (!o) return null;
  return {
    id: id(o.id),
    debut: texte(o.debut),
    fin: texte(o.fin),
    statut: texte(o.statut),
    motifRejet: texte(o.motifRejet),
    dateDemande: texte(o.dateDemande),
    dateDecision: texte(o.dateDecision)
  };
}
export function versHoraires(value: unknown): HorairesOfficine {
  const o = objet(value);
  const semaine = Array.isArray(o?.semaine) ? o!.semaine.map(versPlage).filter((x): x is PlageHoraire => x !== null) : [];
  const exceptions = Array.isArray(o?.exceptions) ? o!.exceptions.map(versException).filter((x): x is ExceptionHoraire => x !== null) : [];
  const gardes = Array.isArray(o?.gardes) ? o!.gardes.map(versGarde).filter((x): x is GardeOfficine => x !== null) : [];
  return { etat: texte(o?.etat), semaine, exceptions, gardes };
}
export function versGardes(value: unknown): GardeOfficine[] {
  return contenu(value).map(versGarde).filter((x): x is GardeOfficine => x !== null);
}

export const JOURS_SEMAINE: Record<number, string> = { 1: "Lundi", 2: "Mardi", 3: "Mercredi", 4: "Jeudi", 5: "Vendredi", 6: "Samedi", 7: "Dimanche" };

// ------------------------------------------------------------------ Personnel officine

export type MembrePersonnel = {
  id: string;
  utilisateurId: string | null;
  nom: string | null;
  email: string | null;
  telephone: string | null;
  role: string;
  statut: string;
  fondateur: boolean;
  dateInvitation: string | null;
  dateReponse: string | null;
};

export function versMembrePersonnel(value: unknown): MembrePersonnel | null {
  const o = objet(value);
  if (!o) return null;
  return {
    id: id(o.id),
    utilisateurId: o.utilisateurId == null ? null : id(o.utilisateurId),
    nom: texte(o.nom),
    email: texte(o.email),
    telephone: texte(o.telephone),
    role: texte(o.role) ?? "PREPARATEUR",
    statut: texte(o.statut) ?? "EN_ATTENTE",
    fondateur: o.fondateur === true,
    dateInvitation: texte(o.dateInvitation),
    dateReponse: texte(o.dateReponse)
  };
}

export function versPersonnel(value: unknown): MembrePersonnel[] {
  return contenu(value).map(versMembrePersonnel).filter((x): x is MembrePersonnel => x !== null);
}
