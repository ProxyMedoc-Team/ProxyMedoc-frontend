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

// ------------------------------------------------------------------ Conformité / mes données

export type DemandeEffacement = {
  id: string;
  statut: string;
  motifDemande: string | null;
  creeLe: string | null;
  decideLe: string | null;
  motifDecision: string | null;
};

export function versEffacement(value: unknown): DemandeEffacement | null {
  const o = objet(value);
  if (!o || o.id === undefined || o.id === null) return null;
  return {
    id: id(o.id),
    statut: texte(o.statut) ?? "EN_ATTENTE",
    motifDemande: texte(o.motifDemande),
    creeLe: texte(o.creeLe),
    decideLe: texte(o.decideLe),
    motifDecision: texte(o.motifDecision)
  };
}

export function versEffacements(value: unknown): DemandeEffacement[] {
  return contenu(value)
    .map(versEffacement)
    .filter((item): item is DemandeEffacement => item !== null);
}

const LIBELLES_STATUT_EFFACEMENT: Record<string, string> = {
  EN_ATTENTE: "En attente de décision",
  ACCEPTEE: "Acceptée",
  REFUSEE: "Refusée"
};

export function statutEffacementLabel(statut: string | null): string {
  return statut ? LIBELLES_STATUT_EFFACEMENT[statut] ?? statut : "—";
}

export function demandeEffacementEnAttente(demandes: DemandeEffacement[]): boolean {
  return demandes.some(item => item.statut === "EN_ATTENTE");
}

// ------------------------------------------------------------------ Alertes « de nouveau disponible »

export type AlerteDisponibilite = {
  id: string;
  libelle: string;
  lat: number | null;
  lon: number | null;
  rayonKm: number | null;
  statut: string;
  creeLe: string | null;
  expireLe: string | null;
  declencheeLe: string | null;
  pharmacieId: string | null;
};

export function versAlerte(value: unknown): AlerteDisponibilite | null {
  const o = objet(value);
  if (!o || o.id === undefined || o.id === null) return null;
  return {
    id: id(o.id),
    libelle: texte(o.libelle) ?? "Produit suivi",
    lat: nombre(o.lat),
    lon: nombre(o.lon),
    rayonKm: nombre(o.rayonKm),
    statut: texte(o.statut) ?? "ACTIVE",
    creeLe: texte(o.creeLe),
    expireLe: texte(o.expireLe),
    declencheeLe: texte(o.declencheeLe),
    pharmacieId: o.pharmacieId == null ? null : id(o.pharmacieId)
  };
}

export function versAlertes(value: unknown): AlerteDisponibilite[] {
  return contenu(value)
    .map(versAlerte)
    .filter((item): item is AlerteDisponibilite => item !== null);
}

const LIBELLES_STATUT_ALERTE: Record<string, string> = {
  ACTIVE: "En attente",
  DECLENCHEE: "Déclenchée",
  EXPIREE: "Expirée"
};

export function statutAlerteLabel(statut: string | null): string {
  return statut ? LIBELLES_STATUT_ALERTE[statut] ?? statut : "—";
}

export function formatterZoneAlerte(lat: number | null, lon: number | null, rayonKm: number | null): string {
  return lat !== null && lon !== null && rayonKm !== null ? `Rayon de ${rayonKm} km` : "Zone non précisée";
}

// ------------------------------------------------------------------ Ordonnances numériques (prescriptions)

export type LignePrescription = {
  id: string;
  ordre: number | null;
  referentielId: string | null;
  denomination: string;
  forme: string | null;
  dosage: string | null;
  posologie: string | null;
  duree: string | null;
  quantitePrescrite: number | null;
  unite: string | null;
  quantiteEngagee: number | null;
  quantiteDelivree: number | null;
  reliquat: number | null;
};

export type PartagePrescription = {
  pharmacieId: string;
  pharmacieNom: string | null;
  depuis: string | null;
};

