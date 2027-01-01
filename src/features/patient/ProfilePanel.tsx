"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { versDemandesOfficine, versDossier, versEspaces, type DemandeOfficine } from "@/lib/proxymedoc/mapping";
import { professionalStatusLabel } from "@/features/professionals/types";

type Membership = { space?: string; role?: string; status?: string };

type SessionMe = {
  profile?: unknown;
  memberships?: unknown;
};

/** GET /api/patients/me : profil minimal, sans donnée médicale. */
type PatientProfile = {
  id: number | string;
  nom: string | null;
  prenom: string | null;
  email: string | null;
  telephone: string | null;
  dateNaissance: string | null;
};

type ProfessionalDossier = {
  status?: string;
  kind?: string;
  pharmacyId?: string | null;
  decisionReason?: string | null;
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

function labelKind(kind?: string): string {
  if (kind === "MEDECIN") return "médecin";
  if (kind === "PHARMACIEN") return "pharmacien";
  return "professionnel";
}

export function ProfilePanel({ actorId }: { actorId: string | null }) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [me, setMe] = useState<SessionMe | null>(null);
  const [profile, setProfile] = useState<PatientProfile | null>(null);
  const [dossier, setDossier] = useState<ProfessionalDossier | null>(null);
  const [demandesOfficine, setDemandesOfficine] = useState<DemandeOfficine[]>([]);
  const [hasOfficineSpace, setHasOfficineSpace] = useState(false);
  const [officineLabel, setOfficineLabel] = useState<string | null>(null);
  const [nom, setNom] = useState("");
  const [prenom, setPrenom] = useState("");
  const [telephone, setTelephone] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [saved, setSaved] = useState(false);
  const [identityOpen, setIdentityOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [meRes, profileRes, dossierRes, ctxRes, demandesRes] = await Promise.all([
          fetch("/api/session/me", { cache: "no-store" }),
          fetch("/api/app/api/patients/me", { headers: { "X-Active-Space": "MOI" }, cache: "no-store" }),
          fetch("/api/app/api/habilitations/me", { headers: { "X-Active-Space": "MOI" }, cache: "no-store" }),
          fetch("/api/app/api/auth/contextes", { headers: { "X-Active-Space": "MOI" }, cache: "no-store" }).catch(() => null),
          fetch("/api/app/api/pharmacies/mes-demandes", { headers: { "X-Active-Space": "MOI" }, cache: "no-store" }).catch(() => null)
        ]);
        if (!meRes.ok) throw new Error("Profil indisponible");
        const meData = (await meRes.json()) as SessionMe;
        const pData = profileRes.ok ? ((await profileRes.json()) as PatientProfile) : null;
        const dData = dossierRes.ok ? (versDossier(await dossierRes.json()) as ProfessionalDossier | null) : null;
        const ctxData = ctxRes?.ok ? versEspaces(await ctxRes.json().catch(() => null), "MOI") : null;
        const demandesData = demandesRes?.ok ? versDemandesOfficine(await demandesRes.json().catch(() => [])) : [];
        if (cancelled) return;
        setMe(meData);
        setProfile(pData);
        setDossier(dData);
        setDemandesOfficine(demandesData);
        const officine = ctxData?.spaces.find(s => s.space === "OFFICINE") ?? null;
        setHasOfficineSpace(Boolean(officine));
        setOfficineLabel(officine?.label && officine.label !== "OFFICINE" ? officine.label : null);
        setNom(pData?.nom ?? "");
        setPrenom(pData?.prenom ?? "");
        setTelephone(pData?.telephone ?? "");
        setBirthDate(pData?.dateNaissance?.slice(0, 10) ?? "");
        if (!profileRes.ok) {
          setProfileError(profileRes.status === 403
            ? "Votre profil patient n'est pas accessible dans ce contexte. Reconnectez-vous ou vérifiez votre espace actif, puis réessayez."
            : "Impossible de charger votre profil ProxyMédoc pour le moment.");
        } else if (!pData?.nom || !pData?.telephone) {
          setIdentityOpen(true);
        }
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
    setSaved(false);
    setSaving(true);
    try {
      // PUT /api/patients/me : "" efface un champ, une valeur le remplace.
      const res = await fetch("/api/app/api/patients/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json", "X-Active-Space": "MOI" },
        body: JSON.stringify({ nom, prenom, telephone, dateNaissance: birthDate })
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string } & Partial<PatientProfile>;
      if (!res.ok) {
        setSaveError(data.message ?? "Enregistrement impossible.");
        return;
      }
      setProfile(data as PatientProfile);
      setSaved(true);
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
  const nomProfil = [profile?.prenom, profile?.nom].filter(Boolean).join(" ");
  const fullName = text(user, ["displayName", "fullName", "name"]) ?? (composedName || nomProfil || "—");
  const email = text(user, ["email", "mail"]) ?? text(contact, ["email"]) ?? profile?.email ?? "—";
  const phone =
    text(user, ["phone", "phoneNumber", "mobile"]) ??
    text(contact, ["phone", "phoneNumber", "mobile"]) ??
    profile?.telephone ??
    "—";
  const isDoctorValidated = dossier?.kind === "MEDECIN" && dossier?.status === "VALIDE";
  const isPharmacistValidated = dossier?.kind === "PHARMACIEN" && dossier?.status === "VALIDE";
  const isProfessionalValidated = isDoctorValidated || isPharmacistValidated;
  const hasPendingDossier = dossier?.status === "EN_ATTENTE"
    && (dossier?.kind === "PHARMACIEN" || dossier?.kind === "MEDECIN");
  const hasDossier = Boolean(dossier?.kind);
  const validatedSpace = isDoctorValidated ? "MEDECIN" : "OFFICINE";
  const validatedFallbackPath = isDoctorValidated ? "/medecin" : "/officine";
  const validatedCtaLabel = isDoctorValidated
    ? "Accéder à mon espace médecin" : "Accéder à mon espace pharmacien";
  const identityComplete = Boolean(profile?.nom && profile?.telephone);
  const missing: string[] = [];
  if (!profile?.nom) missing.push("nom");
  if (!profile?.telephone) missing.push("téléphone");
  const demandeOfficineValidee = demandesOfficine.find(d => d.statut === "VALIDEE") ?? null;
  const demandeOfficineEnAttente = demandesOfficine.find(d => d.statut === "EN_ATTENTE") ?? null;
  const hasOfficine = hasOfficineSpace || Boolean(demandeOfficineValidee);
  const proStatus = hasOfficine
    ? "Officine rattachée"
    : demandeOfficineEnAttente
      ? "Demande officine en attente"
      : !hasDossier
        ? "Aucun dossier"
        : (dossier?.status ? professionalStatusLabel(dossier.status) : "Statut inconnu");

  return (
    <div className="profil-blocs">
      {error ? <p className="alert alert--error" role="alert">{error}</p> : null}
      {!loading && profile && !identityComplete ? (
        <p className="alert alert--warning" role="alert">
          Votre profil ProxyMédoc est incomplet ({missing.join(", ")} manquant{missing.length > 1 ? "s" : ""}). Complétez-le avant de réserver un médicament.
        </p>
      ) : null}
      {!loading && profileError ? <p className="alert alert--error" role="alert">{profileError}</p> : null}

      <details className="profil-bloc">
        <summary className="profil-bloc__tete">
          <span className="profil-bloc__titre">
            <span className="profil-bloc__nom">Identité YowAuth</span>
            <span className="profil-bloc__resume">Lecture seule · géré par YowAuth</span>
          </span>
          <span className="profil-bloc__chevron" aria-hidden="true" />
        </summary>
        <div className="profil-bloc__contenu">
          <p className="small muted">
            Ces informations viennent de votre compte YowAuth (service d&apos;identité Yowyob). Elles ne se modifient pas ici.
          </p>
          {loading ? <p className="small muted">Chargement…</p> : (
            <dl className="detail-grid">
              <dt>Nom affiché</dt><dd>{fullName}</dd>
              <dt>Email</dt><dd>{email}</dd>
              <dt>Téléphone</dt><dd>{phone}</dd>
            </dl>
          )}
          <details className="profil-bloc__details">
            <summary>Détails techniques</summary>
            <dl className="detail-grid">
              <dt>Identifiant acteur</dt><dd className="mono">{actorId ?? "—"}</dd>
            </dl>
            <div className="stack stack--tight">
              <h3 className="small">Rôles / appartenances</h3>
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
            </div>
          </details>
        </div>
      </details>

      <details className="profil-bloc" open={identityOpen} onToggle={e => setIdentityOpen((e.currentTarget as HTMLDetailsElement).open)}>
        <summary className="profil-bloc__tete">
          <span className="profil-bloc__titre">
            <span className="profil-bloc__nom">Mes informations ProxyMédoc</span>
            <span className="profil-bloc__resume">Modifiables · utilisées pour vos réservations</span>
          </span>
          <span className="profil-bloc__meta">
            {loading ? null : (
              identityComplete
                ? <span className="badge badge--success">Complet</span>
                : <span className="badge badge--warning">À compléter</span>
            )}
            <span className="profil-bloc__chevron" aria-hidden="true" />
          </span>
        </summary>
        <div className="profil-bloc__contenu">
          <p className="small muted">
            Votre profil minimal dans ProxyMédoc : aucune donnée médicale n&apos;y est enregistrée.
          </p>
          {loading ? <p className="small muted">Chargement…</p> : (
            <form className="form" onSubmit={saveIdentity}>
              <div className="field">
                <label htmlFor="nom">Nom</label>
                <input id="nom" autoComplete="family-name" maxLength={100} value={nom} onChange={e => { setNom(e.target.value); setSaved(false); }} />
              </div>
              <div className="field">
                <label htmlFor="prenom">Prénom</label>
                <input id="prenom" autoComplete="given-name" maxLength={100} value={prenom} onChange={e => { setPrenom(e.target.value); setSaved(false); }} />
              </div>
              <div className="field">
                <label htmlFor="telephone">Téléphone</label>
                <input id="telephone" type="tel" autoComplete="tel" inputMode="tel" placeholder="Ex. 6XXXXXXXX" value={telephone} onChange={e => { setTelephone(e.target.value); setSaved(false); }} />
              </div>
              <div className="field">
                <label htmlFor="birthDate">Date de naissance</label>
                <input id="birthDate" type="date" value={birthDate} onChange={e => { setBirthDate(e.target.value); setSaved(false); }} />
              </div>
              {saveError ? <p className="alert alert--error" role="alert">{saveError}</p> : null}
              {saved ? <p className="alert alert--info" role="status">Profil enregistré.</p> : null}
              <div className="row">
                <button className="button" type="submit" disabled={saving}>{saving ? "Enregistrement..." : "Enregistrer"}</button>
                {identityComplete
                  ? <span className="badge badge--success">Profil complet</span>
                  : <span className="small muted">À compléter : {missing.join(", ")}.</span>}
              </div>
            </form>
          )}
        </div>
      </details>

      <details className="profil-bloc">
        <summary className="profil-bloc__tete">
          <span className="profil-bloc__titre">
            <span className="profil-bloc__nom">Espace professionnel</span>
            <span className="profil-bloc__resume">Médecin ou pharmacien</span>
          </span>
          <span className="profil-bloc__meta">
            {!loading ? <span className="badge badge--info">{proStatus}</span> : null}
            <span className="profil-bloc__chevron" aria-hidden="true" />
          </span>
        </summary>
        <div className="profil-bloc__contenu">
          {loading ? <p className="small muted">Chargement…</p> : (
            <div className="stack stack--tight">
              {hasOfficine ? (
                <>
                  <p className="small muted">
                    Vous êtes déjà rattaché(e) à une officine{officineLabel ? ` (${officineLabel})` : ""}. Un compte ne peut être titulaire que d&apos;une seule officine.
                  </p>
                  <div className="row">
                    <button
                      className="button"
                      type="button"
                      onClick={() => accessSpace("OFFICINE", "/officine")}
                      disabled={switching}
                    >
                      {switching ? "Ouverture..." : "Accéder à mon espace officine"}
                    </button>
                    <a className="button button--ghost" href="/compte/dossier-professionnel?kind=PHARMACIEN">Voir mon dossier</a>
                  </div>
                </>
              ) : demandeOfficineEnAttente ? (
                <>
                  <p className="small muted">
                    Votre demande d&apos;ouverture d&apos;officine{demandeOfficineEnAttente.nom ? ` « ${demandeOfficineEnAttente.nom} »` : ""} est en cours d&apos;examen. Vous serez notifié après décision.
                  </p>
                  <div className="row">
                    <a className="button button--ghost" href="/compte/dossier-professionnel?kind=PHARMACIEN">Voir ma demande</a>
                  </div>
                </>
              ) : isProfessionalValidated ? (
                <>
                  <p className="small muted">
                    Votre dossier {labelKind(dossier?.kind)} est validé. Vous restez dans l&apos;espace patient et pouvez accéder à votre espace professionnel quand vous le souhaitez.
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
                    <a className="button button--ghost" href="/compte/dossier-professionnel">Voir mon dossier</a>
                  </div>
                </>
              ) : hasPendingDossier ? (
                <>
                  <p className="small muted">Votre dossier {labelKind(dossier?.kind)} est en attente de validation. Vous serez notifié après décision.</p>
                  <div className="row">
                    <a className="button button--ghost" href="/compte/dossier-professionnel">Voir mon dossier</a>
                  </div>
                </>
              ) : hasDossier ? (
                <>
                  <p className="small muted">
                    Statut du dossier {labelKind(dossier?.kind)} : <strong>{professionalStatusLabel(dossier?.status ?? "")}</strong>.
                    {dossier?.decisionReason ? ` Motif : ${dossier.decisionReason}` : ""}
                  </p>
                  <div className="row">
                    <a className="button button--ghost" href="/compte/dossier-professionnel">Gérer mon dossier</a>
                  </div>
                </>
              ) : (
                <>
                  <p className="small muted">
                    Vous exercez une profession de santé ? Constituez votre dossier pour accéder à l&apos;espace correspondant après validation.
                  </p>
                  <p className="small muted">Un compte ne peut être titulaire que d&apos;une seule officine.</p>
                  <div className="row">
                    <a className="button button--ghost" href="/compte/dossier-professionnel?kind=MEDECIN">Dossier médecin</a>
                    <a className="button button--ghost" href="/compte/dossier-professionnel?kind=PHARMACIEN">Dossier pharmacien / officine</a>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </details>

      <details className="profil-bloc">
        <summary className="profil-bloc__tete">
          <span className="profil-bloc__titre">
            <span className="profil-bloc__nom">Confidentialité &amp; sécurité</span>
            <span className="profil-bloc__resume">Vos données et l&apos;accès à votre compte</span>
          </span>
          <span className="profil-bloc__chevron" aria-hidden="true" />
        </summary>
        <div className="profil-bloc__contenu">
          <div className="stack stack--tight">
            <p className="small muted">
              ProxyMédoc ne conserve aucune donnée clinique. Vos réservations se limitent aux médicaments, quantités et prix nécessaires au retrait.
            </p>
            <p className="small muted">
              Le mot de passe et les sessions de connexion sont gérés par YowAuth. Pour modifier votre mot de passe ou sécuriser votre compte, utilisez votre compte YowAuth.
            </p>
            <div className="row">
              <a className="button button--ghost" href="/compte/dossier">Voir mon dossier et mon historique</a>
            </div>
          </div>
        </div>
      </details>
    </div>
  );
}
