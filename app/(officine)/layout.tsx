import { OfficineHeader } from "@/components/layout/OfficineHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { requireSession } from "@/lib/dal";

export default async function OfficineLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  await requireSession();
  return (
    <div className="page">
      <OfficineHeader />
      <main className="page-main" id="contenu" tabIndex={-1}>
        <div className="container">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
