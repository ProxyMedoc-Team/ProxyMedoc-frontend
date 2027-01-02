import "server-only";
/**
 * Lectures du backend ProxyMédoc (routes des blocs 1 et 2) pour les composants serveur.
 * Chaque fonction renvoie un BackendResult déjà converti dans les types des écrans.
 */
import type { Reservation } from "@/features/reservations/types";
import type { MedicineOffer, PharmacySummary } from "@/features/search/types";
import type { AppNotification, NotificationSpace } from "@/features/notifications/types";
import type { ActiveSpace, SpacesResponse } from "@/features/spaces/types";
import { authedBackendFetch, type BackendResult } from "@/lib/backendSession";
import type { SessionPayload } from "@/lib/session";
import { normalizeActiveSpace } from "@/lib/session";
import {
  avecPrix,
  contenu,
  versAlertes,
  versEffacements,
  versEspaces,
  versConversation,
  versDossier,
  versGardes,
  versHabilitations,
  versHoraires,
  versInvitations,
  versMaPharmacie,
  versNotifications,
  versCouvertures,
  versOrdonnances,
  versPrescription,
  versPrescriptions,
  versOffre,
  versOffrePharmacie,
  versOffres,
  versOfficine,
  versOfficines,
  versPersonnel,
  versReservations,
  versSignalementsOfficine,
  versSignalementsPatient,
  type AlerteDisponibilite,
  type ConversationReservation,
  type DemandeEffacement,
  type GardeOfficine,
  type CouvertureOrdonnance,
  type OrdonnancePapier,
  type Prescription,
  type Habilitation,
  type HorairesOfficine,
  type Invitation,
  type MaPharmacie,
  type MembrePersonnel,
  type SignalementOfficine,
  type SignalementPatient
} from "@/lib/proxymedoc/mapping";

function convertir<A, B>(result: BackendResult<A>, f: (data: A) => B): BackendResult<B> {
  return result.ok ? { ok: true, data: f(result.data) } : result;
}

// ------------------------------------------------------------------ Réservations

/** Patient : ses réservations ; officine : celles reçues (selon le contexte actif du compte). */
export async function lireReservations(session: SessionPayload): Promise<BackendResult<Reservation[]>> {
  return convertir(await authedBackendFetch<unknown>(session, "/api/reservations"), versReservations);
}

/** Il n'y a pas de route de détail : la réservation est retrouvée dans la liste du compte. */
export async function lireReservation(
  session: SessionPayload,
  id: string
): Promise<BackendResult<Reservation>> {
  const liste = await lireReservations(session);
  if (!liste.ok) return liste;
  const reservation = liste.data.find(item => item.id === id);
  return reservation ? { ok: true, data: reservation } : { ok: false, status: 404 };
}

/** Prix public de l'offre réservée (lu dans le catalogue de l'officine). */
export async function avecPrixPublic(session: SessionPayload, reservation: Reservation): Promise<Reservation> {
  const offres = await authedBackendFetch<unknown>(
    session,
    `/api/pharmacies/${encodeURIComponent(reservation.pharmacyId)}/offres`
  );
  if (!offres.ok) return reservation;
  const medicamentId = reservation.items[0]?.medicineId;
  const offre = contenu(offres.data).find(item => String(item.medicamentId ?? item.id) === medicamentId);
  return avecPrix(reservation, typeof offre?.prix === "number" ? offre.prix : null);
}

/** Prix de l'offre côté officine. */
export async function avecPrixOfficine(session: SessionPayload, reservation: Reservation): Promise<Reservation> {
  const medicamentId = reservation.items[0]?.medicineId;
  if (!medicamentId) return reservation;
  const offre = await authedBackendFetch<Record<string, unknown>>(
    session,
    `/api/officine/offres/${encodeURIComponent(medicamentId)}`
  );
  return offre.ok && typeof offre.data.prix === "number" ? avecPrix(reservation, offre.data.prix) : reservation;
}

// ------------------------------------------------------------------ Stock de l'officine

export type StockOffre = {
  medicineId: string;
  medicineName: string;
  dosage: string | null;
  form: string | null;
  priceFcfa: number;
  indicateur: string;
  physicalQuantity: number;
  blockedQuantity: number;
  availableQuantity: number;
  alertThreshold: number;
  belowThreshold: boolean;
  published: boolean;
  deliverable: boolean;
  active: boolean;
  updatedAt: string | null;
};

