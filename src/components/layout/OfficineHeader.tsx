import Link from "next/link";
import { LogoutButton } from "@/components/layout/LogoutButton";
import { NotificationBell } from "@/features/notifications/NotificationBell";
import { DesktopNav, MobileNav, type NavItem } from "@/components/layout/NavMenu";

const NAV_ITEMS: NavItem[] = [
  { href: "/officine", label: "Tableau de bord", match: "exact" },
  { href: "/officine/stock", label: "Stock", match: "none" },
  { href: "/officine?status=PRETE", label: "Prêtes", match: "none" },
  { href: "/officine?status=RETIREE", label: "Retirées", match: "none" },
  { href: "/compte", label: "Espace patient", match: "none" }
];

export function OfficineHeader() {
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
          <NotificationBell space="OFFICINE" />
          <LogoutButton />
          <MobileNav items={NAV_ITEMS} label="Navigation de l'espace officine" />
        </div>
      </div>
    </header>
  );
}
