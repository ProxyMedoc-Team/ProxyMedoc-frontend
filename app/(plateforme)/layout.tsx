import { SpaceHeader } from "@/components/layout/SpaceHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { PLATEFORME_NAV } from "@/components/layout/spaceNav";
import { requireSession } from "@/lib/dal";

export default async function PlateformeLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  await requireSession();
  return (
    <div className="page">
      <SpaceHeader
        brandSuffix="Plateforme"
        homeHref="/plateforme"
        navItems={PLATEFORME_NAV}
      />
      <main className="page-main" id="contenu" tabIndex={-1}>
        <div className="container">{children}</div>
      </main>
      <SiteFooter espace="plateforme" />
    </div>
  );
}
