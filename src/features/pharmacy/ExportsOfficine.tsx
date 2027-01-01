"use client";

import { useState } from "react";

async function telecharger(path: string, fallbackName: string) {
  const res = await fetch(path, { headers: { "X-Active-Space": "OFFICINE" } });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(data.message ?? (res.status === 403 ? "Action réservée au titulaire." : "Export impossible."));
  }
  const blob = await res.blob();
  const disposition = res.headers.get("content-disposition");
  const match = disposition?.match(/filename="?([^";]+)"?/i);
  const name = match?.[1] ?? fallbackName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function ExportsOfficine() {
  const [du, setDu] = useState("");
  const [au, setAu] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onStock() {
    setPending("stock"); setError(null);
    try { await telecharger("/api/app/api/officine/exports/stock.csv", "stock.csv"); }
    catch (e) { setError(e instanceof Error ? e.message : "Export impossible."); }
    finally { setPending(null); }
  }

  async function onRecus() {
    setPending("recus"); setError(null);
    try {
      const params = new URLSearchParams();
      if (du) params.set("du", du);
      if (au) params.set("au", au);
      const qs = params.toString();
      await telecharger(`/api/app/api/officine/exports/recus.csv${qs ? `?${qs}` : ""}`, "recus.csv");
    } catch (e) { setError(e instanceof Error ? e.message : "Export impossible."); }
    finally { setPending(null); }
  }

  return (
    <section className="encart encart--large">
      <h2>Exports (CSV)</h2>
      <p className="small muted" style={{ marginBottom: 12 }}>Réservé au titulaire. Les fichiers sont téléchargés via votre session.</p>
      <div className="stack">
        <div className="row">
          <button className="button button--ghost" type="button" onClick={() => void onStock()} disabled={pending !== null}>
            {pending === "stock" ? "Téléchargement…" : "Exporter le stock (.csv)"}
          </button>
        </div>
        <div className="row" style={{ alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
          <div className="field">
            <label htmlFor="exp-du">Reçus du</label>
            <input id="exp-du" type="date" value={du} onChange={e => setDu(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="exp-au">au</label>
            <input id="exp-au" type="date" value={au} onChange={e => setAu(e.target.value)} />
          </div>
          <button className="button button--ghost" type="button" onClick={() => void onRecus()} disabled={pending !== null}>
            {pending === "recus" ? "Téléchargement…" : "Exporter les reçus (.csv)"}
          </button>
        </div>
      </div>
      {error ? <p className="alert alert--error" role="alert" style={{ marginTop: 10 }}>{error}</p> : null}
    </section>
  );
}
