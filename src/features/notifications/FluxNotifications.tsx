"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { extraireEvenementsSse } from "@/lib/proxymedoc/sse";

/** NOT-03 : flux SSE via fetch (le BFF ajoute le jeton de session, EventSource ne peut pas d'en-tête). */
export function FluxNotifications({ next = "/compte/notifications" }: { next?: string }) {
  const router = useRouter();
  const [etat, setEtat] = useState<"connexion" | "connecte" | "reconnexion">("connexion");

  useEffect(() => {
    let arrete = false;
    let controller: AbortController | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let buffer = "";

    async function ouvrir() {
      if (arrete) return;
      setEtat("connexion");
      controller = new AbortController();
      try {
        const response = await fetch("/api/app/api/notifications/flux", {
          headers: { Accept: "text/event-stream", "X-Active-Space": "MOI" },
          cache: "no-store",
          signal: controller.signal
        });
        if (response.status === 401) {
          router.push(`/session-expiree?next=${encodeURIComponent(next)}`);
          return;
        }
        if (!response.ok || !response.body) throw new Error("Flux indisponible");
        setEtat("connecte");
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        while (!arrete) {
          const { done, value } = await reader.read();
          if (done) break;
          const analyse = extraireEvenementsSse(buffer + decoder.decode(value, { stream: true }));
          buffer = analyse.reste;
          // Le signal ne porte que { type, date } : on relit /me via le rafraîchissement serveur.
          if (analyse.evenements.some(e => e.event === "notification")) router.refresh();
        }
      } catch {
        // Arrêt du composant ou coupure réseau : le bloc ci-dessous programme une reconnexion.
      }
      if (arrete) return;
      setEtat("reconnexion");
      controller = null;
      timer = setTimeout(() => void ouvrir(), 5000);
    }

    void ouvrir();
    return () => {
      arrete = true;
      if (timer) clearTimeout(timer);
      controller?.abort();
    };
  }, [router, next]);

  return (
    <p className="small muted" role="status" aria-live="polite">
      {etat === "connecte"
        ? "Mises à jour en temps réel actives."
        : etat === "connexion" ? "Connexion au flux…" : "Reconnexion au flux…"}
    </p>
  );
}
