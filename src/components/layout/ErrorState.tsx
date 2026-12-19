"use client";

import Link from "next/link";
import { useEffect } from "react";

type Props = {
  error: Error & { digest?: string };
  reset: () => void;
};

export function ErrorState({ error, reset }: Props) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="narrow stack">
      <span className="eyebrow">Erreur</span>
      <h1>Un imprévu est survenu.</h1>
      <p className="lead">
        La page n&apos;a pas pu être affichée. Vous pouvez réessayer ou revenir à l&apos;accueil.
      </p>
      <div className="row">
        <button className="button button--primary" type="button" onClick={reset}>
          Réessayer
        </button>
        <Link className="button button--ghost" href="/">
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}
