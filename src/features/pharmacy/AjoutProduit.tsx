"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { messageErreur } from "@/lib/proxymedoc/mapping";

const FORMES = ["Comprimé", "Gélule", "Sirop", "Suspension buvable", "Pommade", "Crème", "Injectable", "Collyre", "Suppositoire", "Sachet"];
const UNITES = ["boîte", "flacon", "tube", "plaquette", "ampoule", "sachet"];

/** Nouvelle offre du catalogue de l'officine : POST /api/officine/offres. */
export function AjoutProduit({ ouvertParDefaut = false }: { ouvertParDefaut?: boolean }) {
  const router = useRouter();
  const [ouvert, setOuvert] = useState(ouvertParDefaut);
  const [denomination, setDenomination] = useState("");
  const [dosage, setDosage] = useState("");
  const [forme, setForme] = useState("");
  const [categorie, setCategorie] = useState("");
  const [prix, setPrix] = useState("");
  const [uniteVente, setUniteVente] = useState("boîte");
  const [quantite, setQuantite] = useState("");
  const [seuil, setSeuil] = useState("5");
  const [ordonnance, setOrdonnance] = useState(false);
  const [publiee, setPubliee] = useState(true);
  const [description, setDescription] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [succes, setSucces] = useState<string | null>(null);

  function reinitialiser() {
    setDenomination("");
    setDosage("");
    setForme("");
    setCategorie("");
    setPrix("");
    setQuantite("");
    setDescription("");
    setOrdonnance(false);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSucces(null);
    const valeurPrix = Number(prix);
    const valeurQuantite = quantite.trim() ? Number(quantite) : 0;
    const valeurSeuil = seuil.trim() ? Number(seuil) : null;
    if (!denomination.trim()) return setError("La dénomination du médicament est requise.");
    if (!Number.isInteger(valeurPrix) || valeurPrix < 0) return setError("Le prix doit être un nombre entier de FCFA.");
    if (!Number.isInteger(valeurQuantite) || valeurQuantite < 0) return setError("La quantité initiale doit être un entier positif ou nul.");
    if (valeurSeuil !== null && (!Number.isInteger(valeurSeuil) || valeurSeuil < 0)) {
      return setError("Le seuil d'alerte doit être un entier positif ou nul.");
    }

    setPending(true);
    try {
      const response = await fetch("/api/app/api/officine/offres", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Active-Space": "OFFICINE" },
        body: JSON.stringify({
          denomination: denomination.trim(),
          dosage: dosage.trim() || null,
          formeGalenique: forme.trim() || null,
          categorie: categorie.trim() || null,
          description: description.trim() || null,
          exigeOrdonnance: ordonnance,
          prix: valeurPrix,
          uniteVente: uniteVente.trim() || null,
          quantiteInitiale: valeurQuantite,
          seuilAlerte: valeurSeuil,
          publiee,
          delivrable: true
        })
      });
      const data = (await response.json().catch(() => ({}))) as unknown;
      if (!response.ok) {
        setError(messageErreur(data, "Le produit n'a pas pu être ajouté."));
        return;
      }
      setSucces(`« ${denomination.trim()} » a été ajouté au stock.`);
      reinitialiser();
      router.refresh();
    } catch {
      setError("Le service est momentanément indisponible.");
    } finally {
      setPending(false);
    }
  }

  if (!ouvert) {
    return (
      <button className="button button--ink" type="button" onClick={() => setOuvert(true)}>
        + Ajouter un produit
      </button>
    );
  }

  return (
    <section className="encart encart--large ajout-produit" aria-labelledby="titre-ajout">
      <div className="row row--between">
        <h2 id="titre-ajout">Ajouter un produit</h2>
        <button className="button button--ghost" type="button" onClick={() => setOuvert(false)} disabled={pending}>
          Fermer
        </button>
      </div>
      <form className="ajout-produit__grille" onSubmit={onSubmit}>
        <div className="field ajout-produit__large">
          <label htmlFor="ap-denomination">Dénomination *</label>
          <input id="ap-denomination" required maxLength={150} placeholder="Ex. Paracétamol" value={denomination}
            onChange={e => setDenomination(e.target.value)} autoFocus />
        </div>
        <div className="field">
          <label htmlFor="ap-dosage">Dosage</label>
          <input id="ap-dosage" maxLength={50} placeholder="Ex. 500 mg" value={dosage} onChange={e => setDosage(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="ap-forme">Forme</label>
          <input id="ap-forme" list="ap-formes" maxLength={60} placeholder="Ex. Comprimé" value={forme} onChange={e => setForme(e.target.value)} />
          <datalist id="ap-formes">
            {FORMES.map(f => <option key={f} value={f} />)}
          </datalist>
        </div>
        <div className="field">
          <label htmlFor="ap-categorie">Catégorie</label>
          <input id="ap-categorie" maxLength={80} placeholder="Ex. Antalgique" value={categorie} onChange={e => setCategorie(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="ap-prix">Prix (FCFA) *</label>
          <input id="ap-prix" type="number" min="0" step="1" inputMode="numeric" required value={prix} onChange={e => setPrix(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="ap-unite">Vendu à la</label>
          <input id="ap-unite" list="ap-unites" maxLength={30} value={uniteVente} onChange={e => setUniteVente(e.target.value)} />
          <datalist id="ap-unites">
            {UNITES.map(u => <option key={u} value={u} />)}
          </datalist>
        </div>
        <div className="field">
          <label htmlFor="ap-quantite">Quantité en stock</label>
          <input id="ap-quantite" type="number" min="0" step="1" inputMode="numeric" placeholder="0" value={quantite} onChange={e => setQuantite(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="ap-seuil">Seuil d&apos;alerte</label>
          <input id="ap-seuil" type="number" min="0" step="1" inputMode="numeric" value={seuil} onChange={e => setSeuil(e.target.value)} />
        </div>
        <div className="field ajout-produit__large">
          <label htmlFor="ap-description">Description (facultatif)</label>
          <input id="ap-description" maxLength={300} value={description} onChange={e => setDescription(e.target.value)} />
        </div>
        <label className="ajout-produit__case">
          <input type="checkbox" checked={ordonnance} onChange={e => setOrdonnance(e.target.checked)} />
          Ordonnance requise
        </label>
        <label className="ajout-produit__case">
          <input type="checkbox" checked={publiee} onChange={e => setPubliee(e.target.checked)} />
          Visible dans la recherche des patients
        </label>
        {error ? <p className="alert alert--error ajout-produit__large" role="alert">{error}</p> : null}
        {succes ? <p className="alert alert--info ajout-produit__large" role="status">{succes}</p> : null}
        <div className="row ajout-produit__large">
          <button className="button button--primary" type="submit" disabled={pending}>
            {pending ? "Ajout…" : "Ajouter au stock"}
          </button>
        </div>
      </form>
    </section>
  );
}
