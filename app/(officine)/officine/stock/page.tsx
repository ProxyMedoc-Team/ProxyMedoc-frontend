import type { Metadata } from "next";
import { AjoutProduit } from "@/features/pharmacy/AjoutProduit";
import { StockActions, type StockView } from "@/features/pharmacy/StockActions";
import { formatDateTime, formatFcfa } from "@/features/reservations/types";
import { requireSession } from "@/lib/dal";
import { lireMouvements, lireStock } from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Stock officine" };

type Etat = { libelle: string; ton: string; carte: string };

function etatStock(stock: StockView): Etat {
  if (!stock.active) return { libelle: "Désactivée", ton: "badge--muted", carte: "stock-carte--bloque" };
  if (stock.indicateur === "NON_DELIVRABLE") {
    return { libelle: "Non délivrable", ton: "badge--muted", carte: "stock-carte--bloque" };
  }
  if (stock.indicateur === "RUPTURE" || stock.availableQuantity <= 0) {
    return { libelle: "En rupture", ton: "badge--danger", carte: "stock-carte--rupture" };
  }
  if (stock.indicateur === "STOCK_FAIBLE" || stock.belowThreshold) {
    return { libelle: "Stock faible", ton: "badge--warning", carte: "stock-carte--faible" };
  }
  return { libelle: "Disponible", ton: "badge--success", carte: "" };
}

function jauge(stock: StockView) {
  const reference = Math.max(stock.alertThreshold * 3, stock.physicalQuantity, 1);
  return `${Math.round(Math.min(1, Math.max(0, stock.availableQuantity) / reference) * 100)}%`;
}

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

export default async function StockPage() {
  const session = await requireSession();
  // GET /api/officine/offres puis les derniers mouvements de chaque offre.
  const result = await lireStock(session);
  const historyResult = result.ok ? await lireMouvements(session, result.data) : null;

  return (
    <div className="espace espace--serre">
      <header className="espace__tete">
        <div>
          <h1>Votre stock, en direct.</h1>
          <p className="espace__lead">Le patient ne voit que la disponibilité, jamais les quantités.</p>
        </div>
        {result.ok && result.data.length > 0 ? <AjoutProduit /> : null}
      </header>

      {result.ok && result.data.length === 0 ? <AjoutProduit ouvertParDefaut /> : null}

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          {result.status === 403
            ? "Votre compte n'a pas accès au stock de cette officine."
            : "Le stock ne peut pas être chargé pour le moment."}
        </p>
      ) : result.data.length === 0 ? (
        <div className="empty">Aucun produit enregistré dans le stock. Ajoutez votre premier produit ci-dessus.</div>
      ) : (
        <ul className="stock-grille">
          {result.data.map(stock => {
            const etat = etatStock(stock);
            return (
              <li className={`stock-carte ${etat.carte}`} key={stock.medicineId}>
                <div className="stock-carte__tete">
                  <div>
                    <h2>{stock.medicineName}</h2>
                    <span className="small muted">
                      {[stock.dosage, stock.form, formatFcfa(stock.priceFcfa)].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                  <span className={`badge ${etat.ton}`}>{etat.libelle}</span>
                </div>
                <dl className="stock-carte__chiffres">
                  <div>
                    <dt>Physique</dt>
                    <dd>{stock.physicalQuantity}</dd>
                  </div>
                  <div>
                    <dt>Bloqué</dt>
                    <dd>{stock.blockedQuantity}</dd>
                  </div>
                  <div className="stock-carte__dispo">
                    <dt>Disponible</dt>
                    <dd>{stock.availableQuantity}</dd>
                  </div>
                </dl>
                <div className="stock-carte__jauge">
                  <span className="stock-jauge" aria-hidden="true">
                    <span style={{ width: jauge(stock) }} />
                  </span>
                  <span className="small muted">Seuil d&apos;alerte : {stock.alertThreshold}</span>
                </div>
                <StockActions stock={stock} />
              </li>
            );
          })}
        </ul>
      )}

      {historyResult?.ok ? (
        <section className="encart encart--large">
          <h2>Historique des mouvements</h2>
          {historyResult.data.length === 0 ? (
            <p className="muted">Aucun mouvement enregistré.</p>
          ) : (
            <ul className="mouvements">
              {historyResult.data.map(movement => {
                const type = mouvement(movement.type);
                return (
                  <li className="mouvement" key={movement.id}>
                    <span className={`badge ${type.ton} mouvement__type`}>{type.libelle}</span>
                    <span className="mouvement__texte">
                      <strong>{movement.medicineName}</strong>
                      <span>
                        {movement.before !== null && movement.after !== null
                          ? `${movement.before} → ${movement.after}`
                          : movement.quantity}
                        {movement.reason ? ` · ${movement.reason}` : ""}
                      </span>
                    </span>
                    <span className="mouvement__date">{formatDateTime(movement.date)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
