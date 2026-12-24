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
  { href: "/officine", label: "Tableau de bord", match: "exact" },
  { href: "/officine/stock", label: "Stock", match: "none" },
  { href: "/officine?status=PRETE", label: "Prêtes", match: "none" },
  { href: "/officine?status=RETIREE", label: "Retirées", match: "none" },
  { href: "/compte", label: "Espace patient", match: "none" }
];

export async function OfficineHeader() {
  const session = await requireSession();
  const activeSpace = normalizeActiveSpace(session.activeSpace);
  const result = await authedBackendFetch<SpacesResponse>(session, "/api/spaces", activeSpace);
  const spaces: SpaceEntry[] = result.ok && Array.isArray(result.data?.spaces) ? result.data.spaces : [];

  return (
    <header className="site-header">
      <div className="container site-header__bar">
        <Link className="brand" href="/officine" aria-label="Proxymedoc, espace officine">
          <span className="brand__mark" aria-hidden="true">
            +
          </span>
          <span className="brand__name">Proxymedoc</span>
          <span className="brand__suffix">Officine</span>
        </Link>
        <DesktopNav items={NAV_ITEMS} label="Navigation de l'espace officine" />
        <div className="site-actions">
          <SpaceSelector activeSpace={activeSpace} spaces={spaces} />
          <NotificationBell space="OFFICINE" />
          <LogoutButton />
          <MobileNav items={NAV_ITEMS} label="Navigation de l'espace officine" />
        </div>
      </div>
    </header>
  );
}
