import type { Metadata } from "next";
import { RegisterForm, type Profil } from "@/features/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Créer un compte"
};

type PageProps = {
  searchParams: Promise<{
    next?: string | string[];
    erreur?: string | string[];
    profil?: string | string[];
  }>;
};

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function InscriptionPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const raw = single(params.next);
  const next = raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : undefined;
  const profil = single(params.profil);
  const profilInitial: Profil = profil === "pharmacien" || profil === "medecin" ? profil : "patient";

  return <RegisterForm next={next} erreur={single(params.erreur)} profilInitial={profilInitial} />;
}
