import type { Metadata } from "next";
import { ProfilOnglets } from "@/components/layout/ProfilOnglets";
import { ProfilePanel } from "@/features/patient/ProfilePanel";
import { requireSession } from "@/lib/dal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mon profil"
};

export default async function ProfilPage() {
  const session = await requireSession();

  return (
    <div className="espace espace--serre">
      <header className="espace__tete">
        <div>
          <h1>Mon profil.</h1>
          <p className="espace__lead">
            Gérez vos informations de compte, vos informations ProxyMédoc et votre espace professionnel.
          </p>
        </div>
      </header>
      <ProfilOnglets actif="compte" />

      <ProfilePanel actorId={session.actorId ?? null} />
    </div>
  );
}
