import type { Metadata } from "next";
import { HorairesManager } from "@/features/pharmacy/HorairesManager";
import { requireSession } from "@/lib/dal";
import { lireGardesOfficine, lireHorairesOfficine } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Horaires & gardes" };

export default async function HorairesPage() {
  const session = await requireSession();
  const [horairesResult, gardesResult] = await Promise.all([
    lireHorairesOfficine(session),
    lireGardesOfficine(session)
  ]);

  return (
    <div className="espace espace--serre">
      <header className="espace__tete">
        <div>
          <h1>Horaires & gardes.</h1>
          <p className="espace__lead">Définissez vos horaires hebdomadaires, exceptions et demandes de garde.</p>
        </div>
      </header>

      {!horairesResult.ok ? (
        <p className="alert alert--error" role="alert">
          {horairesResult.status === 403
            ? "Votre compte n'a pas accès aux horaires de cette officine."
            : "Les horaires ne peuvent pas être chargés pour le moment."}
        </p>
      ) : (
        <HorairesManager
          initial={horairesResult.data}
          gardes={gardesResult.ok ? gardesResult.data : []}
          gardesError={!gardesResult.ok}
        />
      )}
    </div>
  );
}
