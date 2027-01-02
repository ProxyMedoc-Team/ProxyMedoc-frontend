import type { Metadata } from "next";
import Link from "next/link";
import { FluxNotifications } from "@/features/notifications/FluxNotifications";
import { NotificationsScreen } from "@/features/notifications/NotificationsScreen";
import { lireNotifications } from "@/lib/proxymedoc/serveur";
import { requireSession } from "@/lib/dal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Notifications"
};

export default async function PatientNotificationsPage() {
  const session = await requireSession();
  const result = await lireNotifications(session, "MOI");

  return (
    <div className="espace espace--serre notifications-page">
      <Link className="espace__retour" href="/compte">
        ← Tableau de bord
      </Link>
      {result.ok ? (
        <>
          <NotificationsScreen space="MOI" initialNotifications={result.data} />
          <FluxNotifications next="/compte/notifications" />
          <section className="encart alertes-appareil">
            <h2>Alertes sur cet appareil</h2>
            <p className="small muted">
              Les alertes poussées sur le téléphone ne sont pas encore proposées : vos notifications
              arrivent ici et sur la cloche de l&apos;en-tête.
            </p>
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
