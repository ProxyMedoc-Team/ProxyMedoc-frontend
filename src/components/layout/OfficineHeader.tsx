import Link from "next/link";
import { BrandMark } from "@/components/layout/BrandMark";
import { LogoutButton } from "@/components/layout/LogoutButton";
import { SpaceSelector } from "@/components/layout/SpaceSelector";
import { NotificationBell } from "@/features/notifications/NotificationBell";
import { DesktopNav, MobileNav, type NavItem } from "@/components/layout/NavMenu";
import type { SpaceEntry } from "@/features/spaces/types";
import { lireEspaces } from "@/lib/proxymedoc/serveur";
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
  const result = await lireEspaces(session, activeSpace);
  const spaces: SpaceEntry[] = result.ok && Array.isArray(result.data?.spaces) ? result.data.spaces : [];

  return (
    <header className="site-header site-header--officine">
      <div className="container">
        <div className="site-header__bar">
          <Link className="brand" href="/officine" aria-label="ProxyMédoc, espace officine">
            <BrandMark />
            <span className="brand__name">ProxyMédoc</span>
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
      </div>
    </header>
  );
}