function versStock(o: Record<string, unknown>): StockOffre {
  const n = (v: unknown) => (typeof v === "number" ? v : 0);
  return {
    medicineId: String(o.medicamentId ?? o.id),
    medicineName: typeof o.denomination === "string" ? o.denomination : "Médicament",
    dosage: typeof o.dosage === "string" ? o.dosage : null,
    form: typeof o.formeGalenique === "string" ? o.formeGalenique : null,
    priceFcfa: n(o.prix),
    indicateur: typeof o.indicateur === "string" ? o.indicateur : "DISPONIBLE",
    physicalQuantity: n(o.physique),
    blockedQuantity: n(o.bloque),
    availableQuantity: n(o.disponible),
    alertThreshold: n(o.seuilAlerte),
    belowThreshold: o.sousSeuil === true,
    published: o.publiee !== false,
    deliverable: o.delivrable !== false,
    active: o.active !== false,
    updatedAt: typeof o.dateMaj === "string" ? o.dateMaj : null
  };
}

export type StockFiltres = {
  q?: string;
  etat?: string;
  sousSeuil?: boolean;
  page?: number;
  taille?: number;
  tri?: string;
};

function versStockPage(data: unknown): { items: StockOffre[]; total: number; pages: number; page: number } {
  const o = (data !== null && typeof data === "object" && !Array.isArray(data)) ? (data as Record<string, unknown>) : null;
  return {
    items: contenu(data).map(versStock),
    total: typeof o?.total === "number" ? o.total : contenu(data).length,
    pages: typeof o?.pages === "number" ? o.pages : 1,
    page: typeof o?.page === "number" ? o.page : 0
  };
}

export async function lireStock(
  session: SessionPayload,
  filtres: StockFiltres = {}
): Promise<BackendResult<StockOffre[]>> {
  const params = new URLSearchParams();
  params.set("taille", String(filtres.taille ?? 100));
  if (typeof filtres.page === "number") params.set("page", String(filtres.page));
  if (filtres.q?.trim()) params.set("q", filtres.q.trim());
  if (filtres.etat?.trim()) params.set("etat", filtres.etat.trim());
  if (filtres.sousSeuil) params.set("sousSeuil", "true");
  if (filtres.tri?.trim()) params.set("tri", filtres.tri.trim());
  return convertir(
    await authedBackendFetch<unknown>(session, `/api/officine/offres?${params.toString()}`),
    data => contenu(data).map(versStock)
  );
}

export async function lireStockPage(
  session: SessionPayload,
  filtres: StockFiltres = {}
): Promise<BackendResult<{ items: StockOffre[]; total: number; pages: number; page: number }>> {
  const params = new URLSearchParams();
  params.set("taille", String(filtres.taille ?? 20));
  if (typeof filtres.page === "number") params.set("page", String(filtres.page));
  if (filtres.q?.trim()) params.set("q", filtres.q.trim());
  if (filtres.etat?.trim()) params.set("etat", filtres.etat.trim());
  if (filtres.sousSeuil) params.set("sousSeuil", "true");
  if (filtres.tri?.trim()) params.set("tri", filtres.tri.trim());
  return convertir(
    await authedBackendFetch<unknown>(session, `/api/officine/offres?${params.toString()}`),
    versStockPage
  );
}

export async function lireOffre(
  session: SessionPayload,
  id: string
): Promise<BackendResult<StockOffre>> {
  return convertir(
    await authedBackendFetch<Record<string, unknown>>(session, `/api/officine/offres/${encodeURIComponent(id)}`),
    data => versStock(data as Record<string, unknown>)
  );
}

export async function lireAlertesStock(session: SessionPayload): Promise<BackendResult<StockOffre[]>> {
  return convertir(await authedBackendFetch<unknown>(session, "/api/officine/alertes"), data =>
    contenu(data).map(versStock)
  );
}

export type MouvementStock = {
  id: string;
  medicineId: string;
  medicineName: string;
  type: string;
  quantity: number;
  before: number | null;
  after: number | null;
  reason: string | null;
  date: string | null;
};

