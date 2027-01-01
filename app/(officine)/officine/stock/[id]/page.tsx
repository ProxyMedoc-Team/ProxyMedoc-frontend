import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StockActions, type StockView } from "@/features/pharmacy/StockActions";
import { formatDateTime, formatFcfa } from "@/features/reservations/types";
import { requireSession } from "@/lib/dal";
import { lireMouvementsOffre, lireOffre } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Détail du stock" };

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
};

const MOUVEMENTS: Record<string, { libelle: string; ton: string }> = {
  ENTREE: { libelle: "Réception", ton: "badge--success" },
  SORTIE: { libelle: "Sortie", ton: "badge--warning" },
  AJUSTEMENT: { libelle: "Ajustement", ton: "badge--info" },
  INVENTAIRE: { libelle: "Inventaire", ton: "badge--info" },
  REPRISE: { libelle: "Reprise", ton: "badge--muted" }
};

function mouvement(type: string) {
  return MOUVEMENTS[type.toUpperCase()] ?? { libelle: type, ton: "badge--muted" };
}

function etatStock(stock: StockView) {
  if (!stock.active) return { libelle: "Désactivée", ton: "badge--muted" };
  if (stock.indicateur === "NON_DELIVRABLE") return { libelle: "Non délivrable", ton: "badge--muted" };
  if (stock.indicateur === "RUPTURE" || stock.availableQuantity <= 0) return { libelle: "En rupture", ton: "badge--danger" };
  if (stock.indicateur === "STOCK_FAIBLE" || stock.belowThreshold) return { libelle: "Stock faible", ton: "badge--warning" };
  return { libelle: "Disponible", ton: "badge--success" };
}

export default async function StockDetailPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const sp = await searchParams;
  const pageRaw = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const page = Math.max(0, Number(pageRaw ?? "0") || 0);
  const session = await requireSession();
  const [offreResult, mouvementsResult] = await Promise.all([
    lireOffre(session, id),
    lireMouvementsOffre(session, id, { page, taille: 20 })
  ]);

  if (!offreResult.ok && offreResult.status === 404) notFound();

  return (
    <div className="espace espace--serre">
      <Link className="espace__retour" href="/officine/stock">
        ← Stock
      </Link>

      {!offreResult.ok ? (
        <p className="alert alert--error" role="alert">
          {offreResult.status === 403
            ? "Votre compte n'a pas accès à cette offre."
            : "Cette offre ne peut pas être chargée pour le moment."}
        </p>
      ) : (
        <>
          {(() => {
            const stock = offreResult.data;
            const etat = etatStock(stock);
            return (
              <section className="encart encart--large">
                <div className="detail__ligne-haute">
                  <div>
                    <h1>{stock.medicineName}</h1>
                    <p className="small muted">
                      {[stock.dosage, stock.form, formatFcfa(stock.priceFcfa)].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <span className={`badge ${etat.ton}`}>{etat.libelle}</span>
                </div>
                <dl className="detail__chiffres">
                  <div><dt>Physique</dt><dd>{stock.physicalQuantity}</dd></div>
                  <div><dt>Bloqué</dt><dd>{stock.blockedQuantity}</dd></div>
                  <div><dt>Disponible</dt><dd>{stock.availableQuantity}</dd></div>
                  <div><dt>Seuil d&apos;alerte</dt><dd>{stock.alertThreshold}</dd></div>
                </dl>
                <p className="small muted">
                  Publiée : {stock.published ? "oui" : "non"} · Délivrable : {stock.deliverable ? "oui" : "non"}
                </p>
                <StockActions stock={stock} />
              </section>
            );
          })()}

          <section className="encart encart--large">
            <h2>Historique des mouvements</h2>
            {!mouvementsResult.ok ? (
              <p className="alert alert--error" role="alert">L&apos;historique ne peut pas être chargé pour le moment.</p>
            ) : mouvementsResult.data.items.length === 0 ? (
              <p className="muted">Aucun mouvement enregistré pour cette offre.</p>
            ) : (
              <>
                <ul className="mouvements">
                  {mouvementsResult.data.items.map(movement => {
                    const type = mouvement(movement.type);
                    return (
                      <li className="mouvement" key={movement.id}>
                        <span className={`badge ${type.ton} mouvement__type`}>{type.libelle}</span>
                        <span className="mouvement__texte">
                          <strong>{movement.quantity > 0 && movement.type !== "INVENTAIRE" ? `${movement.type === "SORTIE" ? "-" : movement.type === "ENTREE" ? "+" : ""}${movement.quantity}` : movement.quantity}</strong>
                          <span>
                            {movement.before !== null && movement.after !== null
                              ? ` · ${movement.before} → ${movement.after}`
                              : ""}
                            {movement.reason ? ` · ${movement.reason}` : ""}
                          </span>
                        </span>
                        <span className="mouvement__date">{formatDateTime(movement.date)}</span>
                      </li>
                    );
                  })}
                </ul>
                <div className="row" style={{ marginTop: 12 }}>
                  {mouvementsResult.data.page > 0 ? (
                    <Link className="button button--ghost" href={`/officine/stock/${encodeURIComponent(id)}?page=${mouvementsResult.data.page - 1}`}>← Précédent</Link>
                  ) : null}
                  {mouvementsResult.data.page + 1 < mouvementsResult.data.pages ? (
                    <Link className="button button--ghost" href={`/officine/stock/${encodeURIComponent(id)}?page=${mouvementsResult.data.page + 1}`}>Suivant →</Link>
                  ) : null}
                  <span className="small muted">Page {mouvementsResult.data.page + 1} / {Math.max(1, mouvementsResult.data.pages)}</span>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
