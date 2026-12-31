import type { Metadata } from "next";
import Link from "next/link";
import { NotificationsScreen } from "@/features/notifications/NotificationsScreen";
import { lireNotifications } from "@/lib/proxymedoc/serveur";
import { requireSession } from "@/lib/dal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Notifications officine"
};

export default async function OfficineNotificationsPage() {
  const session = await requireSession();
  const result = await lireNotifications(session, "OFFICINE");

  return (
    <div className="espace espace--serre notifications-page">
      <Link className="espace__retour" href="/officine">
        ← File d&apos;attente
      </Link>
      {result.ok ? (
        <>
          <NotificationsScreen space="OFFICINE" initialNotifications={result.data} />
          <section className="encart alertes-appareil">
            <h2>Alertes sur cet appareil</h2>
            <p className="small muted">
              Les alertes poussées sur le téléphone ne sont pas encore proposées : vos notifications
              arrivent ici et sur la cloche de l&apos;en-tête.
            </p>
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
