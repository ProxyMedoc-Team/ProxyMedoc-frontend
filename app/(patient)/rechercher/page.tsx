import type { Metadata } from "next";
import { SuggestInput } from "@/features/search/SuggestInput";

export const metadata: Metadata = {
  title: "Rechercher un médicament"
};

type PageProps = {
  searchParams: Promise<{ city?: string | string[] }>;
};

function single(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export default async function RechercherPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const city = single(params.city);

  return (
    <div className="stack">
      <header className="stack stack--tight">
        <span className="eyebrow">Recherche</span>
        <h1>Trouvez un médicament disponible.</h1>
        <p className="lead">
          Tapez au moins trois caractères, puis sélectionnez un produit dans la liste pour voir les
          officines qui le proposent.
        </p>
      </header>

      <SuggestInput
        kind="medicine"
        placeholder="Paracétamol, amoxicilline…"
        defaultCity={city}
      />
    </div>
  );
}
