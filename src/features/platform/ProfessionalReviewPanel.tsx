"use client";

import { useCallback, useEffect, useState } from "react";
import { formatProfessionalDate } from "@/features/professionals/types";
import { contenu, messageErreur, versHabilitations, type Habilitation } from "@/lib/proxymedoc/mapping";

type Officine = {
  id: string;
  nom: string;
  adresse: string | null;
  ville: string | null;
  quartier: string | null;
  telephone: string | null;
  licence: string | null;
  dateCreation: string | null;
};

async function api(path: string, init?: RequestInit) {
  const res = await fetch(path, {
    ...init,
    headers: { "X-Active-Space": "PLATEFORME", "Content-Type": "application/json", ...(init?.headers || {}) }
  }).catch(() => null);
  if (!res) return { ok: false, status: 502, data: null as unknown };
  const data = (await res.json().catch(() => null)) as unknown;
  return { ok: res.ok, status: res.status, data };
}

function versOfficinesAdmin(value: unknown): Officine[] {
  const t = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
  return contenu(value).map(p => ({
    id: String(p.id),
    nom: t(p.nom) ?? "Officine",
    adresse: t(p.adresse),
    ville: t(p.ville),
    quartier: t(p.quartier),
    telephone: t(p.telephone),
    licence: t(p.numeroLicence),
    dateCreation: t(p.dateCreation)
  }));
}

function erreurAcces(status: number, data: unknown, defaut: string) {
  return status === 403 ? "Accès refusé : compte administrateur requis." : messageErreur(data, defaut);
}

/**
 * Files d'attente de l'administration (backend ProxyMédoc) :
 *  - officines : GET /api/admin/pharmacies, POST /{id}/valider | /{id}/rejeter ;
 *  - habilitations : GET /api/admin/habilitations, POST /{id}/valider | /{id}/rejeter.
 */