export type Prescription = {
  id: string;
  code: string | null;
  statut: string;
  version: number | null;
  origine: string | null;
  medecinNom: string | null;
  patientNom: string | null;
  dateCreation: string | null;
  dateEmission: string | null;
  dateExpiration: string | null;
  motifAnnulation: string | null;
  empreinte: string | null;
  mention: string | null;
  signature: string | null;
  remplaceId: string | null;
  remplaceeParId: string | null;
  ordonnancePapierId: string | null;
  lignes: LignePrescription[];
  partage: PartagePrescription | null;
};

function versLignePrescription(value: Brut): LignePrescription | null {
  if (value.id === undefined || value.id === null) return null;
  return {
    id: id(value.id),
    ordre: nombre(value.ordre),
    referentielId: value.referentielId == null ? null : id(value.referentielId),
    denomination: texte(value.denomination) ?? "Médicament",
    forme: texte(value.forme),
    dosage: texte(value.dosage),
    posologie: texte(value.posologie),
    duree: texte(value.duree),
    quantitePrescrite: nombre(value.quantitePrescrite),
    unite: texte(value.unite),
    quantiteEngagee: nombre(value.quantiteEngagee),
    quantiteDelivree: nombre(value.quantiteDelivree),
    reliquat: nombre(value.reliquat)
  };
}

function versPartagePrescription(value: unknown): PartagePrescription | null {
  const p = objet(value);
  if (!p || p.pharmacieId === undefined || p.pharmacieId === null) return null;
  return {
    pharmacieId: id(p.pharmacieId),
    pharmacieNom: texte(p.pharmacieNom),
    depuis: texte(p.depuis)
  };
}

export function versPrescription(value: unknown): Prescription | null {
  const p = objet(value);
  if (!p || p.id === undefined || p.id === null) return null;
  const lignes = Array.isArray(p.lignes) ? p.lignes : [];
  return {
    id: id(p.id),
    code: texte(p.code),
    statut: texte(p.statut) ?? "EMISE",
    version: nombre(p.version),
    origine: texte(p.origine),
    medecinNom: texte(p.medecinNom),
    patientNom: texte(p.patientNom),
    dateCreation: texte(p.dateCreation),
    dateEmission: texte(p.dateEmission),
    dateExpiration: texte(p.dateExpiration),
    motifAnnulation: texte(p.motifAnnulation),
    empreinte: texte(p.empreinte),
    mention: texte(p.mention),
    signature: texte(p.signature),
    remplaceId: p.remplaceId == null ? null : id(p.remplaceId),
    remplaceeParId: p.remplaceeParId == null ? null : id(p.remplaceeParId),
    ordonnancePapierId: p.ordonnancePapierId == null ? null : id(p.ordonnancePapierId),
    lignes: lignes.map(objet).filter((l): l is Brut => l !== null).map(versLignePrescription)
      .filter((l): l is LignePrescription => l !== null),
    partage: versPartagePrescription(p.partage)
  };
}

export function versPrescriptions(value: unknown): Prescription[] {
  return contenu(value)
    .map(versPrescription)
    .filter((item): item is Prescription => item !== null);
}

const ETATS_PRESCRIPTION: Record<string, string> = {
  BROUILLON: "Brouillon",
  EMISE: "Émise",
  PARTIELLEMENT_DELIVREE: "Partiellement délivrée",
  TOTALEMENT_DELIVREE: "Totalement délivrée",
  ANNULEE: "Annulée",
  EXPIREE: "Expirée",
  REMPLACEE: "Remplacée"
};

export function etatPrescriptionLabel(statut: string | null): string {
  return statut ? ETATS_PRESCRIPTION[statut] ?? statut : "—";
}

/** Une ordonnance encore servable peut être transmise ou transférée à une officine. */
export function peutTransmettrePrescription(
  prescription: Pick<Prescription, "statut">
): boolean {
  return prescription.statut === "EMISE" || prescription.statut === "PARTIELLEMENT_DELIVREE";
}

