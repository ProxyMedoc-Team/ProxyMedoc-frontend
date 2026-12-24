"use client";

import { useState, useTransition } from "react";

type Props = {
  space: "MOI" | "OFFICINE";
};

type PushState = "idle" | "unsupported" | "denied" | "subscribed" | "error";

function urlBase64ToUint8Array(value: string): ArrayBuffer {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const buffer = new ArrayBuffer(raw.length);
  const bytes = new Uint8Array(buffer);
  for (let index = 0; index < raw.length; index++) {
    bytes[index] = raw.charCodeAt(index);
  }
  return buffer;
}

export function EnableAlerts({ space }: Props) {
  const [state, setState] = useState<PushState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function enable() {
    setMessage(null);
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setState("unsupported");
      setMessage("Les alertes push ne sont pas disponibles sur ce navigateur.");
      return;
    }
    startTransition(async () => {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState("denied");
        setMessage("Les notifications du navigateur sont désactivées.");
        return;
      }
      try {
        const keyResponse = await fetch("/api/app/api/notifications/push/public-key", {
          cache: "no-store"
        });
        if (!keyResponse.ok) throw new Error("public-key");
        const keyPayload = (await keyResponse.json()) as { publicKey?: string };
        if (!keyPayload.publicKey) throw new Error("public-key");
        const registration = await navigator.serviceWorker.ready;
        const existing = await registration.pushManager.getSubscription();
        const subscription =
          existing ??
          (await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(keyPayload.publicKey)
          }));
        const payload = subscription.toJSON();
        const response = await fetch("/api/app/api/notifications/push/subscriptions", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Active-Space": space },
          body: JSON.stringify({
            endpoint: payload.endpoint,
            keys: payload.keys
          })
        });
        if (!response.ok && response.status !== 201) throw new Error("subscription");
        setState("subscribed");
        setMessage("Alertes activées sur cet appareil.");
      } catch {
        setState("error");
        setMessage("Impossible d'activer les alertes pour le moment.");
      }
    });
  }

  if (state === "subscribed") {
    return <p className="small muted">{message}</p>;
  }

  return (
    <div className="stack stack--tight">
      <button className="button button--ghost" type="button" onClick={enable} disabled={pending}>
        {pending ? "Activation…" : "Activer les alertes sur cet appareil"}
      </button>
      <p className="small muted">
        {message ??
          `Recevez une alerte neutre lorsqu'une activité concerne votre espace ${
            space === "OFFICINE" ? "officine" : "patient"
          }.`}
      </p>
    </div>
  );
}
