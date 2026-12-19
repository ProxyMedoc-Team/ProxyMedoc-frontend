"use client";

import { useState, type ChangeEvent } from "react";

type Props = {
  id: string;
  name: string;
  label: string;
  autoComplete: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  minLength?: number;
  required?: boolean;
  hint?: string;
};

export function PasswordField({
  id,
  name,
  label,
  autoComplete,
  value,
  onChange,
  minLength,
  required,
  hint
}: Props) {
  const [visible, setVisible] = useState(false);
  const hintId = hint ? `${id}-hint` : undefined;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="field__control">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          minLength={minLength}
          required={required}
          value={value}
          onChange={onChange}
          aria-describedby={hintId}
        />
        <button
          className="field__toggle"
          type="button"
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          aria-pressed={visible}
          onClick={() => setVisible(current => !current)}
        >
          {visible ? "Masquer" : "Afficher"}
        </button>
      </div>
      {hint ? (
        <span className="field__hint" id={hintId}>
          {hint}
        </span>
      ) : null}
    </div>
  );
}