export type CouvertureLigne = {
  ligneId: string;
  denomination: string;
  dosage: string | null;
  forme: string | null;
  quantite: number | null;
  unite: string | null;
  couverte: boolean;
  medicamentId: string | null;
  prix: number | null;
  uniteVente: string | null;
  indicateur: string | null;
};

export type CouvertureOrdonnance = {
  pharmacieId: string;
  pharmacieNom: string;
  quartier: string | null;
  adresseComplete: string | null;
  telephone: string | null;
  latitude: number | null;
  longitude: number | null;
  distanceKm: number | null;
  distanceType: string | null;
  etat: string | null;
  complete: boolean;
  lignesCouvertes: number;
  lignesTotal: number;
  prixTotal: number | null;
  lignes: CouvertureLigne[];
};

function versCouvertureLigne(value: Brut): CouvertureLigne | null {
  if (value.ligneId === undefined || value.ligneId === null) return null;
  return {
    ligneId: id(value.ligneId),
    denomination: texte(value.denomination) ?? "Médicament",
    dosage: texte(value.dosage),
    forme: texte(value.forme),
    quantite: nombre(value.quantite),
    unite: texte(value.unite),
    couverte: value.couverte === true,
    medicamentId: value.medicamentId == null ? null : id(value.medicamentId),
    prix: nombre(value.prix),
    uniteVente: texte(value.uniteVente),
    indicateur: texte(value.indicateur)
  };
}

export function versCouverture(value: unknown): CouvertureOrdonnance | null {
  const c = objet(value);
  if (!c || c.pharmacieId === undefined || c.pharmacieId === null) return null;
  const lignes = Array.isArray(c.lignes) ? c.lignes : [];
  return {
    pharmacieId: id(c.pharmacieId),
    pharmacieNom: texte(c.pharmacieNom) ?? "Officine",
    quartier: texte(c.quartier),
    adresseComplete: texte(c.adresseComplete),
    telephone: texte(c.telephone),
    latitude: nombre(c.latitude),
    longitude: nombre(c.longitude),
    distanceKm: nombre(c.distanceKm),
    distanceType: texte(c.distanceType),
    etat: texte(c.etat),
    complete: c.complete === true,
    lignesCouvertes: nombre(c.lignesCouvertes) ?? 0,
    lignesTotal: nombre(c.lignesTotal) ?? 0,
    prixTotal: nombre(c.prixTotal),
    lignes: lignes.map(objet).filter((l): l is Brut => l !== null).map(versCouvertureLigne)
      .filter((l): l is CouvertureLigne => l !== null)
  };
}

export function versCouvertures(value: unknown): CouvertureOrdonnance[] {
  return contenu(value)
    .map(versCouverture)
    .filter((item): item is CouvertureOrdonnance => item !== null);
}

// ------------------------------------------------------------------ Ordonnances papier

export type OrdonnancePapier = {
  id: string;
  dateEnvoi: string | null;
  statut: string;
  commentairePharmacie: string | null;
  fichierDisponible: boolean;
  pharmacieId: string;
  pharmacieNom: string;
  doublonSuspect: boolean;
  resultatVerification: string | null;
  motifVerification: string | null;
  prescriptionId: string | null;
};

export function versOrdonnance(value: unknown): OrdonnancePapier | null {
  const o = objet(value);
  if (!o || o.id === undefined || o.id === null) return null;
  return {
    id: id(o.id),
    dateEnvoi: texte(o.dateEnvoi),
    statut: texte(o.statut) ?? "EN_ATTENTE",
    commentairePharmacie: texte(o.commentairePharmacie),
    fichierDisponible: o.fichierDisponible === true,
    pharmacieId: id(o.pharmacieId),
    pharmacieNom: texte(o.pharmacieNom) ?? "Officine",
    doublonSuspect: o.doublonSuspect === true,
    resultatVerification: texte(o.resultatVerification),
    motifVerification: texte(o.motifVerification),
    prescriptionId: texte(o.prescriptionId)
  };
}

