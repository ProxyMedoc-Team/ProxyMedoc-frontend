"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";

/**
 * Recherche de la page d'accueil (écran « Main » de la maquette).
 * Envoie vers /rechercher?q=… ; sans session, le proxy redirige vers la connexion puis revient ici.
 */
export function RechercheAccueil({ connecte }: { connecte: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [erreur, setErreur] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  function chercher(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const texte = q.trim();
    if (!texte) {
      setErreur(true);
      return;
    }
    setEnvoi(true);
    router.push(`/rechercher?q=${encodeURIComponent(texte)}`);
  }

  const aide = erreur
    ? "Indiquez un nom de médicament ou une molécule."
    : connecte
      ? "Les officines qui l'ont s'affichent avec leur prix."
      : "Vous vous connecterez avant de réserver.";

  return (
    <form className="accueil-recherche" onSubmit={chercher} noValidate role="search">
      <label htmlFor="recherche-accueil">Quel médicament cherchez-vous ?</label>
      <div className="accueil-recherche__ligne">
        <input
          id="recherche-accueil"
          type="search"
          name="q"
          value={q}
          maxLength={100}
          autoComplete="off"
          placeholder="Nom ou molécule, ex. paracétamol"
          aria-invalid={erreur}
          aria-describedby="recherche-accueil-aide"
          onChange={event => {
            setQ(event.target.value);
            setErreur(false);
          }}
        />
        <button className="button button--primary" type="submit" disabled={envoi}>
          {envoi ? <span className="accueil-charge" aria-hidden="true" /> : null}
          {envoi ? "Recherche" : "Rechercher"}
        </button>
      </div>
      <p
        id="recherche-accueil-aide"
        className={erreur ? "accueil-recherche__aide accueil-recherche__aide--erreur" : "accueil-recherche__aide"}
        role={erreur ? "alert" : "status"}
      >
        {aide}
      </p>
    </form>
  );
}
