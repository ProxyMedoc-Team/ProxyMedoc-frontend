"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import {
  formatDocumentSize,
  formatProfessionalDate,
  professionalKindLabel,
  professionalStatusLabel,
  professionalStatusTone,
  type ProfessionalDossier,
  type ProfessionalKind
} from "@/features/professionals/types";
import type { ActiveSpace } from "@/lib/sessionCore";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(["application/pdf", "image/jpeg", "image/png"]);
const IMAGE_MIME_TYPES = new Set(["image/jpeg", "image/png"]);

const DOCTOR_DOC_KINDS = [
  { value: "DIPLOME_MEDECIN", label: "Diplôme de médecin (obligatoire)" },
  { value: "ATTESTATION_INSCRIPTION_ORDRE_MEDECIN", label: "Attestation d'inscription à l'ordre professionnel compétent, avec numéro d'ordre (obligatoire)" },
  { value: "JUSTIFICATIF_QUALIFICATION", label: "Justificatif de la qualification déclarée — médecin, infirmier ou chef de centre (obligatoire)" }
];
const PHARMACIST_DOC_KINDS = [
  { value: "DIPLOME_PHARMACIEN", label: "Diplôme de pharmacien (obligatoire)" },
  { value: "ATTESTATION_INSCRIPTION_ORDRE", label: "Attestation inscription Ordre des pharmaciens (obligatoire)" },
  { value: "AUTORISATION_OUVERTURE_EXPLOITATION", label: "Autorisation d'ouverture/exploitation (obligatoire)" }
];

const DAYS = [
  { key: "monday", label: "Lundi" },
  { key: "tuesday", label: "Mardi" },
  { key: "wednesday", label: "Mercredi" },
  { key: "thursday", label: "Jeudi" },
  { key: "friday", label: "Vendredi" },
  { key: "saturday", label: "Samedi" },
  { key: "sunday", label: "Dimanche" }
] as const;

type DayKey = (typeof DAYS)[number]["key"];
type DaySchedule = { closed: boolean; open: string; close: string };
type Schedule = Record<DayKey, DaySchedule>;

function defaultSchedule(): Schedule {
  return {
    monday: { closed: false, open: "08:00", close: "18:00" },
    tuesday: { closed: false, open: "08:00", close: "18:00" },
    wednesday: { closed: false, open: "08:00", close: "18:00" },
    thursday: { closed: false, open: "08:00", close: "18:00" },
    friday: { closed: false, open: "08:00", close: "18:00" },
    saturday: { closed: false, open: "08:00", close: "13:00" },
    sunday: { closed: true, open: "08:00", close: "13:00" }
  };
}

type Props = { dossier: ProfessionalDossier | null; initialKind: ProfessionalKind; activeSpace: ActiveSpace };

function detectMagicMime(bytes: Uint8Array): string | null {
  if (bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d) return "application/pdf";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return "image/png";
  return null;
}

