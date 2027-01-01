"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import {
  landingPathForSpace,
  normalizeClientSpace,
  spaceLabel,
  type ActiveSpace,
  type SpaceEntry,
  type SpacesResponse
} from "@/features/spaces/types";
import { versEspaces } from "@/lib/proxymedoc/mapping";

type Props = {
  activeSpace: ActiveSpace;
  spaces: SpaceEntry[];
};

export function SpaceSelector({ activeSpace, spaces }: Props) {
  const router = useRouter();
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const [open, setOpen] = useState(false);

  // On ne stocke QUE la valeur choisie par l'utilisateur après un switch réussi.
  // Tant qu'elle est nulle, on affiche la prop activeSpace.
  const [overridden, setOverridden] = useState<ActiveSpace | null>(null);
  const current: ActiveSpace = overridden ?? activeSpace;

  const [entries, setEntries] = useState<SpaceEntry[]>(spaces);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ⬇️ L'ancien useEffect de synchro a été SUPPRIMÉ (plus de setState dans un effet)

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const response = await fetch("/api/app/api/auth/contextes", {
          headers: { "X-Active-Space": activeSpace },
          cache: "no-store"
        });
        if (!response.ok || cancelled) return;
        const brut = (await response.json().catch(() => null)) as unknown;
        if (!brut || cancelled) return;
        const data: SpacesResponse = versEspaces(brut, activeSpace);
        if (Array.isArray(data.spaces)) {
          setEntries(
            data.spaces.filter(
              (item): item is SpaceEntry =>
                normalizeClientSpace(item?.space) !== null &&
                typeof item.label === "string" &&
                typeof item.landingPath === "string"
            )
          );
        }
      } catch {
        // Le contexte issu de la session reste affiché.
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [activeSpace]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function switchSpace(space: ActiveSpace) {
    if (space === current) {
      setOpen(false);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/session/space", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ space })
      });
      const data = (await response.json().catch(() => ({}))) as {
        activeSpace?: unknown;
        landingPath?: unknown;
        message?: string;
      };
      if (!response.ok) {
        setError(data.message ?? "Changement d'espace refusé.");
        return;
      }
      const nextSpace = normalizeClientSpace(data.activeSpace) ?? space;
      const landingPath =
        typeof data.landingPath === "string" &&
        data.landingPath.startsWith("/") &&
        !data.landingPath.startsWith("//")
          ? data.landingPath
          : landingPathForSpace(nextSpace);

      setOverridden(nextSpace);   // ✅ mise à jour suite à une action utilisateur
      setOpen(false);
      router.push(landingPath);
      router.refresh();
    } catch {
      setError("Le service est momentanément injoignable. Réessayez dans un instant.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-selector" ref={rootRef}>
      <button
        ref={toggleRef}
        className="space-selector__toggle"
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Espace actif : ${spaceLabel(current)}. Changer d'espace`}
        disabled={busy}
        onClick={() => {
          setError(null);
          setOpen(value => !value);
        }}
      >
        <span className="space-selector__label">{spaceLabel(current)}</span>
        <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false">
          <path
            d="m5 7.5 5 5 5-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open ? (
        <div className="space-selector__panel" id={panelId} role="menu" aria-label="Choisir un espace">
          <p className="space-selector__title">Vos espaces</p>
          {error ? (
            <p className="alert alert--error space-selector__error" role="alert">
              {error}
            </p>
          ) : null}
          {entries.length > 0 ? (
            <ul className="space-selector__list">
              {entries.map(entry => {
                const normalized = normalizeClientSpace(entry.space);
                if (!normalized) return null;
                const isCurrent = normalized === current;
                return (
                  <li key={`${normalized}-${entry.role}`}>
                    <button
                      className={`space-selector__option${isCurrent ? " space-selector__option--active" : ""}`}
                      type="button"
                      role="menuitem"
                      aria-current={isCurrent ? "true" : undefined}
                      disabled={busy}
                      onClick={() => switchSpace(normalized)}
                    >
                      <span className="space-selector__option-label">
                        {entry.label || spaceLabel(normalized)}
                      </span>
                      <span className="space-selector__option-role">
                        {isCurrent ? "Actif" : entry.role || spaceLabel(normalized)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="small muted">
              Aucun autre espace disponible pour votre compte.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}