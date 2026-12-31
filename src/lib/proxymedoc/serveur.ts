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
  versEspaces,
  versDossier,
  versHabilitations,
  versNotifications,
  versOffre,
  versOffrePharmacie,
  versOffres,
  versOfficine,
  versOfficines,
  versReservations,
  type Habilitation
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

export async function lireStock(session: SessionPayload): Promise<BackendResult<StockOffre[]>> {
  return convertir(
    await authedBackendFetch<unknown>(session, "/api/officine/offres?taille=100"),
    data => contenu(data).map(versStock)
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
