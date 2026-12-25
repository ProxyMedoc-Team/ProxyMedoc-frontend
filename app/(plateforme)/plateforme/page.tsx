import type { Metadata } from "next";
import { ProfessionalReviewPanel } from "@/features/platform/ProfessionalReviewPanel";

export const metadata: Metadata = {
  title: "Espace plateforme"
};

export default function PlateformePage() {
  return (
    <div className="stack">
      <header className="stack stack--tight">
        <span className="eyebrow">Espace plateforme</span>
        <h1>Administration</h1>
        <p className="lead">Validation des dossiers professionnels (UI minimale). Le rôle ADMINISTRATEUR sera configuré côté Kernel plus tard.</p>
      </header>
      <ProfessionalReviewPanel />
    </div>
  );
}
