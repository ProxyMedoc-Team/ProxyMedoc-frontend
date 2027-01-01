import Link from "next/link";
import { BrandMark } from "@/components/layout/BrandMark";
import { LogoutButton } from "@/components/layout/LogoutButton";
import { SpaceSelector } from "@/components/layout/SpaceSelector";
import { NotificationBell } from "@/features/notifications/NotificationBell";
import { DesktopNav, MobileNav } from "@/components/layout/NavMenu";
import { PATIENT_NAV } from "@/components/layout/spaceNav";
import type { SpaceEntry } from "@/features/spaces/types";
import { lireEspaces } from "@/lib/proxymedoc/serveur";
import { requireSession } from "@/lib/dal";
import { normalizeActiveSpace } from "@/lib/session";

export async function PatientHeader() {
  const session = await requireSession();
  const activeSpace = normalizeActiveSpace(session.activeSpace);
  const result = await lireEspaces(session, activeSpace);
  const spaces: SpaceEntry[] = result.ok && Array.isArray(result.data?.spaces) ? result.data.spaces : [];

  return (
    <header className="site-header">
      <div className="container">
        <div className="site-header__bar">
          <Link className="brand" href="/compte" aria-label="ProxyMédoc, espace patient">
            <BrandMark />
            <span className="brand__name">ProxyMédoc</span>
            <span className="brand__suffix">Patient</span>
          </Link>
          <DesktopNav items={PATIENT_NAV} label="Navigation de l'espace patient" />
          <div className="site-actions">
            <SpaceSelector activeSpace={activeSpace} spaces={spaces} />
            <NotificationBell space="MOI" />
            <LogoutButton />
            <MobileNav items={PATIENT_NAV} label="Navigation de l'espace patient" />
          </div>
        </div>
      </div>
    </header>
  );
}
