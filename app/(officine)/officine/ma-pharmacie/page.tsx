import type { Metadata } from "next";
import { MaPharmacieForm } from "@/features/pharmacy/MaPharmacieForm";
import { MaPharmaciePhotos } from "@/features/pharmacy/MaPharmaciePhotos";
import { requireSession } from "@/lib/dal";
import { lireMaPharmacie } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mon officine" };

export default async function MaPharmaciePage() {
  const session = await requireSession();
  const result = await lireMaPharmacie(session);

  return (
    <div className="espace espace--serre">
      <header className="espace__tete">
        <div>
          <h1>Mon officine.</h1>
          <p className="espace__lead">Informations visibles par les patients et documents de présentation.</p>
        </div>
      </header>

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          {result.status === 403
            ? "Votre compte n'a pas accès à la fiche de cette officine."
            : "La fiche officine ne peut pas être chargée pour le moment."}
        </p>
      ) : (
        <>
          <section className="encart encart--large">
            <h2>Informations</h2>
            <MaPharmacieForm pharmacy={result.data} />
          </section>
          <section className="encart encart--large">
            <h2>Photos</h2>
            <p className="small muted" style={{ marginBottom: 12 }}>3 photos maximum. Les photos remplacent l’emplacement choisi.</p>
            <MaPharmaciePhotos pharmacy={result.data} />
          </section>
        </>
      )}
    </div>
  );
}
