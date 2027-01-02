import type { Metadata } from "next";
import Link from "next/link";
import { RepondreInvitation } from "@/features/invitations/RepondreInvitation";
import { formatDateTime } from "@/features/reservations/types";
import { roleOfficineLabel, statutInvitationLabel } from "@/lib/proxymedoc/mapping";
import { requireSession } from "@/lib/dal";
import { lireInvitations } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mes invitations"
};

export default async function InvitationsPage() {
  const session = await requireSession();
  const result = await lireInvitations(session);
  const invitations = result.ok ? result.data : [];

  return (
    <div className="espace espace--serre">
      <Link className="espace__retour" href="/compte">
        ← Mon compte
      </Link>

      <header className="espace__tete">
        <h1>Mes invitations</h1>
        <p className="espace__note">
          Une officine vous invite à rejoindre son équipe. Après acceptation, elle apparaît dans le
          sélecteur d&apos;espace en haut de page.
        </p>
      </header>

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          Vos invitations ne peuvent pas être chargées pour le moment.
        </p>
      ) : invitations.length === 0 ? (
        <div className="empty">
          Aucune invitation en attente.
          <span className="small muted"> Un titulaire d&apos;officine peut vous inviter par email.</span>
        </div>
      ) : (
        <section className="stack" aria-label="Invitations en attente">
          {invitations.map(invitation => (
            <article className="encart encart--large" key={invitation.id}>
              <div className="detail__ligne-haute">
                <h2>{invitation.pharmacieNom ?? `Officine n° ${invitation.pharmacieId}`}</h2>
                <span className="badge badge--warning">
                  {statutInvitationLabel(invitation.statut)}
                </span>
              </div>
              <dl className="detail__chiffres">
                <div>
                  <dt>Rôle proposé</dt>
                  <dd>{roleOfficineLabel(invitation.role)}</dd>
                </div>
                <div>
                  <dt>Invité le</dt>
                  <dd>{formatDateTime(invitation.dateInvitation)}</dd>
                </div>
              </dl>
              <RepondreInvitation
                invitationId={invitation.id}
                pharmacieNom={invitation.pharmacieNom ?? `l'officine n° ${invitation.pharmacieId}`}
              />
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
