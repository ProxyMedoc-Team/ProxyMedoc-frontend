"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Membership = { space?: string; role?: string; status?: string };

type SessionMe = {
  profile?: unknown;
  memberships?: unknown;
};

type PatientProfile = {
  actorId: string;
  birthDate: string | null;
  sex: string | null;
  civilStatusCode: string | null;
};

type ProfessionalDossier = {
  status?: string;
  kind?: string;
  pharmacyId?: string | null;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}
function text(record: Record<string, unknown> | null, keys: string[]): string | null {
  if (!record) return null;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return null;
}
function membershipsOf(value: unknown): Membership[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(item => asRecord(item))
    .filter((item): item is Record<string, unknown> => item !== null)
    .map(item => ({
      space: typeof item.space === "string" ? item.space : undefined,
      role: typeof item.role === "string" ? item.role : undefined,
      status: typeof item.status === "string" ? item.status : undefined
    }));
}

export function ProfilePanel({ actorId }: { actorId: string | null }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [me, setMe] = useState<SessionMe | null>(null);
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [dossier, setDossier] = useState<ProfessionalDossier | null>(null);
  const [birthDate, setBirthDate] = useState("");
  const [sex, setSex] = useState("");
  const [civilStatusCode, setCivilStatusCode] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [meRes, profileRes, dossierRes] = await Promise.all([
          fetch("/api/session/me", { cache: "no-store" }),
          fetch("/api/app/api/patient/profile", { headers: { "X-Active-Space": "MOI" }, cache: "no-store" }),
          fetch("/api/app/api/professionals/me", { headers: { "X-Active-Space": "MOI" }, cache: "no-store" })
        ]);
        if (!meRes.ok) throw new Error("Profil indisponible");
        const meData = (await meRes.json()) as SessionMe;
        const pData = profileRes.ok ? ((await profileRes.json()) as PatientProfile) : null;
        const dData = dossierRes.ok ? ((await dossierRes.json()) as ProfessionalDossier) : null;
        if (cancelled) return;
        setMe(meData);
        setProfile(pData);
        setDossier(dData);
        setBirthDate(pData?.birthDate ?? "");
        setSex(pData?.sex ?? "");
        setCivilStatusCode(pData?.civilStatusCode ?? "");
      } catch {
        if (!cancelled) setError("Impossible de charger votre profil pour le moment.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  async function saveIdentity(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/app/api/patient/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-Active-Space": "MOI" },
        body: JSON.stringify({ birthDate, sex, civilStatusCode })
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string } & Partial<PatientProfile>;
      if (!res.ok) {
        setSaveError(data.message ?? "Enregistrement impossible.");
        return;
      }
      setProfile(data as PatientProfile);
    } catch {
      setSaveError("Service momentanément injoignable.");
    } finally {
      setSaving(false);
    }
  }

  async function accessSpace(space: "OFFICINE" | "MEDECIN", fallbackPath: string) {
    setSwitching(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/session/space", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ space })
      });
      const data = (await res.json().catch(() => ({}))) as { landingPath?: string; message?: string };
      if (!res.ok) {
        setSaveError(data.message ?? "Accès à votre espace professionnel impossible pour le moment.");
        return;
      }
      router.push(data.landingPath || fallbackPath);
      router.refresh();
    } catch {
      setSaveError("Service momentanément injoignable.");
    } finally {
      setSwitching(false);
    }
  }

  if (loading) return <p className="small muted">Chargement du profil…</p>;
  if (error) return <p className="alert alert--error" role="alert">{error}</p>;

  const meRecord = asRecord(me);
  const memberships = membershipsOf(meRecord?.memberships);
  // /api/session/me renvoie { profile, memberships } : profile est la réponse du Kernel,
  // éventuellement enveloppée dans « data » (même logique que KernelIdentityAdapter côté backend).
  const root = asRecord(meRecord?.profile);
  const user = asRecord(root?.data) ?? root;
  const contact = asRecord(user?.contact);
  const composedName = [text(user, ["firstName", "givenName"]), text(user, ["lastName", "familyName"])]
    .filter(Boolean)
    .join(" ");
  const fullName = text(user, ["displayName", "fullName", "name"]) ?? (composedName || "—");
  const email = text(user, ["email", "mail"]) ?? text(contact, ["email"]) ?? "—";
  const phone =
    text(user, ["phone", "phoneNumber", "mobile"]) ??
    text(contact, ["phone", "phoneNumber", "mobile"]) ??
    "—";
  const isDoctorValidated = dossier?.kind === "MEDECIN" && dossier?.status === "VALIDE";
  const isPharmacistValidated = dossier?.kind === "PHARMACIEN" && dossier?.status === "VALIDE";
  const isProfessionalValidated = isDoctorValidated || isPharmacistValidated;
  const hasPendingDossier = dossier?.status === "EN_ATTENTE"
    && (dossier?.kind === "PHARMACIEN" || dossier?.kind === "MEDECIN");
  const validatedSpace = isDoctorValidated ? "MEDECIN" : "OFFICINE";
  const validatedFallbackPath = isDoctorValidated ? "/medecin" : "/officine";
  const validatedCtaLabel = isDoctorValidated
    ? "Accéder à mon espace médecin" : "Accéder à mon espace pharmacien";
  const identityComplete = Boolean(profile?.birthDate && profile?.sex && profile?.civilStatusCode);

  return (
    <div className="stack">
      <section className="card stack stack--tight">
        <h2>Identité du compte</h2>
        <dl className="detail-grid">
          <dt>Nom</dt><dd>{fullName}</dd>
          <dt>Email</dt><dd>{email}</dd>
          <dt>Téléphone</dt><dd>{phone}</dd>
          <dt>Identifiant acteur</dt><dd className="mono">{actorId ?? "—"}</dd>
        </dl>
      </section>

      <section className="card stack stack--tight" aria-labelledby="identity-heading">
        <h2 id="identity-heading">Identité personnelle (obligatoire pour le dossier professionnel)</h2>
        <p className="small muted">Ces informations sont stockées localement dans Proxymedoc (à aligner avec Kernel/O34).</p>
        <form className="form" onSubmit={saveIdentity}>
          <div className="field">
            <label htmlFor="birthDate">Date de naissance *</label>
            <input id="birthDate" type="date" required value={birthDate} onChange={e => setBirthDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="sex">Sexe *</label>
            <select id="sex" required value={sex} onChange={e => setSex(e.target.value)}>
              <option value="">Sélectionner</option>
              <option value="FEMININ">Féminin</option>
              <option value="MASCULIN">Masculin</option>
              <option value="AUTRE">Autre</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="civilStatusCode">Code état civil (8 chiffres) *</label>
            <input id="civilStatusCode" required inputMode="numeric" pattern="[0-9]{8}" maxLength={8} value={civilStatusCode} onChange={e => setCivilStatusCode(e.target.value.replace(/\D/g, "").slice(0,8))} />
          </div>
          {saveError ? <p className="alert alert--error" role="alert">{saveError}</p> : null}
          <div className="row">
            <button className="button" type="submit" disabled={saving}>{saving ? "Enregistrement..." : "Enregistrer mon identité"}</button>
            {identityComplete ? <span className="badge badge--success">Identité complète</span> : <span className="badge badge--warning">Identité incomplète</span>}
          </div>
        </form>
      </section>

      <section className="card stack stack--tight">
        <h2>Espace professionnel</h2>
        {isProfessionalValidated ? (
          <div className="stack stack--tight">
            <p className="small muted">
              Votre dossier {isDoctorValidated ? "médecin" : "pharmacien"} est validé. Vous restez dans l&apos;espace patient et pouvez accéder à votre espace professionnel.
            </p>
            <div className="row">
              <button
                className="button"
                type="button"
                onClick={() => accessSpace(validatedSpace, validatedFallbackPath)}
                disabled={switching}
              >
                {switching ? "Ouverture..." : validatedCtaLabel}
              </button>
            </div>
          </div>
        ) : hasPendingDossier ? (
          <p className="small muted">Votre dossier professionnel est en attente de validation. Vous serez notifié après décision.</p>
        ) : (
          <p className="small muted">
            {identityComplete
              ? "Vous pouvez déposer un dossier pharmacien + officine ou un dossier médecin."
              : "Complétez d'abord votre identité avant de déposer un dossier professionnel."}
          </p>
        )}
        {!isProfessionalValidated ? (
          <div className="row">
            <a className="button button--ghost" href="/compte/dossier-professionnel?kind=PHARMACIEN">Dossier pharmacien / officine</a>
            <a className="button button--ghost" href="/compte/dossier-professionnel?kind=MEDECIN">Dossier médecin</a>
          </div>
        ) : null}
      </section>

      <section className="card stack stack--tight">
        <h2>Rôles / appartenances</h2>
        {memberships.length === 0 ? (
          <p className="small muted">Aucune appartenance active renvoyée par la session.</p>
        ) : (
          <ul className="list">
            {memberships.map((m, i) => (
              <li key={`${m.space}-${m.role}-${i}`} className="small">
                <span className="mono">{m.space ?? "?"}</span> — {m.role ?? "rôle inconnu"} ({m.status ?? "?"})
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
