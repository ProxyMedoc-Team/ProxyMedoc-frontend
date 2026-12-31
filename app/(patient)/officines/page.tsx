import type { Metadata } from "next";
import { OfficinesListe } from "@/features/search/OfficinesListe";
import { requireSession } from "@/lib/dal";
import { lireOfficines } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Officines"
};

export default async function OfficinesPage() {
  const session = await requireSession();
  const result = await lireOfficines(session);
  const pharmacies = result.ok ? result.data : null;

  return (
    <div className="espace espace--serre">
      <header className="espace__tete">
        <div>
          <h1>Les officines partenaires.</h1>
          <p className="espace__lead">Toutes vérifiées avant de rejoindre le réseau.</p>
        </div>
      </header>
      {pharmacies === null ? (
        <p className="alert alert--error" role="alert">
          La liste des officines ne peut pas être chargée pour le moment. Réessayez dans un instant.
        </p>
      ) : (
        <OfficinesListe officines={pharmacies} />
      )}
    </div>
  );
}
