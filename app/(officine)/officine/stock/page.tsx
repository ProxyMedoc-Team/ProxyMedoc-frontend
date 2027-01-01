import type { Metadata } from "next";
import Link from "next/link";
import { AjoutProduit } from "@/features/pharmacy/AjoutProduit";
import { ExportsOfficine } from "@/features/pharmacy/ExportsOfficine";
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

type PageProps = {
  searchParams: Promise<{ q?: string | string[]; etat?: string | string[]; sousSeuil?: string | string[] }>;
};

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

const ETATS = [
  { label: "Toutes", value: "" },
  { label: "Sous seuil", value: "SOUS_SEUIL" },
  { label: "Rupture", value: "RUPTURE" },
  { label: "Désactivées", value: "INACTIVE" }
];

function lien(f: { q?: string; etat?: string; sousSeuil?: boolean }) {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.etat) p.set("etat", f.etat);
  if (f.sousSeuil) p.set("sousSeuil", "1");
  const qs = p.toString();
  return qs ? `/officine/stock?${qs}` : "/officine/stock";
}

export default async function StockPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const q = one(sp.q).slice(0, 100);
  const etat = one(sp.etat);
  const sousSeuil = one(sp.sousSeuil) === "1" || etat === "SOUS_SEUIL";
  const session = await requireSession();
  // GET /api/officine/offres (filtres serveur) puis les derniers mouvements.
  const result = await lireStock(session, { q, etat: etat === "SOUS_SEUIL" ? "" : etat, sousSeuil, taille: 100 });
  const historyResult = result.ok ? await lireMouvements(session, result.data) : null;
  const hasFilters = Boolean(q || etat || sousSeuil);

  return (
    <div className="espace espace--serre">
      <header className="espace__tete">
        <div>
          <h1>Votre stock, en direct.</h1>
          <p className="espace__lead">Le patient ne voit que la disponibilité, jamais les quantités.</p>
        </div>
        {result.ok && (result.data.length > 0 || hasFilters) ? <AjoutProduit /> : null}
      </header>

      <form className="form form--inline" action="/officine/stock" method="get" aria-label="Filtrer le stock">
        <div className="field">
          <label htmlFor="stock-q">Rechercher un produit</label>
          <input id="stock-q" name="q" type="search" defaultValue={q} placeholder="Nom, dosage…" />
        </div>
        <div className="row">
          <button className="button button--primary" type="submit">Filtrer</button>
          {hasFilters ? <Link className="button button--ghost" href="/officine/stock">Réinitialiser</Link> : null}
        </div>
      </form>

      <nav className="tabs" aria-label="Filtrer le stock">
        {ETATS.map(f => {
          const active = (f.value === "SOUS_SEUIL" ? sousSeuil && !etat : etat === f.value && !sousSeuil) || (f.value === "" && !etat && !sousSeuil);
          const href = f.value === "SOUS_SEUIL" ? lien({ q, sousSeuil: true }) : lien({ q, etat: f.value || undefined });
          return (
            <Link key={f.value || "all"} className={`tab${active ? " tab--active" : ""}`} href={href} aria-current={active ? "page" : undefined}>
              {f.label}
            </Link>
          );
        })}
      </nav>

      {result.ok && result.data.length === 0 && !hasFilters ? <AjoutProduit ouvertParDefaut /> : null}

      {!result.ok ? (
        <p className="alert alert--error" role="alert">
          {result.status === 403
            ? "Votre compte n'a pas accès au stock de cette officine."
            : "Le stock ne peut pas être chargé pour le moment."}
        </p>
      ) : result.data.length === 0 ? (
        <div className="empty">{hasFilters ? "Aucun produit ne correspond à ce filtre." : "Aucun produit enregistré dans le stock. Ajoutez votre premier produit ci-dessus."}</div>
      ) : (
        <ul className="stock-grille">
          {result.data.map(stock => {
            const etatStockValue = etatStock(stock);
            return (
              <li className={`stock-carte ${etatStockValue.carte}`} key={stock.medicineId}>
                <div className="stock-carte__tete">
                  <div>
                    <h2><Link href={`/officine/stock/${encodeURIComponent(stock.medicineId)}`}>{stock.medicineName}</Link></h2>
                    <span className="small muted">
                      {[stock.dosage, stock.form, formatFcfa(stock.priceFcfa)].filter(Boolean).join(" · ")}
                    </span>
                  </div>
                  <span className={`badge ${etatStockValue.ton}`}>{etatStockValue.libelle}</span>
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

      <ExportsOfficine />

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
