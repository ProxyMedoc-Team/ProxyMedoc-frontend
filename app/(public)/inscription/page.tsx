import type { Metadata } from "next";
import Link from "next/link";
import { RegisterForm } from "@/features/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Créer un compte"
};

type PageProps = {
  searchParams: Promise<{ next?: string | string[] }>;
};

export default async function InscriptionPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const raw = Array.isArray(params.next) ? params.next[0] : params.next;
  const next = raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/compte";

  return (
    <div className="narrow stack">
      <header className="stack stack--tight">
        <span className="eyebrow">Inscription</span>
        <h1>Créez votre compte Proxymedoc.</h1>
        <p className="lead">
          Un seul compte pour réserver vos médicaments, suivre vos ordonnances et gérer votre
          officine.
        </p>
      </header>
      <div className="card">
        <RegisterForm next={next} />
      </div>
      <p className="small muted">
        Vous avez déjà un compte ?{" "}
        <Link href={`/connexion?next=${encodeURIComponent(next)}`}>Se connecter</Link>
      </p>
    </div>
  );
}
