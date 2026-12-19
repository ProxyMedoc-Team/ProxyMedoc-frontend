import type { Metadata } from "next";
import Link from "next/link";
import { EnableAlerts } from "@/features/notifications/EnableAlerts";
import { NotificationsScreen } from "@/features/notifications/NotificationsScreen";
import type { AppNotification } from "@/features/notifications/types";
import { authedBackendFetch } from "@/lib/backendSession";
import { requireSession } from "@/lib/dal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Notifications"
};

export default async function PatientNotificationsPage() {
  const session = await requireSession();
  const result = await authedBackendFetch<AppNotification[]>(
    session,
    "/api/notifications?space=MOI&limit=50"
  );

  return (
    <div className="stack">
      <Link className="small" href="/compte">
        ← Tableau de bord
      </Link>
      {result.ok ? (
        <>
          <NotificationsScreen space="MOI" initialNotifications={result.data} />
          <section className="card stack stack--tight">
            <h2>Alertes sur cet appareil</h2>
            <EnableAlerts space="MOI" />
          </section>
        </>
      ) : (
        <p className="alert alert--error" role="alert">
          Vos notifications ne peuvent pas être chargées pour le moment.
        </p>
      )}
    </div>
  );
}
