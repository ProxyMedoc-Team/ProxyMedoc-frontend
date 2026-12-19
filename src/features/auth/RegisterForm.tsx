"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PasswordField } from "@/features/auth/PasswordField";

type RegisterFormProps = {
  next?: string;
};

export function RegisterForm({ next = "/compte" }: RegisterFormProps) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (password !== confirmation) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }
    if (!/^[A-Za-z0-9](?:[A-Za-z0-9._-]{1,30}[A-Za-z0-9])$/.test(username.trim())) {
      setError(
        "Choisissez un identifiant de 3 à 32 caractères (lettres, chiffres, point, tiret ou souligné)."
      );
      return;
    }
    if (!email.trim()) {
      setError("Renseignez un courriel.");
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/session/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim(),
          email: email.trim(),
          phoneNumber: phone.trim(),
          password
        })
      });
      const data = (await response.json().catch(() => ({}))) as {
        message?: string;
        requiresVerification?: boolean;
      };
      if (!response.ok) {
        setError(data.message ?? "Inscription impossible.");
        return;
      }
      if (data.requiresVerification) {
        setNotice(
          data.message ??
            "Compte créé. Vérifiez votre courriel ou votre téléphone, puis connectez-vous."
        );
        return;
      }
      router.push(next);
      router.refresh();
    } catch {
      setError("Le service est momentanément injoignable. Réessayez dans un instant.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="form" onSubmit={onSubmit} aria-busy={pending}>
      <div className="field">
        <label htmlFor="username">Identifiant</label>
        <input
          id="username"
          name="username"
          type="text"
          autoComplete="username"
          minLength={3}
          maxLength={32}
          pattern="[A-Za-z0-9](?:[A-Za-z0-9._-]{1,30}[A-Za-z0-9])"
          required
          value={username}
          onChange={event => setUsername(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="email">Courriel</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={event => setEmail(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="phone">Téléphone</label>
        <input
          id="phone"
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          placeholder="+237 6XX XXX XXX"
          value={phone}
          onChange={event => setPhone(event.target.value)}
        />
      </div>
      <PasswordField
        id="new-password"
        name="password"
        label="Mot de passe"
        autoComplete="new-password"
        minLength={8}
        required
        hint="8 caractères minimum."
        value={password}
        onChange={event => setPassword(event.target.value)}
      />
      <PasswordField
        id="confirm-password"
        name="confirmation"
        label="Confirmer le mot de passe"
        autoComplete="new-password"
        minLength={8}
        required
        value={confirmation}
        onChange={event => setConfirmation(event.target.value)}
      />
      {error ? (
        <p className="alert alert--error" role="alert" aria-live="polite">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="alert alert--info" role="status" aria-live="polite">
          {notice}
        </p>
      ) : null}
      <button className="button button--primary button--block" type="submit" disabled={pending}>
        {pending ? "Création…" : "Créer mon compte"}
      </button>
      <p className="small muted">
        En créant un compte, vous acceptez que Proxymedoc transmette à l&apos;officine choisie les
        informations nécessaires à votre réservation.
      </p>
    </form>
  );
}
