"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  prescriptionId: string;
  partielles: boolean;
  localise: boolean;
};

/** Demande la position du navigateur pour trier la couverture par distance (REC-03). */
export function LocaliserCouverture({ prescriptionId, partielles, localise }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function utiliserPosition() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setError("La géolocalisation n'est pas disponible sur cet appareil.");
      return;
    }
    setPending(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const params = new URLSearchParams();
        params.set("lat", String(Math.round(coords.latitude * 1e6) / 1e6));
        params.set("lon", String(Math.round(coords.longitude * 1e6) / 1e6));
        if (partielles) params.set("partielles", "true");
        router.replace(`/compte/prescriptions/${encodeURIComponent(prescriptionId)}?${params.toString()}`);
      },
      () => {
        setPending(false);
        setError("Position indisponible : la couverture reste affichée sans distance.");
      },
      { timeout: 8000, maximumAge: 600000 }
    );
  }

  return (
    <div className="row">
      <button className="button button--contour" type="button" onClick={utiliserPosition} disabled={pending}>
        {pending ? "Localisation…" : localise ? "Actualiser ma position" : "Trier par proximité"}
      </button>
      {error ? <span className="small muted" role="status">{error}</span> : null}
    </div>
  );
}
