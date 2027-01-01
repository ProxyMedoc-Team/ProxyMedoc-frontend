import type { ActiveSpace } from "@/lib/sessionCore";

export type { ActiveSpace } from "@/lib/sessionCore";

export type SpaceEntry = {
  space: ActiveSpace;
  role: string;
  label: string;
  landingPath: string;
};

export type SpacesResponse = {
  activeSpace: ActiveSpace;
  defaultSpace: ActiveSpace;
  landingPath: string;
  spaces: SpaceEntry[];
};

export const SPACE_LABELS: Record<ActiveSpace, string> = {
  MOI: "Mon espace",
  MEDECIN: "Espace médecin",
  OFFICINE: "Espace officine",
  PLATEFORME: "Espace plateforme"
};

export const SPACE_LANDING_PATHS: Record<ActiveSpace, string> = {
  MOI: "/compte",
  MEDECIN: "/medecin",
  OFFICINE: "/officine",
  PLATEFORME: "/plateforme"
};

export function spaceLabel(space: string): string {
  return SPACE_LABELS[space as ActiveSpace] ?? space;
}

export function landingPathForSpace(space: string): string {
  return SPACE_LANDING_PATHS[space as ActiveSpace] ?? "/compte";
}

/** Normalisation côté client (sans dépendance serveur) des espaces renvoyés par le BFF. */
export function normalizeClientSpace(value: unknown): ActiveSpace | null {
  if (typeof value !== "string") return null;
  const upper = value.trim().toUpperCase();
  return upper in SPACE_LABELS ? (upper as ActiveSpace) : null;
}