export async function lireMouvementsOffre(
  session: SessionPayload,
  medicineId: string,
  opts: { page?: number; taille?: number; tri?: string } = {}
): Promise<BackendResult<{ items: MouvementStock[]; total: number; pages: number; page: number }>> {
  const params = new URLSearchParams();
  params.set("taille", String(opts.taille ?? 20));
  if (typeof opts.page === "number") params.set("page", String(opts.page));
  if (opts.tri?.trim()) params.set("tri", opts.tri.trim());
  const result = await authedBackendFetch<unknown>(
    session,
    `/api/officine/offres/${encodeURIComponent(medicineId)}/mouvements?${params.toString()}`
  );
  if (!result.ok) return result;
  const o = (result.data !== null && typeof result.data === "object" && !Array.isArray(result.data))
    ? (result.data as Record<string, unknown>) : null;
  const items = contenu(result.data).map(m => ({
    id: String(m.id),
    medicineId,
    medicineName: "",
    type: typeof m.type === "string" ? m.type : "",
    quantity: typeof m.quantite === "number" ? m.quantite : 0,
    before: typeof m.physiqueAvant === "number" ? m.physiqueAvant : null,
    after: typeof m.physiqueApres === "number" ? m.physiqueApres : null,
    reason: typeof m.motif === "string" ? m.motif : null,
    date: typeof m.date === "string" ? m.date : null
  }));
  return {
    ok: true,
    data: {
      items,
      total: typeof o?.total === "number" ? o.total : items.length,
      pages: typeof o?.pages === "number" ? o.pages : 1,
      page: typeof o?.page === "number" ? o.page : 0
    }
  };
}

/** Historique : les derniers mouvements de chaque offre, fusionnés et triés. */
export async function lireMouvements(
  session: SessionPayload,
  offres: StockOffre[]
): Promise<BackendResult<MouvementStock[]>> {
  const pages = await Promise.all(
    offres.map(async offre => ({
      offre,
      result: await authedBackendFetch<unknown>(
        session,
        `/api/officine/offres/${encodeURIComponent(offre.medicineId)}/mouvements?taille=10`
      )
    }))
  );
  if (pages.length > 0 && pages.every(page => !page.result.ok)) {
    const premier = pages[0].result;
    return premier.ok ? { ok: true, data: [] } : premier;
  }
  const mouvements = pages.flatMap(({ offre, result }) =>
    result.ok
      ? contenu(result.data).map(m => ({
          id: String(m.id),
          medicineId: offre.medicineId,
          medicineName: offre.medicineName,
          type: typeof m.type === "string" ? m.type : "",
          quantity: typeof m.quantite === "number" ? m.quantite : 0,
          before: typeof m.physiqueAvant === "number" ? m.physiqueAvant : null,
          after: typeof m.physiqueApres === "number" ? m.physiqueApres : null,
          reason: typeof m.motif === "string" ? m.motif : null,
          date: typeof m.date === "string" ? m.date : null
        }))
      : []
  );
  mouvements.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  return { ok: true, data: mouvements.slice(0, 30) };
}

// ------------------------------------------------------------------ Recherche et officines

export async function rechercherOffres(
  session: SessionPayload,
  q: string
): Promise<BackendResult<MedicineOffer[]>> {
  const params = new URLSearchParams({ q, taille: "50" });
  return convertir(await authedBackendFetch<unknown>(session, `/api/recherche?${params}`, "MOI"), versOffres);
}

export async function lireOfficines(session: SessionPayload): Promise<BackendResult<PharmacySummary[]>> {
  // with-stocks renvoie ville et quartier, absents de la liste simple.
  return convertir(await authedBackendFetch<unknown>(session, "/api/pharmacies/with-stocks", "MOI"), versOfficines);
}

export async function lireOfficine(
  session: SessionPayload,
  id: string
): Promise<BackendResult<PharmacySummary>> {
  // /details renvoie ville, quartier et l'état d'ouverture.
  const details = await authedBackendFetch<unknown>(session, `/api/pharmacies/${encodeURIComponent(id)}/details`, "MOI");
  if (!details.ok) return details;
  const officine = versOfficine(details.data);
  return officine ? { ok: true, data: officine } : { ok: false, status: 404 };
}

/** Offres réservables d'une officine (catalogue public). */
export async function lireOffresOfficine(
  session: SessionPayload,
  pharmacie: PharmacySummary
): Promise<BackendResult<MedicineOffer[]>> {
  return convertir(
    await authedBackendFetch<unknown>(session, `/api/pharmacies/${encodeURIComponent(pharmacie.id)}/offres`, "MOI"),
    data => contenu(data).map(item => versOffrePharmacie(item, pharmacie))
  );
}

export { versOffre };

