"use client";

import { useEffect, useState } from "react";
import { formatProfessionalDate, professionalKindLabel, professionalStatusLabel } from "@/features/professionals/types";

type Dossier = {
  id: string;
  actorId: string;
  kind: string;
  status: string;
  displayName: string | null;
  phone: string | null;
  licenseNumber: string | null;
  specialty: string | null;
  validUntil: string | null;
  pharmacyId: string | null;
  decisionReason: string | null;
  documents?: Array<{ id: string; kind: string; fileName: string; contentType: string; sizeBytes: number; uploadedAt: string }>;
};

async function api(path: string, init?: RequestInit) {
  const res = await fetch(path, { ...init, headers: { "X-Active-Space": "PLATEFORME", "Content-Type": "application/json", ...(init?.headers || {}) } });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export function ProfessionalReviewPanel() {
  const [items, setItems] = useState<Dossier[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [validUntil, setValidUntil] = useState<Record<string, string>>({});

  async function load() {
    setLoading(true); setError(null);
    const r = await api("/api/app/api/professionals/review");
    if (!r.ok) { setError(r.status === 403 ? "Accès refusé : rôle ADMINISTRATEUR requis (sera configuré plus tard)." : (r.data?.message ?? "Impossible de charger les dossiers.")); setItems([]); }
    else setItems(Array.isArray(r.data) ? r.data : []);
    setLoading(false);
  }

  useEffect(() => {
    let cancelled = false;
    async function initialLoad() {
      const r = await api("/api/app/api/professionals/review");
      if (cancelled) return;
      if (!r.ok) {
        setError(r.status === 403
          ? "Accès refusé : rôle ADMINISTRATEUR requis (sera configuré plus tard)."
          : (r.data?.message ?? "Impossible de charger les dossiers."));
        setItems([]);
      } else {
        setItems(Array.isArray(r.data) ? r.data : []);
      }
      setLoading(false);
    }
    void initialLoad();
    return () => { cancelled = true; };
  }, []);

  async function decide(id: string, decision: "VALIDE" | "REFUSE") {
    setBusyId(id); setError(null);
    const body: Record<string, string> = { decision };
    if (decision === "REFUSE") body.reason = reasons[id] || "";
    if (decision === "VALIDE") body.validUntil = validUntil[id] || "";
    const r = await api(`/api/app/api/professionals/review/${id}/decision`, { method: "POST", body: JSON.stringify(body) });
    if (!r.ok) setError(r.data?.message ?? "Décision impossible.");
    else await load();
    setBusyId(null);
  }

  return (
    <section className="card stack" aria-labelledby="review-heading">
      <div className="row row--between">
        <div className="stack stack--tight">
          <h2 id="review-heading">Validation des dossiers professionnels</h2>
          <p className="small muted">UI minimale : dossiers en attente, validation/refus (admin uniquement).</p>
        </div>
        <button className="button button--ghost" type="button" onClick={load} disabled={loading}>Rafraîchir</button>
      </div>
      {error ? <p className="alert alert--error" role="alert">{error}</p> : null}
      {loading ? <p className="small muted">Chargement...</p> : null}
      {!loading && items.length === 0 && !error ? <div className="empty">Aucun dossier en attente.</div> : null}
      <div className="stack">
        {items.map(d => (
          <article className="card stack stack--tight" key={d.id} style={{border:'1px solid #ddd'}}>
            <div className="row row--between">
              <strong>{professionalKindLabel(d.kind)} — {d.displayName ?? d.actorId}</strong>
              <span className="badge">{professionalStatusLabel(d.status)}</span>
            </div>
            <dl className="detail-grid">
              <dt>Acteur</dt><dd className="mono">{d.actorId}</dd>
              <dt>Téléphone</dt><dd>{d.phone ?? "—"}</dd>
              <dt>Licence</dt><dd>{d.licenseNumber ?? "—"}</dd>
              <dt>Spécialité</dt><dd>{d.specialty ?? "—"}</dd>
              <dt>Validité demandée</dt><dd>{formatProfessionalDate(d.validUntil)}</dd>
              <dt>Officine liée</dt><dd className="mono">{d.pharmacyId ?? "—"}</dd>
            </dl>
            {Array.isArray(d.documents) && d.documents.length > 0 ? (
              <ul className="list">{d.documents.map(doc => <li key={doc.id} className="small">{doc.kind} — {doc.fileName} ({doc.contentType})</li>)}</ul>
            ) : null}
            <div className="field">
              <label htmlFor={`vu-${d.id}`}>Date de validité (obligatoire pour valider)</label>
              <input id={`vu-${d.id}`} type="date" value={validUntil[d.id] ?? (d.validUntil?.slice(0,10) ?? "")} onChange={e => setValidUntil(v => ({...v, [d.id]: e.target.value}))} />
            </div>
            <div className="field">
              <label htmlFor={`reason-${d.id}`}>Motif (obligatoire pour refuser)</label>
              <input id={`reason-${d.id}`} value={reasons[d.id] ?? ""} onChange={e => setReasons(v => ({...v, [d.id]: e.target.value}))} placeholder="Motif de refus" />
            </div>
            <div className="row">
              <button className="button" type="button" disabled={busyId === d.id} onClick={() => decide(d.id, "VALIDE")}>Valider</button>
              <button className="button button--ghost" type="button" disabled={busyId === d.id} onClick={() => decide(d.id, "REFUSE")}>Refuser</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