export function versOrdonnances(value: unknown): OrdonnancePapier[] {
  return contenu(value)
    .map(versOrdonnance)
    .filter((item): item is OrdonnancePapier => item !== null)
    .sort((a, b) => (b.dateEnvoi ?? "").localeCompare(a.dateEnvoi ?? ""));
}

const LIBELLES_STATUT_ORDONNANCE: Record<string, string> = {
  EN_ATTENTE: "En attente",
  VALIDEE: "Validée",
  PRETE: "Prête",
  REFUSEE: "Refusée",
  ANNULEE: "Annulée"
};

export function statutOrdonnanceLabel(statut: string | null): string {
  return statut ? LIBELLES_STATUT_ORDONNANCE[statut] ?? statut : "—";
}

/** Côté patient, le backend n'autorise l'annulation que pour EN_ATTENTE et VALIDEE. */
export function peutAnnulerOrdonnance(statut: string | null): boolean {
  return statut === "EN_ATTENTE" || statut === "VALIDEE";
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

// ------------------------------------------------------------------ Signalements patient

export type SignalementPatient = SignalementOfficine & {
  pharmacieId: string | null;
};

export function versSignalementPatient(value: unknown): SignalementPatient | null {
  const o = objet(value);
  const commun = versSignalementOfficine(value);
  if (!o || !commun || o.id === undefined || o.id === null) return null;
  return { ...commun, pharmacieId: o.pharmacieId == null ? null : id(o.pharmacieId) };
}

export function versSignalementsPatient(value: unknown): SignalementPatient[] {
  return contenu(value)
    .map(versSignalementPatient)
    .filter((item): item is SignalementPatient => item !== null);
}

const TYPES_SIGNALEMENT: Record<string, string> = {
  PRIX: "Prix",
  STOCK: "Disponibilité",
  HORAIRES: "Horaires"
};

const STATUTS_SIGNALEMENT: Record<string, string> = {
  OUVERT: "En attente",
  TRAITE: "Traité"
};

export function typeSignalementLabel(type: string | null): string {
  return type ? TYPES_SIGNALEMENT[type] ?? type : "—";
}

export function statutSignalementLabel(statut: string | null): string {
  return statut ? STATUTS_SIGNALEMENT[statut] ?? statut : "—";
}

// ------------------------------------------------------------------ Invitations (IDN-06)

export type Invitation = {
  id: string;
  pharmacieId: string;
  pharmacieNom: string | null;
  role: string;
  statut: string;
  dateInvitation: string | null;
  dateReponse: string | null;
};

export function versInvitation(value: unknown): Invitation | null {
  const i = objet(value);
  if (!i || i.id === undefined || i.id === null) return null;
  return {
    id: id(i.id),
    pharmacieId: id(i.pharmacieId),
    pharmacieNom: texte(i.pharmacieNom),
    role: texte(i.role) ?? "PREPARATEUR",
    statut: texte(i.statut) ?? "INVITE",
    dateInvitation: texte(i.dateInvitation),
    dateReponse: texte(i.dateReponse)
  };
}

export function versInvitations(value: unknown): Invitation[] {
  return contenu(value)
    .map(versInvitation)
    .filter((item): item is Invitation => item !== null);
}

const STATUTS_INVITATION: Record<string, string> = {
  INVITE: "En attente",
  ACTIF: "Acceptée",
  REFUSE: "Refusée",
  ANNULE: "Annulée",
  RETIRE: "Retirée"
};

const ROLES_OFFICINE: Record<string, string> = {
  TITULAIRE: "Titulaire",
  PREPARATEUR: "Préparateur"
};

export function statutInvitationLabel(statut: string | null): string {
  return statut ? STATUTS_INVITATION[statut] ?? statut : "—";
}

export function roleOfficineLabel(role: string | null): string {
  return role ? ROLES_OFFICINE[role] ?? role : "—";
}

export function invitationEnAttente(invitation: Invitation | null): boolean {
  return invitation?.statut === "INVITE";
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