// ------------------------------------------------------------------ Notifications

export async function lireNotifications(
  session: SessionPayload,
  space: NotificationSpace
): Promise<BackendResult<AppNotification[]>> {
  return convertir(
    await authedBackendFetch<unknown>(session, "/api/notifications/me?taille=50", space),
    data => versNotifications(data, space)
  );
}

export async function lireNombreNonLues(session: SessionPayload, space: NotificationSpace): Promise<number> {
  const result = await authedBackendFetch<{ count?: number }>(session, "/api/notifications/me/non-lues", space);
  return result.ok && typeof result.data.count === "number" ? Math.max(0, result.data.count) : 0;
}

// ------------------------------------------------------------------ Espaces (contextes) et habilitations

export async function lireEspaces(
  session: SessionPayload,
  space: ActiveSpace = normalizeActiveSpace(session.activeSpace)
): Promise<BackendResult<SpacesResponse>> {
  return convertir(await authedBackendFetch<unknown>(session, "/api/auth/contextes", space), data =>
    versEspaces(data, space)
  );
}

export async function lireHabilitations(session: SessionPayload): Promise<BackendResult<Habilitation[]>> {
  return convertir(await authedBackendFetch<unknown>(session, "/api/habilitations/me", "MOI"), versHabilitations);
}

export type ProfilPatient = {
  id: string;
  nom: string | null;
  prenom: string | null;
  email: string | null;
  telephone: string | null;
  dateNaissance: string | null;
  dateInscription: string | null;
};

export async function lireProfil(session: SessionPayload): Promise<BackendResult<ProfilPatient>> {
  return convertir(await authedBackendFetch<Record<string, unknown>>(session, "/api/patients/me", "MOI"), p => {
    const t = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
    return {
      id: String(p.id ?? ""),
      nom: t(p.nom),
      prenom: t(p.prenom),
      email: t(p.email),
      telephone: t(p.telephone),
      dateNaissance: t(p.dateNaissance),
      dateInscription: t(p.dateInscription)
    };
  });
}

export async function lireDossier(
  session: SessionPayload
): Promise<BackendResult<import("@/features/professionals/types").ProfessionalDossier | null>> {
  return convertir(await authedBackendFetch<unknown>(session, "/api/habilitations/me", "MOI"), versDossier);
}

// ------------------------------------------------------------------ Messagerie réservation

export async function lireConversationReservation(
  session: SessionPayload,
  reservationId: string
): Promise<BackendResult<ConversationReservation>> {
  return convertir(
    await authedBackendFetch<unknown>(session, `/api/reservations/${encodeURIComponent(reservationId)}/messages`),
    versConversation
  );
}

// ------------------------------------------------------------------ Conformité (patient)

export async function lireEffacements(
  session: SessionPayload
): Promise<BackendResult<DemandeEffacement[]>> {
  return convertir(
    await authedBackendFetch<unknown>(session, "/api/patients/me/effacements", "MOI"),
    versEffacements
  );
}

// ------------------------------------------------------------------ Alertes de disponibilité (patient)

export async function lireAlertes(
  session: SessionPayload
): Promise<BackendResult<AlerteDisponibilite[]>> {
  return convertir(
    await authedBackendFetch<unknown>(session, "/api/alertes", "MOI"),
    versAlertes
  );
}

// ------------------------------------------------------------------ Ordonnances numériques (patient)

export async function lirePrescriptions(
  session: SessionPayload,
  opts: { statut?: string; origine?: string; page?: number; taille?: number } = {}
): Promise<BackendResult<Prescription[]>> {
  const params = new URLSearchParams();
  if (opts.statut?.trim()) params.set("statut", opts.statut.trim());
  if (opts.origine?.trim()) params.set("origine", opts.origine.trim());
  if (typeof opts.page === "number") params.set("page", String(opts.page));
  if (typeof opts.taille === "number") params.set("taille", String(opts.taille));
  const query = params.toString();
  return convertir(
    await authedBackendFetch<unknown>(session, `/api/prescriptions${query ? `?${query}` : ""}`, "MOI"),
    versPrescriptions
  );
}

export async function lirePrescription(
  session: SessionPayload,
  id: string
): Promise<BackendResult<Prescription>> {
  const result = await authedBackendFetch<unknown>(
    session,
    `/api/prescriptions/${encodeURIComponent(id)}`,
    "MOI"
  );
  if (!result.ok) return result;
  const prescription = versPrescription(result.data);
  return prescription ? { ok: true, data: prescription } : { ok: false, status: 500 };
}

