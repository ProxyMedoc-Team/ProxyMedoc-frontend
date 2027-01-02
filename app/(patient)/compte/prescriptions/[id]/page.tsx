import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LocaliserCouverture } from "@/features/prescriptions/LocaliserCouverture";
import { PartagerOrdonnance } from "@/features/prescriptions/PartagerOrdonnance";
import { formatDateTime } from "@/features/reservations/types";
import { formatFcfa, openStateLabel } from "@/features/search/types";
import { etatPrescriptionLabel } from "@/lib/proxymedoc/mapping";
import { requireSession } from "@/lib/dal";
import {
  lireCouvertureOrdonnance,
  lireOfficines,
  lirePrescription
} from "@/lib/proxymedoc/serveur";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Ordonnance numérique"
};

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    lat?: string | string[];
    lon?: string | string[];
    partielles?: string | string[];
  }>;
};

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function coordonnee(value: string | undefined): number | null {
  if (!value?.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

const TONS_STATUT: Record<string, string> = {
  BROUILLON: "badge--muted",
  EMISE: "badge--info",
  PARTIELLEMENT_DELIVREE: "badge--warning",
  TOTALEMENT_DELIVREE: "badge--success",
  ANNULEE: "badge--danger",
  EXPIREE: "badge--muted",
  REMPLACEE: "badge--muted"
};

export default async function PrescriptionDetailPage({ params, searchParams }: PageProps) {
  const session = await requireSession();
  const { id } = await params;
  const sp = await searchParams;
  const lat = coordonnee(single(sp.lat));
  const lon = coordonnee(single(sp.lon));
  const position = lat !== null && lon !== null ? { lat, lon } : null;
  const partielles = single(sp.partielles) === "true";

  const result = await lirePrescription(session, id);
  if (!result.ok && result.status === 404) notFound();
  if (!result.ok) {
    return (
      <div className="espace espace--serre">
        <Link className="espace__retour" href="/compte/prescriptions">
          ← Mes ordonnances numériques
        </Link>
        <p className="alert alert--error" role="alert">
          Cette ordonnance ne peut pas être chargée pour le moment.
        </p>
      </div>
    );
  }

  const prescription = result.data;
  const [couvertureResult, officinesResult] = await Promise.all([
    lireCouvertureOrdonnance(session, prescription.id, { ...position, partielles }),
    lireOfficines(session)
  ]);
  const couvertures = couvertureResult.ok ? couvertureResult.data : [];
  const officines = (officinesResult.ok ? officinesResult.data : []).map(o => ({ id: o.id, name: o.name }));

  const urlPartielles = new URLSearchParams();
  if (position) {
    urlPartielles.set("lat", String(position.lat));
    urlPartielles.set("lon", String(position.lon));
  }
  if (!partielles) urlPartielles.set("partielles", "true");
  const lienPartielles = `/compte/prescriptions/${encodeURIComponent(prescription.id)}?${urlPartielles.toString()}`;

  return (
    <div className="espace espace--serre">
      <Link className="espace__retour" href="/compte/prescriptions">
        ← Mes ordonnances numériques
      </Link>

      <header className="espace__tete">
        <div>
          <h1>{prescription.code ? `Ordonnance ${prescription.code}` : "Ordonnance numérique"}</h1>
          <p className="espace__note">
            Détail des lignes, transmission aux officines et couverture estimée.
          </p>
        </div>
        <span className={`badge ${TONS_STATUT[prescription.statut] ?? "badge--soft"}`}>
          {etatPrescriptionLabel(prescription.statut)}
        </span>
      </header>

      <section className="encart encart--large" aria-labelledby="titre-infos-ordonnance">
        <h2 id="titre-infos-ordonnance">Informations</h2>
        <dl className="detail__chiffres">
          <div>
            <dt>Médecin</dt>
            <dd>{prescription.medecinNom ?? "—"}</dd>
          </div>
          <div>
            <dt>Origine</dt>
            <dd>{prescription.origine === "NUMERISEE" ? "Numérisée" : prescription.origine === "ELECTRONIQUE" ? "Électronique" : "—"}</dd>
          </div>
          <div>
            <dt>Créée le</dt>
            <dd>{formatDateTime(prescription.dateCreation)}</dd>
          </div>
          <div>
            <dt>Émise le</dt>
            <dd>{formatDateTime(prescription.dateEmission)}</dd>
          </div>
          {prescription.dateExpiration ? (
            <div>
              <dt>Expire le</dt>
              <dd>{formatDateTime(prescription.dateExpiration)}</dd>
            </div>
          ) : null}
        </dl>
        {prescription.signature ? <p className="small muted">{prescription.signature}</p> : null}
        {prescription.motifAnnulation ? (
          <p className="small muted">Motif d&apos;annulation : {prescription.motifAnnulation}</p>
        ) : null}
      </section>

      <section className="encart encart--large" aria-labelledby="titre-lignes-ordonnance">
        <h2 id="titre-lignes-ordonnance">Lignes prescrites</h2>
        {prescription.lignes.length === 0 ? (
          <p className="empty">Aucune ligne renseignée sur cette ordonnance.</p>
        ) : (
          <div className="stack stack--tight">
            {prescription.lignes.map(ligne => (
              <article className="encart" key={ligne.id}>
                <div className="detail__ligne-haute">
                  <h3>
                    {ligne.denomination}
                    {ligne.dosage ? ` · ${ligne.dosage}` : ""}
                    {ligne.forme ? ` · ${ligne.forme}` : ""}
                  </h3>
                  <span className="badge badge--soft">Reliquat {ligne.reliquat ?? 0} {ligne.unite ?? ""}</span>
                </div>
                {ligne.posologie ? <p className="small">{ligne.posologie}</p> : null}
                {ligne.duree ? <p className="small muted">Durée : {ligne.duree}</p> : null}
                <dl className="detail__chiffres">
                  <div>
                    <dt>Prescrit</dt>
                    <dd>{ligne.quantitePrescrite ?? 0} {ligne.unite ?? ""}</dd>
                  </div>
                  <div>
                    <dt>Engagé</dt>
                    <dd>{ligne.quantiteEngagee ?? 0} {ligne.unite ?? ""}</dd>
                  </div>
                  <div>
                    <dt>Délivré</dt>
                    <dd>{ligne.quantiteDelivree ?? 0} {ligne.unite ?? ""}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        )}
      </section>

      <PartagerOrdonnance
        prescriptionId={prescription.id}
        statut={prescription.statut}
        partage={prescription.partage}
        officines={officines}
        couvertures={couvertures}
      />

      <section className="stack" aria-labelledby="titre-couverture">
        <div className="detail__ligne-haute">
          <div>
            <h2 id="titre-couverture">Officines qui couvrent cette ordonnance</h2>
            <p className="small muted">
              Estimation indicative sur les lignes restant à délivrer, sans quantité exacte en stock.
            </p>
          </div>
          <div className="row">
            <Link className={`button ${partielles ? "button--primary" : "button--contour"}`} href={lienPartielles}>
              {partielles ? "Toutes les officines" : "Inclure les couvertures partielles"}
            </Link>
            <LocaliserCouverture
              prescriptionId={prescription.id}
              partielles={partielles}
              localise={position !== null}
            />
          </div>
        </div>

        {!couvertureResult.ok && couvertureResult.status === 409 ? (
          <p className="alert alert--info">
            La recherche de couverture n&apos;est disponible que pour les ordonnances actives.
          </p>
        ) : !couvertureResult.ok ? (
          <p className="alert alert--error" role="alert">
            La couverture des officines ne peut pas être chargée pour le moment.
          </p>
        ) : couvertures.length === 0 ? (
          <p className="empty">
            Aucune officine ne {partielles ? "couvre une ligne" : "couvre toutes les lignes"} restant à délivrer
            pour le moment.
          </p>
        ) : (
          couvertures.map(couverture => (
            <article className="encart encart--large" key={couverture.pharmacieId}>
              <div className="detail__ligne-haute">
                <div>
                  <h3>{couverture.pharmacieNom}</h3>
                  <p className="small muted">
                    {[couverture.quartier, couverture.adresseComplete].filter(Boolean).join(" · ")}
                    {couverture.distanceKm !== null ? ` · à ${couverture.distanceKm} km` : ""}
                    {openStateLabel(couverture.etat) ? ` · ${openStateLabel(couverture.etat)}` : ""}
                  </p>
                </div>
                <div className="row">
                  <span className={`badge ${couverture.complete ? "badge--success" : "badge--warning"}`}>
                    {couverture.complete
                      ? "Couverture complète"
                      : `${couverture.lignesCouvertes}/${couverture.lignesTotal} lignes`}
                  </span>
                  {couverture.prixTotal !== null ? (
                    <span className="badge badge--soft">{formatFcfa(couverture.prixTotal)}</span>
                  ) : null}
                </div>
              </div>
              <div className="stack stack--tight">
                {couverture.lignes.map(ligne => (
                  <p className="small" key={ligne.ligneId}>
                    {ligne.couverte ? "✓" : "✗"} {ligne.denomination}
                    {ligne.dosage ? ` · ${ligne.dosage}` : ""}
                    {ligne.couverte && ligne.prix !== null
                      ? ` · ${formatFcfa(ligne.prix)} / ${ligne.uniteVente ?? ligne.unite ?? "unité"}`
                      : " · non disponible"}
                  </p>
                ))}
              </div>
              <div className="row">
                <Link className="button button--contour" href={`/officines/${encodeURIComponent(couverture.pharmacieId)}`}>
                  Voir l&apos;officine
                </Link>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
