import Link from "next/link";
import { LogoutButton } from "@/components/layout/LogoutButton";
import { SpaceSelector } from "@/components/layout/SpaceSelector";
import { NotificationBell } from "@/features/notifications/NotificationBell";
import { DesktopNav, MobileNav, type NavItem } from "@/components/layout/NavMenu";
import type { SpaceEntry, SpacesResponse } from "@/features/spaces/types";
import { authedBackendFetch } from "@/lib/backendSession";
import { requireSession } from "@/lib/dal";
import { normalizeActiveSpace } from "@/lib/session";

const NAV_ITEMS: NavItem[] = [
  { href: "/compte", label: "Tableau de bord", match: "exact" },
  { href: "/compte/reservations", label: "Réservations", match: "prefix" },
  { href: "/rechercher", label: "Rechercher", match: "prefix" },
  { href: "/officines", label: "Officines", match: "prefix" },
  { href: "/compte/profil", label: "Profil", match: "prefix" }
];

export async function PatientHeader() {
  const session = await requireSession();
  const activeSpace = normalizeActiveSpace(session.activeSpace);
  const result = await authedBackendFetch<SpacesResponse>(session, "/api/spaces", activeSpace);
  const spaces: SpaceEntry[] = result.ok && Array.isArray(result.data?.spaces) ? result.data.spaces : [];

  return (
    <header className="site-header">
      <div className="container site-header__bar">
        <Link className="brand" href="/compte" aria-label="Proxymedoc, espace patient">
          <span className="brand__mark" aria-hidden="true">
            +
          </span>
          <span className="brand__name">Proxymedoc</span>
          <span className="brand__suffix">Patient</span>
        </Link>
        <DesktopNav items={NAV_ITEMS} label="Navigation de l'espace patient" />
        <div className="site-actions">
          <SpaceSelector activeSpace={activeSpace} spaces={spaces} />
          <NotificationBell space="MOI" />
          <LogoutButton />
          <MobileNav items={NAV_ITEMS} label="Navigation de l'espace patient" />
        </div>
      </div>
    </header>
  );
}
