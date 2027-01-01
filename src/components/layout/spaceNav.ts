import type { NavItem } from "@/components/layout/NavMenu";

export const PATIENT_NAV: NavItem[] = [
  { href: "/compte", label: "Tableau de bord", match: "exact" },
  { href: "/compte/reservations", label: "Réservations", match: "prefix" },
  { href: "/rechercher", label: "Rechercher", match: "prefix" },
  { href: "/officines", label: "Officines", match: "prefix" },
  { href: "/compte/notifications", label: "Notifications", match: "prefix" },
  { href: "/compte/profil", label: "Profil", match: "prefix" }
];

export const OFFICINE_NAV: NavItem[] = [
  { href: "/officine", label: "Tableau de bord", match: "exact" },
  { href: "/officine/stock", label: "Stock", match: "prefix" },
  { href: "/officine/signalements", label: "Signalements", match: "prefix" },
  { href: "/officine/horaires", label: "Horaires & gardes", match: "prefix" },
  { href: "/officine/personnel", label: "Personnel", match: "prefix" },
  { href: "/officine/ma-pharmacie", label: "Mon officine", match: "prefix" },
  { href: "/officine/notifications", label: "Notifications", match: "prefix" }
];

export const MEDECIN_NAV: NavItem[] = [
  { href: "/medecin", label: "Tableau de bord", match: "exact" }
];

export const PLATEFORME_NAV: NavItem[] = [
  { href: "/plateforme", label: "Tableau de bord", match: "exact" }
];
