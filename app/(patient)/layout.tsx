import { SiteFooter } from "@/components/layout/SiteFooter";
import { PatientHeader } from "@/components/layout/PatientHeader";
import { requireSession } from "@/lib/dal";

export default async function PatientLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireSession();
  return (
    <div className="page">
      <PatientHeader />
      <main className="page-main" id="contenu" tabIndex={-1}>
        <div className="container">{children}</div>
      </main>
      <SiteFooter espace="patient" />
    </div>
  );
}