/** REC-03 : officines qui couvrent les lignes restant à délivrer de l'ordonnance. */
export async function lireCouvertureOrdonnance(
  session: SessionPayload,
  prescriptionId: string,
  opts: { lat?: number; lon?: number; partielles?: boolean } = {}
): Promise<BackendResult<CouvertureOrdonnance[]>> {
  const params = new URLSearchParams();
  if (typeof opts.lat === "number" && typeof opts.lon === "number") {
    params.set("lat", String(opts.lat));
    params.set("lon", String(opts.lon));
  }
  if (opts.partielles) params.set("partielles", "true");
  const query = params.toString();
  return convertir(
    await authedBackendFetch<unknown>(
      session,
      `/api/recherche/ordonnance/${encodeURIComponent(prescriptionId)}${query ? `?${query}` : ""}`,
      "MOI"
    ),
    versCouvertures
  );
}

// ------------------------------------------------------------------ Ordonnances papier (patient)

export async function lireOrdonnances(
  session: SessionPayload
): Promise<BackendResult<OrdonnancePapier[]>> {
  return convertir(
    await authedBackendFetch<unknown>(session, "/api/ordonnances-papier", "MOI"),
    versOrdonnances
  );
}

// ------------------------------------------------------------------ Signalements (patient)

export async function lireSignalements(
  session: SessionPayload
): Promise<BackendResult<SignalementPatient[]>> {
  return convertir(
    await authedBackendFetch<unknown>(session, "/api/signalements/me", "MOI"),
    versSignalementsPatient
  );
}

// ------------------------------------------------------------------ Signalements (officine)

export async function lireSignalementsOfficine(
  session: SessionPayload,
  opts: { statut?: string; page?: number; taille?: number; tri?: string } = {}
): Promise<BackendResult<{ items: SignalementOfficine[]; total: number; pages: number; page: number }>> {
  const params = new URLSearchParams();
  params.set("taille", String(opts.taille ?? 20));
  if (typeof opts.page === "number") params.set("page", String(opts.page));
  if (opts.statut?.trim()) params.set("statut", opts.statut.trim());
  if (opts.tri?.trim()) params.set("tri", opts.tri.trim());
  const result = await authedBackendFetch<unknown>(session, `/api/officine/signalements?${params.toString()}`);
  if (!result.ok) return result;
  const o = (result.data !== null && typeof result.data === "object" && !Array.isArray(result.data))
    ? (result.data as Record<string, unknown>) : null;
  return {
    ok: true,
    data: {
      items: versSignalementsOfficine(result.data),
      total: typeof o?.total === "number" ? o.total : versSignalementsOfficine(result.data).length,
      pages: typeof o?.pages === "number" ? o.pages : 1,
      page: typeof o?.page === "number" ? o.page : 0
    }
  };
}

// ------------------------------------------------------------------ Invitations (patient)

export async function lireInvitations(session: SessionPayload): Promise<BackendResult<Invitation[]>> {
  return convertir(
    await authedBackendFetch<unknown>(session, "/api/invitations/me", "MOI"),
    versInvitations
  );
}

// ------------------------------------------------------------------ Ma pharmacie

export async function lireMaPharmacie(session: SessionPayload): Promise<BackendResult<MaPharmacie>> {
  const result = await authedBackendFetch<unknown>(session, "/api/pharmacies/me");
  if (!result.ok) return result;
  const m = versMaPharmacie(result.data);
  return m ? { ok: true, data: m } : { ok: false, status: 500 };
}

// ------------------------------------------------------------------ Horaires / gardes

export async function lireHorairesOfficine(session: SessionPayload): Promise<BackendResult<HorairesOfficine>> {
  return convertir(await authedBackendFetch<unknown>(session, "/api/officine/horaires"), versHoraires);
}

export async function lireGardesOfficine(session: SessionPayload): Promise<BackendResult<GardeOfficine[]>> {
  return convertir(await authedBackendFetch<unknown>(session, "/api/officine/gardes"), versGardes);
}

// ------------------------------------------------------------------ Personnel officine

export async function lirePersonnelOfficine(session: SessionPayload): Promise<BackendResult<MembrePersonnel[]>> {
  return convertir(await authedBackendFetch<unknown>(session, "/api/officine/personnel"), versPersonnel);
}
