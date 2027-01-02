"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { PharmacySummary } from "@/features/search/types";
import { messageErreur } from "@/lib/proxymedoc/mapping";

const TAILLE_MAX_OCTETS = 5 * 1024 * 1024;
const TYPES_ACCEPTES = ["application/pdf", "image/jpeg", "image/png"];
const EXTENSIONS_ACCEPTEES = /\.(pdf|jpe?g|png)$/i;

type Props = {
  officines: PharmacySummary[];
};

/** PAP-01 : envoi d'une ordonnance papier à une officine (multipart, 5 Mo max). */
export function EnvoyerOrdonnance({ officines }: Props) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [pharmacieId, setPharmacieId] = useState("");
  const [fichier, setFichier] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSucces(null);
    if (!pharmacieId) return setError("Choisissez l'officine destinataire.");
    if (!fichier) return setError("Sélectionnez le fichier de l'ordonnance.");
    if (fichier.size > TAILLE_MAX_OCTETS) return setError("Le fichier doit faire 5 Mo maximum.");
    if (!EXTENSIONS_ACCEPTEES.test(fichier.name) && !TYPES_ACCEPTES.includes(fichier.type)) {
      return setError("Formats acceptés : PDF, JPG ou PNG.");
    }

    const form = new FormData();
    form.append("pharmacieId", pharmacieId);
    form.append("fichier", fichier);

    setPending(true);
    try {
      // Le navigateur pose le Content-Type multipart avec son boundary ; ne pas le fixer manuellement.
      const response = await fetch("/api/app/api/ordonnances-papier", {
        method: "POST",
        headers: { "X-Active-Space": "MOI" },
        body: form
      });
      const data = (await response.json().catch(() => ({}))) as unknown;
      if (!response.ok) {
        setError(messageErreur(data, "L'ordonnance n'a pas pu être envoyée."));
        return;
      }
      formRef.current?.reset();
      setPharmacieId("");
      setFichier(null);
      setSucces("Votre ordonnance a été envoyée à l'officine.");
      router.refresh();
    } catch {
      setError("Le service est momentanément indisponible.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="encart encart--large" aria-labelledby="titre-envoi-ordonnance">
      <h2 id="titre-envoi-ordonnance">Envoyer une ordonnance</h2>
      {officines.length === 0 ? (
        <p className="small muted">Aucune officine validée n&apos;est disponible pour le moment.</p>
      ) : (
        <form className="form" ref={formRef} onSubmit={onSubmit}>
          <div className="field">
            <label htmlFor="ordonnance-pharmacie">Officine destinataire *</label>
            <select
              id="ordonnance-pharmacie"
              required
              value={pharmacieId}
              onChange={e => setPharmacieId(e.target.value)}
              disabled={pending}
            >
              <option value="">Choisir une officine…</option>
              {officines.map(officine => (
                <option key={officine.id} value={officine.id}>
                  {officine.name}
                  {officine.city ? ` · ${officine.city}` : ""}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="ordonnance-fichier">Photo ou scan de l&apos;ordonnance *</label>
            <input
              id="ordonnance-fichier"
              type="file"
              required
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={e => setFichier(e.target.files?.[0] ?? null)}
              disabled={pending}
            />
            <span className="small muted">PDF, JPG ou PNG · 5 Mo maximum</span>
          </div>
          {error ? (
            <p className="alert alert--error" role="alert" aria-live="polite">
              {error}
            </p>
          ) : null}
          {succes ? (
            <p className="alert alert--info" role="status">
              {succes}
            </p>
          ) : null}
          <div className="row">
            <button className="button button--primary" type="submit" disabled={pending}>
              {pending ? "Envoi…" : "Envoyer l'ordonnance"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