export function ProfessionalReviewPanel() {
  const [officines, setOfficines] = useState<Officine[]>([]);
  const [habilitations, setHabilitations] = useState<Habilitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [motifs, setMotifs] = useState<Record<string, string>>({});
  const [expirations, setExpirations] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [o, h] = await Promise.all([
      api("/api/app/api/admin/pharmacies?statut=EN_ATTENTE"),
      api("/api/app/api/admin/habilitations?statut=DEMANDEE")
    ]);
    if (!o.ok) setError(erreurAcces(o.status, o.data, "Impossible de charger les officines."));
    else if (!h.ok) setError(erreurAcces(h.status, h.data, "Impossible de charger les habilitations."));
    setOfficines(o.ok ? versOfficinesAdmin(o.data) : []);
    setHabilitations(h.ok ? versHabilitations(h.data) : []);
    setLoading(false);
  }, []);

  useEffect(() => {
    // Chargement initial des deux files d'attente.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function decider(chemin: string, cle: string, decision: "valider" | "rejeter", corps?: unknown) {
    if (decision === "rejeter" && !(motifs[cle] ?? "").trim()) {
      setError("Indiquez un motif pour rejeter.");
      return;
    }
    setBusyId(cle);
    setError(null);
    const r = await api(`${chemin}/${decision}`, { method: "POST", body: JSON.stringify(corps ?? {}) });
    if (!r.ok) setError(messageErreur(r.data, "Décision impossible."));
    else await load();
    setBusyId(null);
  }

  return (
    <section className="card stack" aria-labelledby="review-heading">
      <div className="row row--between">
        <div className="stack stack--tight">
          <h2 id="review-heading">Validations en attente</h2>
          <p className="small muted">Ouvertures d&apos;officine et habilitations professionnelles (administrateurs).</p>
        </div>
        <button className="button button--ghost" type="button" onClick={() => void load()} disabled={loading}>
          Rafraîchir
        </button>
      </div>
      {error ? <p className="alert alert--error" role="alert">{error}</p> : null}
      {loading ? <p className="small muted">Chargement…</p> : null}

      <h3>Officines ({officines.length})</h3>
      {!loading && officines.length === 0 ? <div className="empty">Aucune ouverture d&apos;officine en attente.</div> : null}
      <div className="stack">
        {officines.map(o => {
          const cle = `o-${o.id}`;
          return (
            <article className="encart" key={cle}>
              <strong>{o.nom}</strong>
              <dl className="detail-grid">
                <dt>Adresse</dt>
                <dd>{[o.adresse, o.quartier, o.ville].filter(Boolean).join(", ") || "—"}</dd>
                <dt>Téléphone</dt>
                <dd>{o.telephone ?? "—"}</dd>
                <dt>Licence</dt>
                <dd>{o.licence ?? "—"}</dd>
                <dt>Demandée le</dt>
                <dd>{formatProfessionalDate(o.dateCreation)}</dd>
              </dl>
              <div className="field">
                <label htmlFor={`motif-${cle}`}>Motif (obligatoire pour rejeter)</label>
                <input id={`motif-${cle}`} value={motifs[cle] ?? ""} onChange={e => setMotifs(v => ({ ...v, [cle]: e.target.value }))} />
              </div>
              <div className="row">
                <button className="button" type="button" disabled={busyId === cle}
                  onClick={() => decider(`/api/app/api/admin/pharmacies/${encodeURIComponent(o.id)}`, cle, "valider")}>
                  Valider
                </button>
                <button className="button button--ghost" type="button" disabled={busyId === cle}
                  onClick={() => decider(`/api/app/api/admin/pharmacies/${encodeURIComponent(o.id)}`, cle, "rejeter", { motif: motifs[cle] })}>
                  Rejeter
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <h3>Habilitations ({habilitations.length})</h3>
      {!loading && habilitations.length === 0 ? <div className="empty">Aucune habilitation en attente.</div> : null}
      <div className="stack">
        {habilitations.map(h => {
          const cle = `h-${h.id}`;
          return (
            <article className="encart" key={cle}>
              <strong>
                {h.type === "MEDECIN" ? "Médecin" : "Pharmacien titulaire"} — {h.titulaire?.nom ?? "Titulaire"}
              </strong>
              <dl className="detail-grid">
                <dt>N° d&apos;Ordre</dt>
                <dd>{h.numero ?? "—"}</dd>
                <dt>Téléphone</dt>
                <dd>{h.titulaire?.telephone ?? "—"}</dd>
                <dt>Demandée le</dt>
                <dd>{formatProfessionalDate(h.dateDemande)}</dd>
              </dl>
              {h.pieces.length > 0 ? (
                <ul className="list">
                  {h.pieces.map((lien, index) => (
                    <li key={lien} className="small">
                      <a href={`/api/app${lien}`} target="_blank" rel="noreferrer">Pièce {index + 1}</a>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="field">
                <label htmlFor={`exp-${cle}`}>Valable jusqu&apos;au (facultatif)</label>
                <input id={`exp-${cle}`} type="date" value={expirations[cle] ?? ""} onChange={e => setExpirations(v => ({ ...v, [cle]: e.target.value }))} />
              </div>
              <div className="field">
                <label htmlFor={`motif-${cle}`}>Motif (obligatoire pour rejeter)</label>
                <input id={`motif-${cle}`} value={motifs[cle] ?? ""} onChange={e => setMotifs(v => ({ ...v, [cle]: e.target.value }))} />
              </div>
              <div className="row">
                <button className="button" type="button" disabled={busyId === cle}
                  onClick={() => decider(`/api/app/api/admin/habilitations/${encodeURIComponent(h.id)}`, cle, "valider",
                    expirations[cle] ? { dateExpiration: expirations[cle] } : {})}>
                  Valider
                </button>
                <button className="button button--ghost" type="button" disabled={busyId === cle}
                  onClick={() => decider(`/api/app/api/admin/habilitations/${encodeURIComponent(h.id)}`, cle, "rejeter", { motif: motifs[cle] })}>
                  Rejeter
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
