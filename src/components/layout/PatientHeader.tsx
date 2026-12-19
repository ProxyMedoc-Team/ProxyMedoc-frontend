import Link from "next/link";
import { LogoutButton } from "@/components/layout/LogoutButton";
import { NotificationBell } from "@/features/notifications/NotificationBell";
import { DesktopNav, MobileNav, type NavItem } from "@/components/layout/NavMenu";

const NAV_ITEMS: NavItem[] = [
  { href: "/compte", label: "Tableau de bord", match: "exact" },
  { href: "/compte/reservations", label: "Réservations", match: "prefix" },
  { href: "/rechercher", label: "Rechercher", match: "prefix" },
  { href: "/officines", label: "Officines", match: "prefix" },
  { href: "/compte/profil", label: "Profil", match: "prefix" }
];

export function PatientHeader() {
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
          <NotificationBell space="MOI" />
          <LogoutButton />
          <MobileNav items={NAV_ITEMS} label="Navigation de l'espace patient" />
        </div>
      </div>
    </header>
  );
}
