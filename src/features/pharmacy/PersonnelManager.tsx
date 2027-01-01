"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { messageErreur, type MembrePersonnel } from "@/lib/proxymedoc/mapping";

function libelleRole(role: string) {
  return role === "TITULAIRE" ? "Titulaire" : role === "PREPARATEUR" ? "Préparateur" : role;
}
function libelleStatut(statut: string) {
  if (statut === "ACCEPTEE") return "Actif";
  if (statut === "EN_ATTENTE") return "Invitation en attente";
  if (statut === "REFUSEE") return "Refusée";
  return statut;
}

export function PersonnelManager({ membres }: { membres: MembrePersonnel[] }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"PREPARATEUR" | "TITULAIRE">("PREPARATEUR");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function inviter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.trim()) { setError("L'email est requis."); return; }
    setPending(true); setError(null); setOk(null);
    try {
      const res = await fetch("/api/app/api/officine/personnel", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Active-Space": "OFFICINE" },
        body: JSON.stringify({ email: email.trim(), role })
      });
      const data = (await res.json().catch(() => ({}))) as unknown;
      if (!res.ok) { setError(res.status === 403 ? "Action réservée au titulaire." : messageErreur(data, "L'invitation a échoué.")); return; }
      setEmail(""); setRole("PREPARATEUR"); setOk("Invitation envoyée / membre ajouté.");
      router.refresh();
    } catch { setError("Service momentanément indisponible."); } finally { setPending(false); }
  }

  async function retirer(id: string) {
    if (!confirm("Retirer ce membre / annuler cette invitation ?")) return;
    setBusyId(id); setError(null); setOk(null);
    try {
      const res = await fetch(`/api/app/api/officine/personnel/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { "X-Active-Space": "OFFICINE" }
      });
      const data = (await res.json().catch(() => ({}))) as unknown;
      if (!res.ok) { setError(res.status === 403 ? "Action réservée au titulaire." : messageErreur(data, "La suppression a échoué.")); return; }
      setOk("Membre retiré.");
      router.refresh();
    } catch { setError("Service momentanément indisponible."); } finally { setBusyId(null); }
  }

  return (
    <div className="stack">
      <section className="encart encart--large">
        <h2>Membres</h2>
        {membres.length === 0 ? <p className="muted">Aucun membre.</p> : (
          <ul className="lignes">
            {membres.map(m => (
              <li className="ligne" key={m.id}>
                <span className="ligne__texte">
                  <strong>{m.nom ?? m.email ?? "Membre"}</strong>
                  <span className="small muted">
                    {m.email ?? "—"} · {libelleRole(m.role)} · {libelleStatut(m.statut)}{m.fondateur ? " · Fondateur" : ""}
                  </span>
                </span>
                <button className="button button--ghost" type="button" disabled={busyId === m.id} onClick={() => void retirer(m.id)}>
                  {busyId === m.id ? "…" : m.statut === "EN_ATTENTE" ? "Annuler l'invitation" : "Retirer"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="encart encart--large">
        <h2>Inviter un membre</h2>
        <form className="form" onSubmit={inviter}>
          <div className="field">
            <label htmlFor="pers-email">Email</label>
            <input id="pers-email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="pers-role">Rôle</label>
            <select id="pers-role" value={role} onChange={e => setRole(e.target.value as "PREPARATEUR" | "TITULAIRE")}>
              <option value="PREPARATEUR">Préparateur</option>
              <option value="TITULAIRE">Titulaire</option>
            </select>
          </div>
          {error ? <p className="alert alert--error" role="alert">{error}</p> : null}
          {ok ? <p className="alert alert--success" role="status">{ok}</p> : null}
          <div className="row">
            <button className="button button--primary" type="submit" disabled={pending}>{pending ? "Envoi…" : "Inviter"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}
