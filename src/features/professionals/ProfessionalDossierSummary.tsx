import Link from "next/link";
import {
  formatDocumentSize,
  formatProfessionalDate,
  professionalKindLabel,
  professionalStatusLabel,
  professionalStatusTone,
  type ProfessionalDossier
} from "@/features/professionals/types";

export function ProfessionalDossierSummary({ dossier }: { dossier: ProfessionalDossier }) {
  const expiresInDays = dossier.expiresInDays;
  const expiryNotice =
    typeof expiresInDays === "number" && expiresInDays >= 0 && expiresInDays <= 30;

  return (
    <section className="card stack stack--tight" aria-labelledby="dossier-pro-heading">
      <div className="row row--between">
        <h2 id="dossier-pro-heading">Dossier professionnel</h2>
        <span className={`badge ${professionalStatusTone(dossier.status)}`}>
          {professionalStatusLabel(dossier.status)}
        </span>
      </div>

      <p className="small muted">
        {professionalKindLabel(dossier.kind)}
        {dossier.displayName ? ` · ${dossier.displayName}` : ""}
      </p>

      <dl className="detail-grid">
        <dt>Numéro de licence</dt>
        <dd>{dossier.licenseNumber ?? "Non renseigné"}</dd>
        <dt>Spécialité</dt>
        <dd>{dossier.specialty ?? "Non renseignée"}</dd>
        <dt>Téléphone</dt>
        <dd>{dossier.phone ?? "Non renseigné"}</dd>
        <dt>Valable jusqu&apos;au</dt>
        <dd>{formatProfessionalDate(dossier.validUntil)}</dd>
      </dl>

      {dossier.decisionReason ? (
        <p className="alert alert--error" role="status">
          Motif de la décision : {dossier.decisionReason}
        </p>
      ) : null}

      {expiryNotice ? (
        <p className="alert alert--info" role="status">
          Votre dossier expire dans {expiresInDays} jour
          {expiresInDays > 1 ? "s" : ""}. Pensez à déposer une pièce de renouvellement.
        </p>
      ) : null}

      {Array.isArray(dossier.documents) && dossier.documents.length > 0 ? (
        <div className="stack stack--tight">
          <h3>Pièces justificatives</h3>
          <ul className="notification-list">
            {dossier.documents.map(document => (
              <li className="notification-item" key={document.id}>
                <strong>{document.fileName}</strong>
                <p className="small muted">
                  {document.kind} · {formatDocumentSize(document.sizeBytes)} · déposée le{" "}
                  {formatProfessionalDate(document.uploadedAt)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="small muted">Aucune pièce justificative déposée pour le moment.</p>
      )}

      <div className="row">
        <Link className="button button--ghost" href="/compte/dossier-professionnel">
          Gérer mon dossier et mes pièces
        </Link>
      </div>
    </section>
  );
}
