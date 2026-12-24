import type { Metadata } from "next";
import Link from "next/link";
import { ProfessionalDossierScreen } from "@/features/professionals/ProfessionalDossierScreen";
import type { ProfessionalDossier, ProfessionalKind } from "@/features/professionals/types";
import { authedBackendFetch } from "@/lib/backendSession";
import { requireSession } from "@/lib/dal";
import { normalizeActiveSpace } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dossier professionnel"
};

export default async function DossierProfessionnelPage({
  searchParams
}: {
  searchParams: Promise<{ kind?: string }>;
}) {
  const session = await requireSession();
  const { kind } = await searchParams;
  const activeSpace = normalizeActiveSpace(session.activeSpace);
  const result = await authedBackendFetch<ProfessionalDossier | null>(
    session,
    "/api/professionals/me",
    activeSpace
  );
  const dossier = result.ok ? result.data : null;
  const initialKind: ProfessionalKind = kind === "MEDECIN" ? "MEDECIN" : "PHARMACIEN";

  return (
    <div className="stack">
      <Link className="small" href="/compte/profil">
        ← Mon profil
      </Link>

      <header className="stack stack--tight">
        <span className="eyebrow">Dossier professionnel</span>
        <h1>Devenir médecin ou pharmacien.</h1>
        <p className="lead">
          Déposez vos pièces justificatives et suivez la validation de votre dossier par
          l&apos;équipe Proxymedoc.
        </p>
      </header>

      {!result.ok && result.status !== 404 ? (
        <p className="alert alert--error" role="alert">
          Votre dossier professionnel ne peut pas être chargé pour le moment. Réessayez dans un
          instant.
        </p>
      ) : null}

      <ProfessionalDossierScreen
        dossier={dossier}
        initialKind={initialKind}
        activeSpace={activeSpace}
      />
    </div>
  );
}
