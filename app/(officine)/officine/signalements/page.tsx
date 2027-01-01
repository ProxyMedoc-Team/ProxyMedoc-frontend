import type { Metadata } from "next";
import Link from "next/link";
import { SignalementActions } from "@/features/pharmacy/SignalementActions";
import { requireSession } from "@/lib/dal";
import { lireSignalementsOfficine } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Signalements" };

type PageProps = { searchParams: Promise<{ statut?: string | string[]; page?: string | string[] }> };
function one(v: string | string[] | undefined) { return (Array.isArray(v) ? v[0] : v)?.trim() ?? ""; }

const FILTRES = [
  { label: "Tous", value: "" },
  { label: "Ouverts", value: "OUVERT" },
  { label: "Traités", value: "TRAITE" }
];

function libelleType(type: string | null) {
  if (type === "PRIX_INCORRECT") return "Prix incorrect";
  if (type === "PRODUIT_INDISPONIBLE") return "Produit indisponible";
  if (type === "INFO_INCORRECTE") return "Information incorrecte";
  return type ?? "Signalement";
}

export default async function SignalementsOfficinePage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const statut = one(sp.statut);
  const page = Math.max(0, Number(one(sp.page) || "0") || 0);
  const session = await requireSession();
  const result = await lireSignalementsOfficine(session, { statut: statut || undefined, page, taille: 20 });

  return (
    <div className="espace espace--serre">
      <header className="espace__tete">
        <div>
          <h1>Signalements.</h1>
          <p className="espace__lead">Retours des patients sur votre officine. L&apos;identité du patient n&apos;est pas affichée.</p>
        </div>
      </header>

      <nav className="tabs" aria-label="Filtrer les signalements">
        {FILTRES.map(f => {
          const active = statut === f.value;
          const href = f.value ? `/officine/signalements?statut=${encodeURIComponent(f.value)}` : "/officine/signalements";
          return (
            <Link key={f.value || "all"} className={`tab${active ? " tab--active" : ""}`} href={href} aria-current={active ? "page" : undefined}>
              {f.label}
            </Link>
          );
        })}
      </nav>

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          {result.status === 403
            ? "Votre compte n'a pas accès aux signalements de cette officine."
            : "Les signalements ne peuvent pas être chargés pour le moment."}
        </p>
      ) : result.data.items.length === 0 ? (
        <div className="empty">Aucun signalement {statut ? "pour ce filtre" : "pour le moment"}.</div>
      ) : (
        <ul className="lignes">
          {result.data.items.map(s => (
            <li className="ligne" key={s.id} style={{ alignItems: "flex-start" }}>
              <span className="ligne__texte">
                <strong>{libelleType(s.type)}</strong>
                <span>{s.message ?? "—"}</span>
                {s.reponse ? <span className="small muted">Réponse : {s.reponse}</span> : null}
                <span className="small muted">
                  {s.creeLe ? new Date(s.creeLe).toLocaleString("fr-FR") : ""}
                  {s.offreId ? ` · offre #${s.offreId}` : ""}
                </span>
              </span>
              <span style={{ minWidth: 220 }}>
                <span className={`badge ${s.statut === "TRAITE" ? "badge--success" : "badge--warning"}`}>{s.statut === "TRAITE" ? "Traité" : "Ouvert"}</span>
                {s.statut !== "TRAITE" ? <SignalementActions signalementId={s.id} statut={s.statut} /> : null}
              </span>
            </li>
          ))}
        </ul>
      )}

      {result.ok && result.data.pages > 1 ? (
        <div className="row" style={{ marginTop: 16 }}>
          {result.data.page > 0 ? <Link className="button button--ghost" href={`/officine/signalements?${new URLSearchParams({ ...(statut ? { statut } : {}), page: String(result.data.page - 1) }).toString()}`}>← Précédent</Link> : null}
          {result.data.page + 1 < result.data.pages ? <Link className="button button--ghost" href={`/officine/signalements?${new URLSearchParams({ ...(statut ? { statut } : {}), page: String(result.data.page + 1) }).toString()}`}>Suivant →</Link> : null}
          <span className="small muted">Page {result.data.page + 1} / {result.data.pages}</span>
        </div>
      ) : null}
    </div>
  );
}
