import type { Metadata } from "next";
import Link from "next/link";
import { AuthAside } from "@/components/layout/AuthAside";
import { LoginForm } from "@/features/auth/LoginForm";

export const metadata: Metadata = {
  title: "Connexion"
};

type PageProps = {
  searchParams: Promise<{ next?: string | string[]; erreur?: string | string[] }>;
};

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ConnexionPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const raw = single(params.next);
  const next = raw && raw.startsWith("/") && !raw.startsWith("//") ? raw : "/compte";
  const erreur = single(params.erreur);

  return (
    <>
      <AuthAside
        titre="Vos retraits vous attendent."
        texte="Suivez vos réservations et retrouvez vos codes de retrait dans votre espace."
      />
      <main className="auth-main" id="contenu" tabIndex={-1}>
        <div className="auth-main__contenu">
          <div className="auth-main__tete">
            <h1>Connexion</h1>
            <p>
              Pas encore de compte ?{" "}
              <Link href={`/inscription?next=${encodeURIComponent(next)}`}>Créer un compte</Link>
            </p>
          </div>
          <LoginForm next={next} erreur={erreur} />
          <p className="auth-note">
            Un seul compte pour les patients, les médecins et les officines. Une fois connecté, vous
            choisissez votre espace.
          </p>
          <div className="auth-encart">
            Votre compte est géré par <strong>YowAuth</strong>, le service d&apos;identité Yowyob. Vous
            y saisissez votre mot de passe : ProxyMédoc ne le voit jamais.
          </div>
        </div>
      </main>
    </>
  );
}
