"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { messageErreur } from "@/lib/proxymedoc/mapping";

export function SignalementActions({ signalementId, statut }: { signalementId: string; statut: string }) {
  const router = useRouter();
  const [reponse, setReponse] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  if (statut === "TRAITE") return <span className="small muted">Traité</span>;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const value = reponse.trim();
    if (!value) { setError("La réponse est requise."); return; }
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/app/api/officine/signalements/${encodeURIComponent(signalementId)}/traiter`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Active-Space": "OFFICINE" },
        body: JSON.stringify({ reponse: value })
      });
      const data = (await res.json().catch(() => ({}))) as unknown;
      if (!res.ok) {
        setError(res.status === 409 ? "Ce signalement a déjà été traité." : res.status === 404 ? "Signalement introuvable." : messageErreur(data, "Le traitement a échoué."));
        return;
      }
      setOpen(false);
      setReponse("");
      router.refresh();
    } catch {
      setError("Service momentanément indisponible.");
    } finally {
      setPending(false);
    }
  }

  if (!open) {
    return <button className="button button--ghost" type="button" onClick={() => setOpen(true)}>Traiter</button>;
  }

  return (
    <form className="form" onSubmit={submit} style={{ marginTop: 8 }}>
      <div className="field">
        <label htmlFor={`rep-${signalementId}`}>Réponse au signalement</label>
        <input id={`rep-${signalementId}`} type="text" maxLength={500} value={reponse} onChange={e => setReponse(e.target.value)} required />
      </div>
      {error ? <p className="alert alert--error" role="alert">{error}</p> : null}
      <div className="row">
        <button className="button button--primary" type="submit" disabled={pending}>{pending ? "Envoi…" : "Marquer traité"}</button>
        <button className="button button--ghost" type="button" onClick={() => setOpen(false)} disabled={pending}>Annuler</button>
      </div>
    </form>
  );
}
