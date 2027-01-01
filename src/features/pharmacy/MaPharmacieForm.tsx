"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { messageErreur, type MaPharmacie } from "@/lib/proxymedoc/mapping";

export function MaPharmacieForm({ pharmacy }: { pharmacy: MaPharmacie }) {
  const router = useRouter();
  const [nom, setNom] = useState(pharmacy.nom);
  const [rue, setRue] = useState(pharmacy.rue ?? "");
  const [quartier, setQuartier] = useState(pharmacy.quartier ?? "");
  const [ville, setVille] = useState(pharmacy.ville ?? "");
  const [pointRepere, setPointRepere] = useState(pharmacy.pointRepere ?? "");
  const [adresse, setAdresse] = useState(pharmacy.adresse ?? "");
  const [telephone, setTelephone] = useState(pharmacy.telephone ?? "");
  const [contact, setContact] = useState(pharmacy.contact ?? "");
  const [numeroLicence, setNumeroLicence] = useState(pharmacy.numeroLicence ?? "");
  const [horaires, setHoraires] = useState(pharmacy.horairesTexte ?? "");
  const [latitude, setLatitude] = useState(pharmacy.latitude != null ? String(pharmacy.latitude) : "");
  const [longitude, setLongitude] = useState(pharmacy.longitude != null ? String(pharmacy.longitude) : "");
  const [estDeGarde, setEstDeGarde] = useState(pharmacy.estDeGarde);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    setOk(false);
    try {
      const body: Record<string, unknown> = {
        nom: nom.trim(),
        rue: rue.trim() || null,
        quartier: quartier.trim() || null,
        ville: ville.trim() || null,
        pointRepere: pointRepere.trim() || null,
        adresse: adresse.trim() || null,
        telephone: telephone.trim() || null,
        contact: contact.trim() || null,
        numeroLicence: numeroLicence.trim() || null,
        horaires: horaires.trim() || null,
        estDeGarde
      };
      if (latitude.trim()) body.latitude = Number(latitude);
      if (longitude.trim()) body.longitude = Number(longitude);
      const res = await fetch("/api/app/api/pharmacies/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-Active-Space": "OFFICINE" },
        body: JSON.stringify(body)
      });
      const data = (await res.json().catch(() => ({}))) as unknown;
      if (!res.ok) {
        setError(res.status === 403 ? "Action non autorisée." : messageErreur(data, "La mise à jour a échoué."));
        return;
      }
      setOk(true);
      router.refresh();
    } catch {
      setError("Service momentanément indisponible.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="field">
        <label htmlFor="ph-nom">Nom de l’officine</label>
        <input id="ph-nom" value={nom} onChange={e => setNom(e.target.value)} maxLength={200} required />
      </div>
      <div className="row">
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor="ph-ville">Ville</label>
          <input id="ph-ville" value={ville} onChange={e => setVille(e.target.value)} maxLength={150} />
        </div>
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor="ph-quartier">Quartier</label>
          <input id="ph-quartier" value={quartier} onChange={e => setQuartier(e.target.value)} maxLength={150} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="ph-rue">Rue</label>
        <input id="ph-rue" value={rue} onChange={e => setRue(e.target.value)} maxLength={255} />
      </div>
      <div className="field">
        <label htmlFor="ph-repere">Point de repère</label>
        <input id="ph-repere" value={pointRepere} onChange={e => setPointRepere(e.target.value)} maxLength={255} />
      </div>
      <div className="field">
        <label htmlFor="ph-adresse">Adresse (complément)</label>
        <input id="ph-adresse" value={adresse} onChange={e => setAdresse(e.target.value)} maxLength={1000} />
      </div>
      <div className="row">
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor="ph-tel">Téléphone</label>
          <input id="ph-tel" value={telephone} onChange={e => setTelephone(e.target.value)} maxLength={50} />
        </div>
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor="ph-contact">Contact</label>
          <input id="ph-contact" value={contact} onChange={e => setContact(e.target.value)} maxLength={255} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="ph-licence">Numéro de licence</label>
        <input id="ph-licence" value={numeroLicence} onChange={e => setNumeroLicence(e.target.value)} maxLength={100} />
      </div>
      <div className="field">
        <label htmlFor="ph-horaires">Horaires (texte libre)</label>
        <input id="ph-horaires" value={horaires} onChange={e => setHoraires(e.target.value)} maxLength={1000} placeholder="Ex: Lun-Sam 08:00-20:00" />
      </div>
      <div className="row">
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor="ph-lat">Latitude</label>
          <input id="ph-lat" type="number" step="any" value={latitude} onChange={e => setLatitude(e.target.value)} />
        </div>
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor="ph-lon">Longitude</label>
          <input id="ph-lon" type="number" step="any" value={longitude} onChange={e => setLongitude(e.target.value)} />
        </div>
      </div>
      <label className="small" style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <input type="checkbox" checked={estDeGarde} onChange={e => setEstDeGarde(e.target.checked)} />
        Officine de garde
      </label>
      {error ? <p className="alert alert--error" role="alert">{error}</p> : null}
      {ok ? <p className="alert alert--success" role="status">Informations enregistrées.</p> : null}
      <div className="row">
        <button className="button button--primary" type="submit" disabled={pending}>{pending ? "Enregistrement…" : "Enregistrer"}</button>
      </div>
    </form>
  );
}
