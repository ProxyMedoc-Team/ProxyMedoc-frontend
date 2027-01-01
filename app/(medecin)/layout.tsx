import { SpaceHeader } from "@/components/layout/SpaceHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { MEDECIN_NAV } from "@/components/layout/spaceNav";
import { requireSession } from "@/lib/dal";

export default async function MedecinLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  await requireSession();
  return (
    <div className="page">
      <SpaceHeader
        brandSuffix="Médecin"
        homeHref="/medecin"
        navItems={MEDECIN_NAV}
      />
      <main className="page-main" id="contenu" tabIndex={-1}>
        <div className="container">{children}</div>
      </main>
      <SiteFooter espace="medecin" />
    </div>
  );
}
