import type { Metadata } from "next";
import { PersonnelManager } from "@/features/pharmacy/PersonnelManager";
import { requireSession } from "@/lib/dal";
import { lirePersonnelOfficine } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Personnel officine" };

export default async function PersonnelPage() {
  const session = await requireSession();
  const result = await lirePersonnelOfficine(session);

  return (
    <div className="espace espace--serre">
      <header className="espace__tete">
        <div>
          <h1>Personnel.</h1>
          <p className="espace__lead">Gérez les membres de l’officine (réservé au titulaire).</p>
        </div>
      </header>

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          {result.status === 403
            ? "Accès réservé au titulaire de l’officine."
            : "Le personnel ne peut pas être chargé pour le moment."}
        </p>
      ) : (
        <PersonnelManager membres={result.data} />
      )}
    </div>
  );
}
