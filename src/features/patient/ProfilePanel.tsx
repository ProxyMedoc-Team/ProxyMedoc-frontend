"use client";

import { useEffect, useState } from "react";

type Membership = {
  space?: string;
  role?: string;
  status?: string;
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch("/api/session/me", { cache: "no-store" });
        const data = (await response.json().catch(() => ({}))) as {
          message?: string;
          profile?: unknown;
          memberships?: unknown;
        };
        if (cancelled) return;
        if (!response.ok) {
          setError(data.message ?? "Le profil est momentanément indisponible.");
          return;
        }
        setProfile(asRecord(data.profile));
        setMemberships(membershipsOf(data.memberships));
      } catch {
        if (!cancelled) setError("Le profil est momentanément indisponible.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const name = text(profile, ["displayName", "name", "fullName", "username"]);
  const email = text(profile, ["email", "mail"]);
  const phone = text(profile, ["phone", "phoneNumber", "mobile"]);

  return (
    <div className="card stack">
      {loading ? <p className="small muted">Chargement de votre profil…</p> : null}

      {error ? (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      ) : null}

      {!loading && !error ? (
        <>
          <dl className="detail-grid">
            <dt>Nom</dt>
            <dd>{name ?? "Non renseigné"}</dd>
            <dt>Courriel</dt>
            <dd>{email ?? "Non renseigné"}</dd>
            <dt>Téléphone</dt>
            <dd>{phone ?? "Non renseigné"}</dd>
          </dl>

          {memberships.length > 0 ? (
            <div className="stack stack--tight">
              <h2>Espaces</h2>
              <ul className="tag-list">
                {memberships.map((membership, index) => (
                  <li className="tag" key={`${membership.space}-${membership.role}-${index}`}>
                    {membership.space ?? "Espace"}
                    {membership.role ? ` · ${membership.role}` : ""}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : null}

      {actorId ? (
        <p className="small muted">
          Référence de compte : <code>{actorId}</code>
        </p>
      ) : null}

      <p className="small muted">
        La modification des informations personnelles sera disponible dans une prochaine étape.
      </p>
    </div>
  );
}
