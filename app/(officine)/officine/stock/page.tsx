import type { Metadata } from "next";
import Link from "next/link";
import { StockActions, type StockView } from "@/features/pharmacy/StockActions";
import { formatDateTime } from "@/features/reservations/types";
import { authedBackendFetch } from "@/lib/backendSession";
import { requireSession } from "@/lib/dal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Stock officine" };

function formatAvailability(stock: StockView) {
  if (stock.blocked) return "Bloqué";
  if (stock.availability === "OUT_OF_STOCK") return "En rupture";
  if (stock.availability === "LOW") return "Stock faible";
  return "Disponible";
}

type StockMovement = {
  id: string;
  medicineId: string;
  medicineName: string;
  actorId: string;
  movementType: string;
  quantityDelta: number;
  reason: string | null;
  createdAt: string;
};

export default async function StockPage() {
  const session = await requireSession();
  const [result, historyResult] = await Promise.all([
    authedBackendFetch<StockView[]>(session, "/api/pharmacy/stock", "OFFICINE"),
    authedBackendFetch<StockMovement[]>(session, "/api/pharmacy/stock/history", "OFFICINE")
  ]);

  return (
    <div className="stack">
      <header className="stack stack--tight">
        <Link className="small" href="/officine">← Tableau de bord</Link>
        <span className="eyebrow">Espace officine</span>
        <h1>Stock</h1>
      </header>

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          {result.status === 403
            ? "Votre compte n'a pas accès au stock de cette officine."
            : "Le stock ne peut pas être chargé pour le moment."}
        </p>
      ) : result.data.length === 0 ? (
        <div className="empty">Aucun produit enregistré dans le stock.</div>
      ) : (
        <ul className="result-list result-list--cards">
          {result.data.map(stock => (
            <li className="result-card" key={stock.medicineId}>
              <div className="result-card__head">
                <div>
                  <h2>{stock.medicineName}</h2>
                  <p className="small muted">
                    Physique : {stock.physicalQuantity} · Bloqué : {stock.blockedQuantity} · Disponible : {stock.availableQuantity}
                  </p>
                  <p className="small muted">Seuil d&apos;alerte : {stock.alertThreshold}</p>
                </div>
                <span className={`badge ${stock.blocked || stock.availability === "OUT_OF_STOCK" ? "badge--warning" : ""}`}>
                  {formatAvailability(stock)}
                </span>
              </div>
              <StockActions stock={stock} />
            </li>
          ))}
        </ul>
      )}

      {historyResult.ok ? (
        <section className="card stack">
          <h2>Historique des mouvements</h2>
          {historyResult.data.length === 0 ? (
            <p className="muted">Aucun mouvement enregistré.</p>
          ) : (
            <ul className="stack stack--tight">
              {historyResult.data.map(movement => (
                <li className="row row--between" key={movement.id}>
                  <div>
                    <strong>{movement.medicineName}</strong>
                    <p className="small muted">
                      {movement.movementType} · {movement.quantityDelta > 0 ? `+${movement.quantityDelta}` : movement.quantityDelta}
                      {movement.reason ? ` · ${movement.reason}` : ""}
                    </p>
                  </div>
                  <span className="small muted">{formatDateTime(movement.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
