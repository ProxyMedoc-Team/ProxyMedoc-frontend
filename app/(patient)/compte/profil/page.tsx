import type { Metadata } from "next";
import Link from "next/link";
import { ProfilePanel } from "@/features/patient/ProfilePanel";
import { requireSession } from "@/lib/dal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mon profil"
};

export default async function ProfilPage() {
  const session = await requireSession();

  return (
    <div className="stack">
      <header className="stack stack--tight">
        <span className="eyebrow">Profil</span>
        <h1>Votre compte.</h1>
        <p className="lead">
          Les informations d&apos;identité sont gérées par le service d&apos;identité Proxymedoc.
        </p>
      </header>

      <ProfilePanel actorId={session.actorId ?? null} />

      <section className="card stack stack--tight">
        <h2>Mon dossier</h2>
        <p className="small muted">
          Consultez vos informations minimales et l&apos;historique de vos commandes passées.
        </p>
        <Link className="button button--ghost" href="/compte/dossier">
          Mon dossier et mon historique
        </Link>
      </section>

      <div className="card stack stack--tight">
        <h2>Confidentialité</h2>
        <p className="small muted">
          Proxymedoc ne conserve aucune donnée clinique. Vos réservations se limitent aux
          médicaments, quantités et prix nécessaires au retrait.
        </p>
      </div>
    </div>
  );
}
