import type { Metadata } from "next";
import { SuggestInput } from "@/features/search/SuggestInput";

export const metadata: Metadata = {
  title: "Rechercher un médicament"
};

type PageProps = {
  searchParams: Promise<{ city?: string | string[]; q?: string | string[] }>;
};

function single(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export default async function RechercherPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const city = single(params.city);
  const query = single(params.q).slice(0, 100);

  return (
    <div className="espace espace--serre">
      <header className="espace__tete">
        <div>
          <h1 className="titre-court">Trouvez un médicament disponible.</h1>
          <p className="espace__lead">
            Tapez le nom commercial ou la molécule (trois caractères au moins), puis comparez les
            officines qui l&apos;ont en stock.
          </p>
        </div>
      </header>

      <SuggestInput
        kind="medicine"
        placeholder="Paracétamol, amoxicilline…"
        defaultCity={city}
        defaultQuery={query}
      />
    </div>
  );
}
