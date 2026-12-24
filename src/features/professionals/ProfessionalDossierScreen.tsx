"use client";

import { useRef, useState } from "react";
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

const DOCUMENT_KINDS = [
  { value: "JUSTIFICATIF", label: "Justificatif professionnel" },
  { value: "DIPLOME", label: "Diplôme" },
  { value: "LICENCE", label: "Licence ou autorisation d'exercice" },
  { value: "IDENTITE", label: "Pièce d'identité" },
  { value: "AUTRE", label: "Autre pièce" }
];

type Props = {
  dossier: ProfessionalDossier | null;
  initialKind: ProfessionalKind;
  activeSpace: ActiveSpace;
};

function detectMagicMime(bytes: Uint8Array): string | null {
  if (bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d) {
    return "application/pdf";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  return null;
}

async function encodeFile(file: File): Promise<{ contentBase64: string; contentType: string }> {
  if (file.size === 0) throw new Error("Le fichier est vide.");
  if (file.size > MAX_FILE_BYTES) throw new Error("Le fichier dépasse la limite de 5 Mo.");

  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const detected = detectMagicMime(header);
  if (!detected || !ALLOWED_MIME_TYPES.has(detected)) {
    throw new Error("Type de fichier non autorisé : PDF, JPEG ou PNG attendu.");
  }
  const declared = (file.type || "").trim().toLowerCase();
  if (declared && declared !== detected) {
    throw new Error("Le type déclaré ne correspond pas au contenu du fichier.");
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return { contentBase64: btoa(binary), contentType: detected };
}

function canSubmit(status: string | undefined): boolean {
  return !status || status === "REFUSE" || status === "EXPIRE";
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function ProfessionalDossierScreen({ dossier, initialKind, activeSpace }: Props) {
  const [current, setCurrent] = useState<ProfessionalDossier | null>(dossier);
  const [kind, setKind] = useState<ProfessionalKind>(
    dossier?.kind === "MEDECIN" || dossier?.kind === "PHARMACIEN"
      ? dossier.kind
      : initialKind
  );
  const [documentKind, setDocumentKind] = useState("JUSTIFICATIF");
  const [file, setFile] = useState<File | null>(null);
  const [displayName, setDisplayName] = useState(dossier?.displayName ?? "");
  const [phone, setPhone] = useState(dossier?.phone ?? "");
  const [licenseNumber, setLicenseNumber] = useState(dossier?.licenseNumber ?? "");
  const [specialty, setSpecialty] = useState(dossier?.specialty ?? "");
  const [validUntil, setValidUntil] = useState(dossier?.validUntil?.slice(0, 10) ?? "");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const spaceHeaders = { "X-Active-Space": activeSpace };

  async function refreshDossier(): Promise<ProfessionalDossier | null> {
    const response = await fetch("/api/app/api/professionals/me", {
      headers: spaceHeaders,
      cache: "no-store"
    });
    if (response.status === 404) {
      setCurrent(null);
      return null;
    }
    if (!response.ok) return null;
    const data = (await response.json().catch(() => null)) as ProfessionalDossier | null;
    setCurrent(data);
    return data;
  }

  async function onUpload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploadError(null);
    setSuccess(null);
    if (!file) {
      setUploadError("Sélectionnez une pièce justificative.");
      return;
    }

    setUploading(true);
    try {
      const encoded = await encodeFile(file);
      const response = await fetch("/api/app/api/professionals/me/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...spaceHeaders },
        body: JSON.stringify({
          kind: documentKind,
          fileName: file.name,
          contentType: encoded.contentType,
          contentBase64: encoded.contentBase64
        })
      });
      const data = (await response.json().catch(() => ({}))) as { message?: string };
      if (!response.ok) {
        setUploadError(data.message ?? "La pièce n'a pas pu être déposée.");
        return;
      }
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await refreshDossier();
      setSuccess("Votre pièce justificative a été déposée.");
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "La pièce n'a pas pu être lue."
      );
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    setSuccess(null);
    if (!validUntil) {
      setSubmitError("Indiquez la date de validité de votre dossier.");
      return;
    }
    if (!current?.documents?.length) {
      setSubmitError("Déposez au moins une pièce justificative avant de soumettre votre dossier.");
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, string> = { kind, validUntil };
      for (const [key, value] of Object.entries({
        displayName,
        phone,
        licenseNumber,
        specialty
      })) {
        if (value.trim()) payload[key] = value.trim();
      }
      const response = await fetch("/api/app/api/professionals/me/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...spaceHeaders },
        body: JSON.stringify(payload)
      });
      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
        status?: string;
      };
      if (!response.ok) {
        setSubmitError(data.message ?? "Le dossier n'a pas pu être soumis.");
        return;
      }
      const updated = await refreshDossier();
      setSuccess(
        updated?.status === "EN_ATTENTE" || data.status === "EN_ATTENTE"
          ? "Votre dossier a été soumis et est en attente de validation."
          : "Votre dossier a été soumis."
      );
    } catch {
      setSubmitError("Le service est momentanément injoignable. Réessayez dans un instant.");
    } finally {
      setSubmitting(false);
    }
  }

  const expiresInDays = current?.expiresInDays ?? null;
  const expiryNotice =
    typeof expiresInDays === "number" && expiresInDays >= 0 && expiresInDays <= 30;

  return (
    <div className="stack">
      {current ? (
        <section className="card stack stack--tight" aria-labelledby="dossier-status-heading">
          <div className="row row--between">
            <h2 id="dossier-status-heading">Statut du dossier</h2>
            <span className={`badge ${professionalStatusTone(current.status)}`}>
              {professionalStatusLabel(current.status)}
            </span>
          </div>
          <dl className="detail-grid">
            <dt>Type</dt>
            <dd>{professionalKindLabel(current.kind)}</dd>
            <dt>Nom affiché</dt>
            <dd>{current.displayName ?? "Non renseigné"}</dd>
            <dt>Numéro de licence</dt>
            <dd>{current.licenseNumber ?? "Non renseigné"}</dd>
            <dt>Spécialité</dt>
            <dd>{current.specialty ?? "Non renseignée"}</dd>
            <dt>Téléphone</dt>
            <dd>{current.phone ?? "Non renseigné"}</dd>
            <dt>Valable jusqu&apos;au</dt>
            <dd>{formatProfessionalDate(current.validUntil)}</dd>
          </dl>
          {current.decisionReason ? (
            <p className="alert alert--error" role="status">
              Motif de la décision : {current.decisionReason}
            </p>
          ) : null}
          {expiryNotice ? (
            <p className="alert alert--info" role="status">
              Votre dossier expire dans {expiresInDays} jour
              {expiresInDays > 1 ? "s" : ""}. Déposez une pièce de renouvellement sans
              attendre l&apos;échéance.
            </p>
          ) : null}
        </section>
      ) : (
        <section className="card stack stack--tight">
          <h2>Aucun dossier professionnel</h2>
          <p className="small muted">
            Choisissez votre profession, déposez une pièce justificative puis soumettez votre
            dossier pour validation.
          </p>
        </section>
      )}

      {success ? (
        <p className="alert alert--info" role="status">
          {success}
        </p>
      ) : null}

      <section className="card stack" aria-labelledby="pieces-heading">
        <div className="stack stack--tight">
          <h2 id="pieces-heading">Pièces justificatives</h2>
          <p className="small muted">
            PDF, JPEG ou PNG · 5 Mo maximum. Le type réel du fichier est contrôlé côté serveur.
          </p>
        </div>

        {Array.isArray(current?.documents) && current.documents.length > 0 ? (
          <ul className="notification-list">
            {current.documents.map(document => (
              <li className="notification-item" key={document.id}>
                <strong>{document.fileName}</strong>
                <p className="small muted">
                  {document.kind} · {formatDocumentSize(document.sizeBytes)} · déposée le{" "}
                  {formatProfessionalDate(document.uploadedAt)}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty">Aucune pièce déposée pour le moment.</div>
        )}

        <form className="form" onSubmit={onUpload}>
          <div className="field">
            <label htmlFor="document-kind">Nature de la pièce</label>
            <select
              id="document-kind"
              value={documentKind}
              onChange={event => setDocumentKind(event.target.value)}
            >
              {DOCUMENT_KINDS.map(option => (
                <option value={option.value} key={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="document-file">Fichier justificatif</label>
            <input
              ref={fileInputRef}
              id="document-file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={event => {
                setFile(event.target.files?.[0] ?? null);
                setUploadError(null);
              }}
            />
            <span className="field__hint">PDF, JPEG ou PNG · 5 Mo maximum</span>
          </div>
          {uploadError ? (
            <p className="alert alert--error" role="alert">
              {uploadError}
            </p>
          ) : null}
          <div>
            <button
              className="button button--ghost"
              type="submit"
              disabled={!file || uploading || current?.status === "SUSPENDU"}
            >
              {uploading ? "Dépôt en cours…" : "Déposer la pièce"}
            </button>
          </div>
        </form>
      </section>

      {canSubmit(current?.status) ? (
        <section className="card stack" aria-labelledby="submit-heading">
          <div className="stack stack--tight">
            <h2 id="submit-heading">Soumettre mon dossier</h2>
            <p className="small muted">
              Aucune donnée clinique n&apos;est demandée. Votre dossier sera vérifié avant
              l&apos;activation de l&apos;espace correspondant.
            </p>
          </div>

          <form className="form" onSubmit={onSubmit}>
            <fieldset className="choice-group">
              <legend className="choice-group__legend">Je souhaite devenir</legend>
              <div className="row">
                <label className="chip choice-group__option">
                  <input
                    type="radio"
                    name="professional-kind"
                    value="MEDECIN"
                    checked={kind === "MEDECIN"}
                    disabled={Boolean(current && current.kind !== "MEDECIN")}
                    onChange={() => setKind("MEDECIN")}
                  />
                  Médecin
                </label>
                <label className="chip choice-group__option">
                  <input
                    type="radio"
                    name="professional-kind"
                    value="PHARMACIEN"
                    checked={kind === "PHARMACIEN"}
                    disabled={Boolean(current && current.kind !== "PHARMACIEN")}
                    onChange={() => setKind("PHARMACIEN")}
                  />
                  Pharmacien
                </label>
              </div>
            </fieldset>

            <div className="field">
              <label htmlFor="professional-name">Nom affiché (facultatif)</label>
              <input
                id="professional-name"
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={event => setDisplayName(event.target.value)}
                placeholder="Ex. Dr Chantal Ewane"
              />
            </div>
            <div className="field">
              <label htmlFor="professional-phone">Téléphone (facultatif)</label>
              <input
                id="professional-phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={event => setPhone(event.target.value)}
                placeholder="+237 6XX XX XX XX"
              />
            </div>
            <div className="field">
              <label htmlFor="professional-license">Numéro de licence ou d&apos;ordre (facultatif)</label>
              <input
                id="professional-license"
                type="text"
                value={licenseNumber}
                onChange={event => setLicenseNumber(event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="professional-specialty">Spécialité (facultatif)</label>
              <input
                id="professional-specialty"
                type="text"
                value={specialty}
                onChange={event => setSpecialty(event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="professional-valid-until">Date de validité du dossier</label>
              <input
                id="professional-valid-until"
                type="date"
                required
                min={todayIso()}
                value={validUntil}
                onChange={event => setValidUntil(event.target.value)}
              />
              <span className="field__hint">
                La validité est contrôlée côté serveur ; un dossier expiré bloque l&apos;accès à
                l&apos;espace.
              </span>
            </div>

            {submitError ? (
              <p className="alert alert--error" role="alert">
                {submitError}
              </p>
            ) : null}

            <div>
              <button
                className="button button--primary"
                type="submit"
                disabled={submitting || !current?.documents?.length}
              >
                {submitting ? "Soumission…" : "Soumettre mon dossier"}
              </button>
            </div>
            {!current?.documents?.length ? (
              <p className="small muted">
                Déposez au moins une pièce justificative pour activer la soumission.
              </p>
            ) : null}
          </form>
        </section>
      ) : null}
    </div>
  );
}
