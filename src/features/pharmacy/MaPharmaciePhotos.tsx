"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { messageErreur, type MaPharmacie } from "@/lib/proxymedoc/mapping";

type Slot = 1 | 2 | 3;

export function MaPharmaciePhotos({ pharmacy }: { pharmacy: MaPharmacie }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [files, setFiles] = useState<Partial<Record<Slot, File | null>>>({});
  const [remove, setRemove] = useState<Record<Slot, boolean>>({ 1: false, 2: false, 3: false });

  const current: Record<Slot, string | null> = { 1: pharmacy.photo1Url, 2: pharmacy.photo2Url, 3: pharmacy.photo3Url };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    setOk(false);
    try {
      const fd = new FormData();
      ([1, 2, 3] as Slot[]).forEach(slot => {
        const f = files[slot];
        if (f) fd.append(`photo${slot}`, f);
        if (remove[slot]) fd.append("supprimer", String(slot));
      });
      const res = await fetch("/api/app/api/pharmacies/me/photos", {
        method: "PUT",
        headers: { "X-Active-Space": "OFFICINE" },
        body: fd
      });
      const data = (await res.json().catch(() => ({}))) as unknown;
      if (!res.ok) {
        setError(res.status === 403 ? "Action non autorisée." : messageErreur(data, "La mise à jour des photos a échoué."));
        return;
      }
      setOk(true);
      setFiles({});
      setRemove({ 1: false, 2: false, 3: false });
      router.refresh();
    } catch {
      setError("Service momentanément indisponible.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="form" onSubmit={onSubmit}>
      {([1, 2, 3] as Slot[]).map(slot => (
        <div className="field" key={slot}>
          <label htmlFor={`photo-${slot}`}>Photo {slot}</label>
          {current[slot] ? (
            <p className="small muted" style={{ marginBottom: 6 }}>
              Photo actuelle : <a href={current[slot] ?? "#"} target="_blank" rel="noreferrer">voir</a>
            </p>
          ) : <p className="small muted" style={{ marginBottom: 6 }}>Aucune photo.</p>}
          <input id={`photo-${slot}`} type="file" accept="image/*" onChange={e => setFiles(prev => ({ ...prev, [slot]: e.target.files?.[0] ?? null }))} />
          {current[slot] ? (
            <label className="small" style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6 }}>
              <input type="checkbox" checked={remove[slot]} onChange={e => setRemove(prev => ({ ...prev, [slot]: e.target.checked }))} />
              Supprimer cette photo
            </label>
          ) : null}
        </div>
      ))}
      {error ? <p className="alert alert--error" role="alert">{error}</p> : null}
      {ok ? <p className="alert alert--success" role="status">Photos mises à jour.</p> : null}
      <div className="row">
        <button className="button button--primary" type="submit" disabled={pending}>{pending ? "Envoi…" : "Mettre à jour les photos"}</button>
      </div>
    </form>
  );
}
