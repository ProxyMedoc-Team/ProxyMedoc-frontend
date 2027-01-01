"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { JOURS_SEMAINE, messageErreur, type GardeOfficine, type HorairesOfficine, type PlageHoraire } from "@/lib/proxymedoc/mapping";

type PlageEdit = { jour: number; ouverture: string; fermeture: string; enabled: boolean };

function buildSemaine(initial: PlageHoraire[]): PlageEdit[] {
  const byDay = new Map(initial.map(p => [p.jour, p]));
  return [1,2,3,4,5,6,7].map(jour => {
    const p = byDay.get(jour);
    return { jour, ouverture: p?.ouverture ?? "08:00", fermeture: p?.fermeture ?? "18:00", enabled: Boolean(p) };
  });
}

function fmtDate(v: string | null) { return v ? new Date(v).toLocaleString("fr-FR") : "—"; }

export function HorairesManager({ initial, gardes, gardesError }: { initial: HorairesOfficine; gardes: GardeOfficine[]; gardesError: boolean }) {
  const router = useRouter();
  const [semaine, setSemaine] = useState<PlageEdit[]>(buildSemaine(initial.semaine));
  const [pendingWeek, setPendingWeek] = useState(false);
  const [weekMsg, setWeekMsg] = useState<string | null>(null);
  const [weekErr, setWeekErr] = useState<string | null>(null);

  const [exDate, setExDate] = useState("");
  const [exFermee, setExFermee] = useState(true);
  const [exOuverture, setExOuverture] = useState("08:00");
  const [exFermeture, setExFermeture] = useState("18:00");
  const [exLibelle, setExLibelle] = useState("");
  const [exPending, setExPending] = useState(false);
  const [exErr, setExErr] = useState<string | null>(null);

  const [gDebut, setGDebut] = useState("");
  const [gFin, setGFin] = useState("");
  const [gPending, setGPending] = useState(false);
  const [gErr, setGErr] = useState<string | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);

  async function saveWeek(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPendingWeek(true); setWeekErr(null); setWeekMsg(null);
    const plages = semaine.filter(p => p.enabled).map(p => ({ jour: p.jour, ouverture: p.ouverture, fermeture: p.fermeture }));
    try {
      const res = await fetch("/api/app/api/officine/horaires", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-Active-Space": "OFFICINE" },
        body: JSON.stringify({ plages })
      });
      const data = (await res.json().catch(() => ({}))) as unknown;
      if (!res.ok) { setWeekErr(res.status === 403 ? "Réservé au titulaire de l'officine." : messageErreur(data, "L'enregistrement a échoué.")); return; }
      setWeekMsg("Horaires enregistrés.");
      router.refresh();
    } catch { setWeekErr("Service momentanément indisponible."); } finally { setPendingWeek(false); }
  }

  async function addException(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!exDate) { setExErr("La date est requise."); return; }
    setExPending(true); setExErr(null);
    try {
      const body: Record<string, unknown> = { date: exDate, fermee: exFermee, libelle: exLibelle.trim() || null };
      if (!exFermee) { body.ouverture = exOuverture; body.fermeture = exFermeture; }
      const res = await fetch("/api/app/api/officine/horaires/exceptions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Active-Space": "OFFICINE" },
        body: JSON.stringify(body)
      });
      const data = (await res.json().catch(() => ({}))) as unknown;
      if (!res.ok) { setExErr(res.status === 403 ? "Réservé au titulaire de l'officine." : messageErreur(data, "L'exception n'a pas pu être enregistrée.")); return; }
      setExDate(""); setExLibelle(""); setExFermee(true);
      router.refresh();
    } catch { setExErr("Service momentanément indisponible."); } finally { setExPending(false); }
  }

  async function deleteException(id: string) {
    setActionErr(null);
    const res = await fetch(`/api/app/api/officine/horaires/exceptions/${encodeURIComponent(id)}`, { method: "DELETE", headers: { "X-Active-Space": "OFFICINE" } }).catch(() => null);
    if (!res || !res.ok) { setActionErr(res?.status === 403 ? "Réservé au titulaire de l'officine." : "Suppression impossible."); return; }
    router.refresh();
  }

  async function addGarde(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!gDebut || !gFin) { setGErr("Début et fin sont requis."); return; }
    setGPending(true); setGErr(null);
    try {
      const res = await fetch("/api/app/api/officine/gardes", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Active-Space": "OFFICINE" },
        body: JSON.stringify({ debut: gDebut, fin: gFin })
      });
      const data = (await res.json().catch(() => ({}))) as unknown;
      if (!res.ok) { setGErr(res.status === 403 ? "Réservé au titulaire de l'officine." : messageErreur(data, "La demande de garde a échoué.")); return; }
      setGDebut(""); setGFin("");
      router.refresh();
    } catch { setGErr("Service momentanément indisponible."); } finally { setGPending(false); }
  }

  async function annulerGarde(id: string) {
    setActionErr(null);
    const res = await fetch(`/api/app/api/officine/gardes/${encodeURIComponent(id)}/annuler`, { method: "POST", headers: { "X-Active-Space": "OFFICINE" } }).catch(() => null);
    if (!res || !res.ok) { setActionErr(res?.status === 403 ? "Réservé au titulaire de l'officine." : "Annulation impossible."); return; }
    router.refresh();
  }

  return (
    <div className="stack">
      <section className="encart encart--large">
        <h2>Semaine type</h2>
        <p className="small muted" style={{ marginBottom: 12 }}>État actuel : {initial.etat ?? "—"}. Les modifications sont réservées au titulaire.</p>
        <form className="form" onSubmit={saveWeek}>
          <ul className="lignes">
            {semaine.map(p => (
              <li className="ligne" key={p.jour}>
                <label className="small" style={{ display: "flex", gap: 8, alignItems: "center", minWidth: 140 }}>
                  <input type="checkbox" checked={p.enabled} onChange={e => setSemaine(prev => prev.map(x => x.jour === p.jour ? { ...x, enabled: e.target.checked } : x))} />
                  {JOURS_SEMAINE[p.jour]}
                </label>
                <span className="row" style={{ gap: 8 }}>
                  <input type="time" value={p.ouverture} disabled={!p.enabled} onChange={e => setSemaine(prev => prev.map(x => x.jour === p.jour ? { ...x, ouverture: e.target.value } : x))} />
                  <span className="small muted">→</span>
                  <input type="time" value={p.fermeture} disabled={!p.enabled} onChange={e => setSemaine(prev => prev.map(x => x.jour === p.jour ? { ...x, fermeture: e.target.value } : x))} />
                </span>
              </li>
            ))}
          </ul>
          {weekErr ? <p className="alert alert--error" role="alert">{weekErr}</p> : null}
          {weekMsg ? <p className="alert alert--success" role="status">{weekMsg}</p> : null}
          <div className="row"><button className="button button--primary" type="submit" disabled={pendingWeek}>{pendingWeek ? "Enregistrement…" : "Enregistrer la semaine"}</button></div>
        </form>
      </section>

      <section className="encart encart--large">
        <h2>Exceptions</h2>
        {initial.exceptions.length === 0 ? <p className="muted">Aucune exception à venir.</p> : (
          <ul className="lignes">
            {initial.exceptions.map(ex => (
              <li className="ligne" key={ex.id}>
                <span className="ligne__texte">
                  <strong>{ex.date ?? "—"}</strong>
                  <span>{ex.fermee ? "Fermée" : `${ex.ouverture ?? "?"} → ${ex.fermeture ?? "?"}`}{ex.libelle ? ` · ${ex.libelle}` : ""}</span>
                </span>
                <button className="button button--ghost" type="button" onClick={() => void deleteException(ex.id)}>Supprimer</button>
              </li>
            ))}
          </ul>
        )}
        <form className="form" onSubmit={addException} style={{ marginTop: 12 }}>
          <div className="row">
            <div className="field"><label htmlFor="ex-date">Date</label><input id="ex-date" type="date" value={exDate} onChange={e => setExDate(e.target.value)} required /></div>
            <label className="small" style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 24 }}><input type="checkbox" checked={exFermee} onChange={e => setExFermee(e.target.checked)} />Fermée</label>
          </div>
          {!exFermee ? (
            <div className="row">
              <div className="field"><label htmlFor="ex-ouv">Ouverture</label><input id="ex-ouv" type="time" value={exOuverture} onChange={e => setExOuverture(e.target.value)} /></div>
              <div className="field"><label htmlFor="ex-ferm">Fermeture</label><input id="ex-ferm" type="time" value={exFermeture} onChange={e => setExFermeture(e.target.value)} /></div>
            </div>
          ) : null}
          <div className="field"><label htmlFor="ex-lib">Libellé (optionnel)</label><input id="ex-lib" value={exLibelle} onChange={e => setExLibelle(e.target.value)} maxLength={120} /></div>
          {exErr ? <p className="alert alert--error" role="alert">{exErr}</p> : null}
          <div className="row"><button className="button button--primary" type="submit" disabled={exPending}>{exPending ? "Ajout…" : "Ajouter l’exception"}</button></div>
        </form>
      </section>

      <section className="encart encart--large">
        <h2>Gardes</h2>
        {actionErr ? <p className="alert alert--error" role="alert">{actionErr}</p> : null}
        {gardesError ? <p className="alert alert--error" role="alert">Les gardes ne peuvent pas être chargées.</p> : gardes.length === 0 ? <p className="muted">Aucune garde.</p> : (
          <ul className="lignes">
            {gardes.map(g => (
              <li className="ligne" key={g.id}>
                <span className="ligne__texte">
                  <strong>{fmtDate(g.debut)} → {fmtDate(g.fin)}</strong>
                  <span className="small muted">Statut : {g.statut ?? "—"}{g.motifRejet ? ` · Motif : ${g.motifRejet}` : ""}</span>
                </span>
                {g.statut !== "ANNULEE" && g.statut !== "REFUSEE" ? (
                  <button className="button button--ghost" type="button" onClick={() => void annulerGarde(g.id)}>Annuler</button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <form className="form" onSubmit={addGarde} style={{ marginTop: 12 }}>
          <div className="row">
            <div className="field"><label htmlFor="g-debut">Début</label><input id="g-debut" type="datetime-local" value={gDebut} onChange={e => setGDebut(e.target.value)} required /></div>
            <div className="field"><label htmlFor="g-fin">Fin</label><input id="g-fin" type="datetime-local" value={gFin} onChange={e => setGFin(e.target.value)} required /></div>
          </div>
          {gErr ? <p className="alert alert--error" role="alert">{gErr}</p> : null}
          <div className="row"><button className="button button--primary" type="submit" disabled={gPending}>{gPending ? "Envoi…" : "Demander une garde"}</button></div>
        </form>
      </section>
    </div>
  );
}