async function encodeFile(file: File, imageOnly = false): Promise<{ contentBase64: string; contentType: string }> {
  if (file.size === 0) throw new Error("Le fichier est vide.");
  if (file.size > MAX_FILE_BYTES) throw new Error("Le fichier dépasse la limite de 5 Mo.");
  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const detected = detectMagicMime(header);
  if (!detected || !ALLOWED_MIME_TYPES.has(detected)) throw new Error("Type de fichier non autorisé : PDF, JPEG ou PNG attendu.");
  if (imageOnly && !IMAGE_MIME_TYPES.has(detected)) throw new Error("Photo invalide : JPEG ou PNG attendu.");
  const declared = (file.type || "").trim().toLowerCase();
  if (declared && declared !== detected) throw new Error("Le type déclaré ne correspond pas au contenu du fichier.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  return { contentBase64: btoa(binary), contentType: detected };
}

export function ProfessionalDossierScreen({ dossier, initialKind, activeSpace }: Props) {
  const [current, setCurrent] = useState<ProfessionalDossier | null>(dossier);
  const [kind, setKind] = useState<ProfessionalKind>(dossier?.kind === "MEDECIN" || dossier?.kind === "PHARMACIEN" ? dossier.kind : initialKind);
  const [identity, setIdentity] = useState<{ birthDate: string | null; sex: string | null; civilStatusCode: string | null } | null>(null);
  const [documentKind, setDocumentKind] = useState(kind === "PHARMACIEN" ? "DIPLOME_PHARMACIEN" : "DIPLOME_MEDECIN");
  const [file, setFile] = useState<File | null>(null);
  const [displayName, setDisplayName] = useState(dossier?.displayName ?? "");
  const [phone, setPhone] = useState(dossier?.phone ?? "");
  const [licenseNumber, setLicenseNumber] = useState(dossier?.licenseNumber ?? "");
  const [specialty, setSpecialty] = useState(dossier?.specialty ?? (kind === "PHARMACIEN" ? "Pharmacie d'officine" : "Médecine générale"));
  const [minValidUntil] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [validUntil, setValidUntil] = useState(dossier?.validUntil?.slice(0, 10) ?? "");
  // pharmacy
  const [pharmacyName, setPharmacyName] = useState("");
  const [pharmacyPhone, setPharmacyPhone] = useState("");
  const [pharmacyEmail, setPharmacyEmail] = useState("");
  const [addressLine, setAddressLine] = useState("");
  const [district, setDistrict] = useState("");
  const [city, setCity] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [onDuty, setOnDuty] = useState("false");
  const [schedule, setSchedule] = useState<Schedule>(defaultSchedule());
  const [photo1, setPhoto1] = useState<File | null>(null);
  const [photo2, setPhoto2] = useState<File | null>(null);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [submitted, setSubmitted] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (submitted) dialogRef.current?.showModal();
  }, [submitted]);

  const spaceHeaders = { "X-Active-Space": activeSpace };

  useEffect(() => {
    let cancelled = false;
    fetch("/api/app/api/patient/profile", { headers: spaceHeaders, cache: "no-store" })
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (!cancelled && data) setIdentity({ birthDate: data.birthDate ?? null, sex: data.sex ?? null, civilStatusCode: data.civilStatusCode ?? null }); })
      .catch(() => {});
    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function changeKind(next: ProfessionalKind) {
    setKind(next);
    setDocumentKind(next === "PHARMACIEN" ? "DIPLOME_PHARMACIEN" : "DIPLOME_MEDECIN");
    setSpecialty(prev => {
      if (next === "PHARMACIEN" && (!prev || prev === "Médecine générale")) return "Pharmacie d'officine";
      if (next === "MEDECIN" && (!prev || prev === "Pharmacie d'officine")) return "Médecine générale";
      return prev;
    });
  }

  async function refreshDossier(): Promise<ProfessionalDossier | null> {
    const response = await fetch("/api/app/api/professionals/me", { headers: spaceHeaders, cache: "no-store" });
    if (response.status === 404) { setCurrent(null); return null; }
    if (!response.ok) return null;
    const data = (await response.json().catch(() => null)) as ProfessionalDossier | null;
    setCurrent(data);
    return data;
  }

  async function onUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploadError(null); setSuccess(null);
    if (!file) { setUploadError("Sélectionnez une pièce justificative."); return; }
    setUploading(true);
    try {
      const encoded = await encodeFile(file, false);
      const response = await fetch("/api/app/api/professionals/me/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...spaceHeaders },
        body: JSON.stringify({ dossierKind: kind, kind: documentKind, fileName: file.name, contentType: encoded.contentType, contentBase64: encoded.contentBase64 })
      });
      const data = (await response.json().catch(() => ({}))) as { message?: string };
      if (!response.ok) { setUploadError(data.message ?? "La pièce n'a pas pu être déposée."); return; }
      setFile(null); if (fileInputRef.current) fileInputRef.current.value = "";
      await refreshDossier();
      setSuccess("Votre pièce justificative a été déposée.");
    } catch (error) { setUploadError(error instanceof Error ? error.message : "La pièce n'a pas pu être lue."); }
    finally { setUploading(false); }
  }

  function missingRequiredDocuments(docKindsList: typeof PHARMACIST_DOC_KINDS): string | null {
    const present = new Set((current?.documents ?? []).map(d => d.kind));
    const missing = docKindsList.map(k => k.value).filter(value => !present.has(value));
    return missing.length > 0 ? "Pièces obligatoires manquantes : " + missing.join(", ") + ". Déposez-les avant de soumettre." : null;
  }

  function validateDoctorForm(): string | null {
    if (!displayName.trim()) return "Le nom affiché est requis.";
    if (!phone.trim()) return "Le téléphone du médecin est requis.";
    if (!licenseNumber.trim()) return "Le numéro d'ordre/licence est requis.";
    if (!specialty.trim()) return "La qualification / spécialité est requise.";
    if (!validUntil) return "La date de validité est requise.";
    return missingRequiredDocuments(DOCTOR_DOC_KINDS);
  }

  function validatePharmacistForm(): string | null {
    if (!displayName.trim()) return "Le nom affiché est requis.";
    if (!phone.trim()) return "Le téléphone du pharmacien est requis.";
    if (!licenseNumber.trim()) return "Le numéro d'ordre/licence est requis.";
    if (!specialty.trim()) return "La spécialité est requise.";
    if (!validUntil) return "La date de validité est requise.";
    if (!pharmacyName.trim()) return "Le nom de l'officine est requis.";
    if (!pharmacyPhone.trim()) return "Le téléphone de l'officine est requis.";
    if (!pharmacyEmail.trim()) return "L'email professionnel de l'officine est requis.";
    if (!addressLine.trim()) return "L'adresse est requise.";
    if (!district.trim()) return "Le quartier est requis.";
    if (!city.trim()) return "La ville est requise.";
    if (!latitude.trim() || !longitude.trim()) return "La latitude et la longitude sont requises.";
    const lat = Number(latitude); const lng = Number(longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) return "Latitude invalide (-90 à 90).";
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) return "Longitude invalide (-180 à 180).";
    if (!photo1 || !photo2) return "Deux photos de l'officine sont requises.";
    const documentsError = missingRequiredDocuments(PHARMACIST_DOC_KINDS);
    if (documentsError) return documentsError;
    for (const day of DAYS) {
      const d = schedule[day.key];
      if (!d.closed && (!d.open || !d.close)) return `Horaires incomplets pour ${day.label}.`;
      if (!d.closed && d.open >= d.close) return `Horaire invalide pour ${day.label} (ouverture avant fermeture).`;
    }
    return null;
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null); setSuccess(null);

    if (!identity?.birthDate || !identity?.sex || !identity?.civilStatusCode) {
      setSubmitError("Complétez d'abord votre identité (date de naissance, sexe, code état civil) dans la page Profil.");
      return;
    }
    const err = kind === "PHARMACIEN" ? validatePharmacistForm() : validateDoctorForm();
    if (err) { setSubmitError(err); return; }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        kind,
        displayName: displayName.trim(),
        phone: phone.trim(),
        licenseNumber: licenseNumber.trim(),
        specialty: specialty.trim(),
        validUntil
      };
      if (kind === "PHARMACIEN") {
        const p1 = await encodeFile(photo1 as File, true);
        const p2 = await encodeFile(photo2 as File, true);
        payload.pharmacy = {
          name: pharmacyName.trim(),
          phone: pharmacyPhone.trim(),
          email: pharmacyEmail.trim(),
          addressLine: addressLine.trim(),
          district: district.trim(),
          city: city.trim(),
          latitude: Number(latitude),
          longitude: Number(longitude),
          onDuty: onDuty === "true",
          openingHours: JSON.stringify(schedule),
          photos: [
            { fileName: (photo1 as File).name, contentType: p1.contentType, contentBase64: p1.contentBase64 },
            { fileName: (photo2 as File).name, contentType: p2.contentType, contentBase64: p2.contentBase64 }
          ]
        };
      }
      const response = await fetch("/api/app/api/professionals/me/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...spaceHeaders },
        body: JSON.stringify(payload)
      });
      const data = (await response.json().catch(() => ({}))) as { message?: string; status?: string };
      if (!response.ok) { setSubmitError(data.message ?? "Le dossier n'a pas pu être soumis."); return; }
      const updated = await refreshDossier();
      setSuccess(updated?.status === "EN_ATTENTE" || data.status === "EN_ATTENTE" ? "Votre dossier a été soumis et est en attente de validation." : "Votre dossier a été soumis.");
      setSubmitted(true);
    } catch (e) { setSubmitError(e instanceof Error ? e.message : "Service momentanément injoignable."); }
    finally { setSubmitting(false); }
  }

  const expiresInDays = current?.expiresInDays ?? null;
  const expiryNotice = typeof expiresInDays === "number" && expiresInDays >= 0 && expiresInDays <= 30;
  const identityOk = Boolean(identity?.birthDate && identity?.sex && identity?.civilStatusCode);
  const docKinds = kind === "PHARMACIEN" ? PHARMACIST_DOC_KINDS : DOCTOR_DOC_KINDS;

  return (
    <div className="stack">
      {current ? (
        <section className="card stack stack--tight" aria-labelledby="dossier-status-heading">
          <div className="row row--between">
            <h2 id="dossier-status-heading">Statut du dossier</h2>
            <span className={`badge ${professionalStatusTone(current.status)}`}>{professionalStatusLabel(current.status)}</span>
          </div>
          <dl className="detail-grid">
            <dt>Type</dt><dd>{professionalKindLabel(current.kind)}</dd>
            <dt>Nom affiché</dt><dd>{current.displayName ?? "Non renseigné"}</dd>
            <dt>Numéro de licence</dt><dd>{current.licenseNumber ?? "Non renseigné"}</dd>
            <dt>Spécialité</dt><dd>{current.specialty ?? "Non renseignée"}</dd>
            <dt>Téléphone</dt><dd>{current.phone ?? "Non renseigné"}</dd>
            <dt>Valable jusqu&apos;au</dt><dd>{formatProfessionalDate(current.validUntil)}</dd>
            {current.pharmacyId ? <><dt>Officine liée</dt><dd className="mono">{current.pharmacyId}</dd></> : null}
          </dl>
          {current.decisionReason ? <p className="alert alert--error" role="status">Motif de la décision : {current.decisionReason}</p> : null}
          {expiryNotice ? <p className="alert alert--info" role="status">Votre dossier expire dans {expiresInDays} jour{expiresInDays! > 1 ? "s" : ""}.</p> : null}
        </section>
      ) : null}

      {success ? <p className="alert alert--info" role="status">{success}</p> : null}
      {!identityOk ? (
        <p className="alert alert--error" role="alert">
          Avant de soumettre un dossier professionnel, complétez votre identité dans <a href="/compte/profil">Profil</a> (date de naissance, sexe, code état civil). Ces champs sont obligatoires (alignement Kernel/O34) ; aucune pièce d&apos;identité supplémentaire n&apos;est demandée.
        </p>
      ) : null}

      <section className="card stack" aria-labelledby="pieces-heading">
        <div className="stack stack--tight">
          <h2 id="pieces-heading">Pièces justificatives</h2>
          <p className="small muted">PDF, JPEG ou PNG · 5 Mo maximum par fichier. Le type réel du fichier est contrôlé côté serveur. Aucune pièce d&apos;identité supplémentaire n&apos;est demandée.</p>
          <p className="small muted">
            {kind === "PHARMACIEN"
              ? "Obligatoires : diplôme de pharmacien, attestation d’inscription à l’Ordre National des Pharmaciens du Cameroun (avec numéro d’ordre), autorisation d’ouverture/exploitation (MINSANTE)."
              : "Obligatoires : diplôme de médecin, attestation d’inscription à l’ordre professionnel compétent (avec numéro d’ordre), justificatif de la qualification déclarée (médecin, infirmier ou chef de centre)."}
          </p>
        </div>
        {Array.isArray(current?.documents) && current.documents.length > 0 ? (
          <ul className="notification-list">
            {current.documents.map(document => (
              <li className="notification-item" key={document.id}>
                <strong>{document.fileName}</strong>
                <p className="small muted">{document.kind} · {formatDocumentSize(document.sizeBytes)} · déposée le {formatProfessionalDate(document.uploadedAt)}</p>
              </li>
            ))}
          </ul>
        ) : <div className="empty">Aucune pièce déposée pour le moment.</div>}

        <form className="form" onSubmit={onUpload}>
          <div className="field">
            <label htmlFor="kind">Type de dossier</label>
            <select id="kind" value={kind} onChange={e => changeKind(e.target.value as ProfessionalKind)}>
              <option value="PHARMACIEN">Pharmacien responsable + officine</option>
              <option value="MEDECIN">Médecin</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="document-kind">Nature de la pièce</label>
            <select id="document-kind" value={documentKind} onChange={event => setDocumentKind(event.target.value)}>
              {docKinds.map(option => <option value={option.value} key={option.value}>{option.label}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="document-file">Fichier justificatif</label>
            <input ref={fileInputRef} id="document-file" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={event => { setFile(event.target.files?.[0] ?? null); setUploadError(null); }} />
          </div>
          {uploadError ? <p className="alert alert--error" role="alert">{uploadError}</p> : null}
          <div className="row"><button className="button button--ghost" type="submit" disabled={uploading}>{uploading ? "Dépôt en cours..." : "Déposer la pièce"}</button></div>
        </form>
      </section>

      <section className="card stack" aria-labelledby="submit-heading">
        <div className="stack stack--tight">
          <h2 id="submit-heading">{kind === "PHARMACIEN" ? "Soumettre le dossier pharmacien + officine" : "Soumettre le dossier médecin"}</h2>
          <p className="small muted">Tous les champs sont obligatoires. Le contrôle d’éligibilité est effectué côté serveur.</p>
        </div>
        <form className="form" onSubmit={onSubmit}>
          <div className="field"><label htmlFor="displayName">Nom affiché *</label><input id="displayName" required value={displayName} onChange={e => setDisplayName(e.target.value)} maxLength={160} /></div>
          <div className="field"><label htmlFor="phone">Téléphone *</label><input id="phone" required value={phone} onChange={e => setPhone(e.target.value)} maxLength={32} /></div>
          <div className="field"><label htmlFor="licenseNumber">Numéro d&apos;ordre / licence *</label><input id="licenseNumber" required value={licenseNumber} onChange={e => setLicenseNumber(e.target.value)} maxLength={80} /></div>
          <div className="field">
            <label htmlFor="specialty">Spécialité *</label>
            <input id="specialty" required value={specialty} onChange={e => setSpecialty(e.target.value)} maxLength={120} placeholder={kind === "PHARMACIEN" ? "Pharmacie d'officine" : "Ex: Médecine générale"} />
            {kind === "PHARMACIEN" ? <p className="small muted">Pour un pharmacien, indiquez par ex. « Pharmacie d&apos;officine ».</p> : null}
          </div>
          <div className="field"><label htmlFor="validUntil">Date de validité du dossier *</label><input id="validUntil" type="date" required min={minValidUntil} value={validUntil} onChange={e => setValidUntil(e.target.value)} /></div>

          {kind === "PHARMACIEN" ? (
            <>
              <hr />
              <h3>Informations de l&apos;officine (obligatoires)</h3>
              <div className="field"><label htmlFor="pharmacyName">Nom de l&apos;officine *</label><input id="pharmacyName" required value={pharmacyName} onChange={e => setPharmacyName(e.target.value)} /></div>
              <div className="field"><label htmlFor="pharmacyPhone">Téléphone officine *</label><input id="pharmacyPhone" required value={pharmacyPhone} onChange={e => setPharmacyPhone(e.target.value)} /></div>
              <div className="field"><label htmlFor="pharmacyEmail">Email professionnel officine *</label><input id="pharmacyEmail" type="email" required value={pharmacyEmail} onChange={e => setPharmacyEmail(e.target.value)} /></div>
              <div className="field"><label htmlFor="addressLine">Adresse *</label><input id="addressLine" required value={addressLine} onChange={e => setAddressLine(e.target.value)} /></div>
              <div className="field"><label htmlFor="district">Quartier *</label><input id="district" required value={district} onChange={e => setDistrict(e.target.value)} /></div>
              <div className="field"><label htmlFor="city">Ville *</label><input id="city" required value={city} onChange={e => setCity(e.target.value)} /></div>
              <div className="field"><label htmlFor="latitude">Latitude *</label><input id="latitude" required type="number" step="any" min={-90} max={90} value={latitude} onChange={e => setLatitude(e.target.value)} /></div>
              <div className="field"><label htmlFor="longitude">Longitude *</label><input id="longitude" required type="number" step="any" min={-180} max={180} value={longitude} onChange={e => setLongitude(e.target.value)} /></div>
              <div className="field">
                <label htmlFor="onDuty">Statut de garde *</label>
                <select id="onDuty" value={onDuty} onChange={e => setOnDuty(e.target.value)}>
                  <option value="false">Non (pas de garde)</option>
                  <option value="true">Oui (de garde)</option>
                </select>
              </div>
              <div className="stack stack--tight">
                <h4>Horaires (7 jours) *</h4>
                {DAYS.map(day => {
                  const d = schedule[day.key];
                  return (
                    <div className="row" key={day.key} style={{gap:8, alignItems:'center', flexWrap:'wrap'}}>
                      <label style={{minWidth:90}}>{day.label}</label>
                      <label className="small"><input type="checkbox" checked={d.closed} onChange={e => setSchedule(s => ({...s, [day.key]: {...s[day.key], closed: e.target.checked}}))} /> Fermé</label>
                      {!d.closed ? (<>
                        <input type="time" required value={d.open} onChange={e => setSchedule(s => ({...s, [day.key]: {...s[day.key], open: e.target.value}}))} />
                        <span>à</span>
                        <input type="time" required value={d.close} onChange={e => setSchedule(s => ({...s, [day.key]: {...s[day.key], close: e.target.value}}))} />
                      </>) : <span className="small muted">Fermé</span>}
                    </div>
                  );
                })}
              </div>
              <div className="field"><label htmlFor="photo1">Photo officine 1 (JPEG/PNG) *</label><input id="photo1" type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" required onChange={e => setPhoto1(e.target.files?.[0] ?? null)} /></div>
              <div className="field"><label htmlFor="photo2">Photo officine 2 (JPEG/PNG) *</label><input id="photo2" type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" required onChange={e => setPhoto2(e.target.files?.[0] ?? null)} /></div>
            </>
          ) : null}

            {submitError ? <p className="alert alert--error" role="alert">{submitError}</p> : null}
          <div className="row">
            <button className="button" type="submit" disabled={submitting || !identityOk}>
              {submitting ? "Soumission..." : "Soumettre mon dossier"}
            </button>
          </div>
        </form>
      </section>

      {submitted ? (
        <dialog
          ref={dialogRef}
          className="card dialog stack"
          aria-labelledby="submitted-title"
          aria-describedby="submitted-text"
          onClose={() => setSubmitted(false)}
        >
          <h2 id="submitted-title">Demande envoyée</h2>
          <p id="submitted-text">
            Votre dossier a bien été transmis. L&apos;équipe Proxymedoc va le vérifier ; vous pouvez
            suivre son statut sur cette page.
          </p>
          <div className="row">
            <Link className="button" href="/compte">Retour au tableau de bord</Link>
            <button className="button button--ghost" type="button" onClick={() => dialogRef.current?.close()}>
              Voir mon dossier
            </button>
          </div>
        </dialog>
      ) : null}
    </div>
  );
}
