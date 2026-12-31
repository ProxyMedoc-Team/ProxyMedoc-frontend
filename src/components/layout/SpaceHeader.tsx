import Link from "next/link";
import { BrandMark } from "@/components/layout/BrandMark";
import { LogoutButton } from "@/components/layout/LogoutButton";
import { SpaceSelector } from "@/components/layout/SpaceSelector";
import { DesktopNav, MobileNav, type NavItem } from "@/components/layout/NavMenu";
import type { SpaceEntry } from "@/features/spaces/types";
import { lireEspaces } from "@/lib/proxymedoc/serveur";
import { requireSession } from "@/lib/dal";
import { normalizeActiveSpace } from "@/lib/session";

type Props = {
  brandSuffix: string;
  homeHref: string;
  navItems?: NavItem[];
};

export async function SpaceHeader({ brandSuffix, homeHref, navItems = [] }: Props) {
  const session = await requireSession();
  const activeSpace = normalizeActiveSpace(session.activeSpace);
  const result = await lireEspaces(session, activeSpace);
  const spaces: SpaceEntry[] = result.ok && Array.isArray(result.data?.spaces) ? result.data.spaces : [];
  const label = `Navigation de l'espace ${brandSuffix.toLowerCase()}`;

  return (
    <header className="site-header">
      <div className="container">
        <div className="site-header__bar">
          <Link className="brand" href={homeHref} aria-label={`ProxyMédoc, espace ${brandSuffix.toLowerCase()}`}>
            <BrandMark />
            <span className="brand__name">ProxyMédoc</span>
            <span className="brand__suffix">{brandSuffix}</span>
          </Link>
          <DesktopNav items={navItems} label={label} />
          <div className="site-actions">
            <SpaceSelector activeSpace={activeSpace} spaces={spaces} />
            <LogoutButton />
            <MobileNav items={navItems} label={label} />
          </div>
        </div>
      </div>
    </header>
  );
}
