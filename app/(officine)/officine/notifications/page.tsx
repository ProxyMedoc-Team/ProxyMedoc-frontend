import type { Metadata } from "next";
import Link from "next/link";
import { EnableAlerts } from "@/features/notifications/EnableAlerts";
import { NotificationsScreen } from "@/features/notifications/NotificationsScreen";
import type { AppNotification } from "@/features/notifications/types";
import { authedBackendFetch } from "@/lib/backendSession";
import { requireSession } from "@/lib/dal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Notifications officine"
};

export default async function OfficineNotificationsPage() {
  const session = await requireSession();
  const result = await authedBackendFetch<AppNotification[]>(
    session,
    "/api/notifications?limit=50",
    "OFFICINE"
  );

  return (
    <div className="stack">
      <Link className="small" href="/officine">
        ← File d&apos;attente
      </Link>
      {result.ok ? (
        <>
          <NotificationsScreen space="OFFICINE" initialNotifications={result.data} />
          <section className="card stack stack--tight">
            <h2>Alertes sur cet appareil</h2>
            <EnableAlerts space="OFFICINE" />
          </section>
        </>
      ) : result.status === 403 ? (
        <p className="alert alert--error" role="alert">
          Votre compte n&apos;est pas rattaché à une officine.
        </p>
      ) : (
        <p className="alert alert--error" role="alert">
          Les notifications de l&apos;officine ne peuvent pas être chargées pour le moment.
        </p>
      )}
    </div>
  );
}
