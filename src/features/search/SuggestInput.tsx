"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent as ReactKeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import type { MedicineSuggestion, PharmacySuggestion } from "@/features/search/types";

type SuggestionKind = "medicine" | "pharmacy";

type Suggestion = {
  id: string;
  label: string;
  hint: string | null;
  href: string;
};

type SuggestInputProps = {
  kind: SuggestionKind;
  placeholder: string;
  defaultCity?: string;
  /** Texte de départ, par exemple saisi sur la page d'accueil (paramètre « q »). */
  defaultQuery?: string;
};

const CITIES = ["Douala", "Yaoundé"];
const MIN_CHARS = 3;
const DEBOUNCE_MS = 300;
const OFFLINE_MESSAGE = "Une connexion est nécessaire pour rechercher.";
const UNAVAILABLE_MESSAGE =
  "Les suggestions sont momentanément indisponibles. Réessayez dans quelques instants.";
const RATE_LIMIT_MESSAGE = "Trop de recherches en peu de temps. Patientez quelques instants.";

function endpoint(kind: SuggestionKind): string {
  return kind === "medicine" ? "/api/search/suggest" : "/api/search/pharmacies";
}

function medicineHref(groupingKey: string, city: string, name: string): string {
  // Le backend cherche par texte (q) ; groupingKey isole ensuite le bon dosage et la bonne forme.
  const params = new URLSearchParams({ q: name, groupingKey });
  if (city) params.set("city", city);
  return `/medicaments?${params.toString()}`;
}

function toSuggestions(kind: SuggestionKind, data: unknown, city: string): Suggestion[] {
  if (!Array.isArray(data)) return [];
  if (kind === "medicine") {
    return (data as MedicineSuggestion[]).map(item => ({
      id: item.groupingKey,
      label: item.name,
      hint: [item.dci, item.form, item.dosage].filter(Boolean).join(" · "),
      href: medicineHref(item.groupingKey, city, item.name)
    }));
  }
  return (data as PharmacySuggestion[]).map(item => ({
    id: item.id,
    label: item.name,
    hint: [item.district, item.city].filter(Boolean).join(" · "),
    href: `/officines/${item.id}`
  }));
}

export function SuggestInput({ kind, placeholder, defaultCity = "", defaultQuery = "" }: SuggestInputProps) {
  const router = useRouter();
  const inputId = useId();
  const listId = `${inputId}-list`;
  const containerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [query, setQuery] = useState(defaultQuery);
  const [city, setCity] = useState(defaultCity);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    abortRef.current?.abort();

    const trimmed = query.trim();
    if (trimmed.length < MIN_CHARS) {
      return;
    }

    timerRef.current = setTimeout(() => {
      const controller = new AbortController();
      abortRef.current = controller;
      const params = new URLSearchParams({ q: trimmed });
      if (city) params.set("city", city);

      function showError(message: string) {
        setItems([]);
        setOpen(false);
        setSearched(false);
        setLoading(false);
        setError(message);
      }

      if (!navigator.onLine) {
        showError(OFFLINE_MESSAGE);
        return;
      }

      fetch(`${endpoint(kind)}?${params.toString()}`, {
        signal: controller.signal,
        headers: { Accept: "application/json" }
      })
        .then(async response => {
          if (controller.signal.aborted) return;
          if (response.status === 401) {
            const next = kind === "medicine" ? "/rechercher" : "/officines";
            router.push(`/session-expiree?next=${encodeURIComponent(next)}`);
            return;
          }
          if (!response.ok) {
            showError(response.status === 429 ? RATE_LIMIT_MESSAGE : UNAVAILABLE_MESSAGE);
            return;
          }
          const data = (await response.json()) as unknown;
          if (controller.signal.aborted) return;
          setItems(toSuggestions(kind, data, city));
          setActive(-1);
          setOpen(true);
          setSearched(true);
          setLoading(false);
          setError(null);
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          showError(navigator.onLine ? UNAVAILABLE_MESSAGE : OFFLINE_MESSAGE);
        });
    }, DEBOUNCE_MS);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [kind, query, city, router]);

  function updateQuery(next: string) {
    setQuery(next);
    setError(null);
    if (next.trim().length < MIN_CHARS) {
      setItems([]);
      setOpen(false);
      setActive(-1);
      setSearched(false);
      setLoading(false);
    } else {
      setLoading(true);
    }
  }

  function updateCity(next: string) {
    setCity(next);
    setError(null);
    if (query.trim().length >= MIN_CHARS) {
      setLoading(true);
      setActive(-1);
    }
  }

  function select(item: Suggestion) {
    setOpen(false);
    router.push(item.href);
  }

  function onKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!open || items.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive(current => (current + 1) % items.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(current => (current <= 0 ? items.length - 1 : current - 1));
    } else if (event.key === "Enter" && active >= 0 && active < items.length) {
      event.preventDefault();
      select(items[active]);
    }
  }

  const trimmed = query.trim();
  let status = "Sélectionnez un résultat dans la liste.";
  if (loading) {
    status = "Recherche…";
  } else if (trimmed.length > 0 && trimmed.length < MIN_CHARS) {
    status = `${MIN_CHARS} caractères minimum.`;
  } else if (error) {
    status = error;
  } else if (searched && items.length === 0) {
    status =
      kind === "medicine"
        ? "Aucun médicament trouvé. Vérifiez l'orthographe."
        : "Aucune pharmacie trouvée. Vérifiez l'orthographe.";
  }

  return (
    <div className="search-bar suggest" role="search">
      <div className="suggest__field" ref={containerRef}>
        <label className="visually-hidden" htmlFor={inputId}>
          {placeholder}
        </label>
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          placeholder={placeholder}
          value={query}
          autoComplete="off"
          onChange={event => updateQuery(event.target.value)}
          onFocus={() => {
            if (items.length > 0) setOpen(true);
          }}
          onKeyDown={onKeyDown}
        />
        {open && items.length > 0 ? (
          <ul className="suggest__list" id={listId} role="listbox" aria-label="Suggestions">
            {items.map((item, index) => (
              <li
                key={item.id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                className="suggest__option"
                data-active={index === active}
                onMouseEnter={() => setActive(index)}
                onMouseDown={event => event.preventDefault()}
                onClick={() => select(item)}
              >
                <span className="suggest__label">{item.label}</span>
                {item.hint ? <span className="suggest__hint">{item.hint}</span> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <label className="visually-hidden" htmlFor={`${inputId}-city`}>
        Ville
      </label>
      <select
        id={`${inputId}-city`}
        value={city}
        onChange={event => updateCity(event.target.value)}
      >
        <option value="">Toutes les villes</option>
        {CITIES.map(item => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
      <p className="suggest__status small muted" aria-live="polite">
        {status}
      </p>
    </div>
  );
}
