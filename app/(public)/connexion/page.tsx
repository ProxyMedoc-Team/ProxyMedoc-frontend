import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/features/auth/LoginForm";

export const metadata: Metadata = {
  title: "Connexion"
};

type PageProps = {
  searchParams: Promise<{ next?: string | string[] }>;
};

export default async function ConnexionPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const raw = Array.isArray(params.next) ? params.next[0] : params.next;
  const next = raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/compte";

  return (
    <div className="narrow stack">
      <header className="stack stack--tight">
        <span className="eyebrow">Connexion</span>
        <h1>Retrouvez votre espace.</h1>
        <p className="lead">Patients, médecins et officines utilisent le même compte.</p>
      </header>
      <div className="card">
        <LoginForm next={next} />
      </div>
      <p className="small muted">
        Pas encore de compte ?{" "}
        <Link href={`/inscription?next=${encodeURIComponent(next)}`}>Créer un compte</Link>
      </p>
    </div>
  );
}
