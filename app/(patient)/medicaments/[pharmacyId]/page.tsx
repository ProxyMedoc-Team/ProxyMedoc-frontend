import Link from "next/link";
import { notFound } from "next/navigation";
import { CreerAlerteButton } from "@/features/alertes/CreerAlerteButton";
import { ReserveButton } from "@/features/reservations/ReserveButton";
import { requireSession } from "@/lib/dal";
import { lireOffresOfficine, lireOfficine, lireProfil } from "@/lib/proxymedoc/serveur";

type PageProps = {
  params: Promise<{ pharmacyId: string }>;
  searchParams: Promise<{ groupingKey?: string }>;
};

export default async function MedicinePage({ params, searchParams }: PageProps) {
  const session = await requireSession();
  const { pharmacyId } = await params;
  const groupingKey = (await searchParams).groupingKey ?? "";
  // Fiche de l'officine puis son catalogue public (GET /api/pharmacies/{id}/offres).
  const pharmacyResult = await lireOfficine(session, pharmacyId);
  if (!pharmacyResult.ok && pharmacyResult.status === 404) notFound();
  if (!pharmacyResult.ok) {
    return <p className="alert alert--error">Page momentanément indisponible. Réessayez.</p>;
  }
  const pharmacy = pharmacyResult.data;
  const offersResult = await lireOffresOfficine(session, pharmacy);
  if (!offersResult.ok) {
    return <p className="alert alert--error">Page momentanément indisponible. Réessayez.</p>;
  }
  const offer = offersResult.data.find(item => item.groupingKey === groupingKey);
  if (!offer) notFound();
  const query = new URLSearchParams({ q: offer.medicineName, groupingKey });

  // Le backend accepte jusqu'à 100 boîtes ; on borne à 5 par réservation côté écran.
  const max = Math.min(5, offer.quantity);
  const mapUrl =
    pharmacy.latitude !== null && pharmacy.longitude !== null
      ? `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`
      : null;
  const profilResult = await lireProfil(session);
  const profilIncomplet = !profilResult.ok || !profilResult.data.nom || !profilResult.data.telephone;

  return (
    <div className="espace espace--serre">
      <Link className="espace__retour" href={`/medicaments?${query}`}>
        ← Autres officines
      </Link>
      <div className="espace__grille">
        <section className="encart encart--large">
          <div className="detail__ligne-haute">
            <span className="badge badge--soft">{max > 0 ? "Disponible" : "Indisponible"}</span>
            {offer.prescriptionRequired ? <span className="badge badge--warning">Ordonnance requise</span> : null}
          </div>
          <div>
            <h1 className="titre-court">{offer.medicineName}</h1>
            <p className="muted">
              {[offer.dosage, offer.form, offer.dci].filter(Boolean).join(" · ")}
            </p>
          </div>
          <span className="offre__prix">
            {new Intl.NumberFormat("fr-FR").format(offer.priceFcfa)} <span>FCFA</span>
          </span>
          {max > 0 ? (
            profilIncomplet ? (
              <div className="alert alert--warning" role="alert">
                <p><strong>Complétez votre profil avant de réserver.</strong></p>
                <p className="small">Votre nom et votre téléphone sont nécessaires pour qu’une officine puisse traiter votre réservation.</p>
                <Link className="button button--primary" href="/compte/profil">Compléter mon profil</Link>
              </div>
            ) : (
              <ReserveButton
                pharmacyId={pharmacyId}
                medicineId={offer.medicineId}
                medicineName={offer.medicineName}
                pharmacyName={pharmacy.name}
                unitPrice={offer.priceFcfa}
                maxQuantity={max}
              />
            )
          ) : (
            <>
              <p className="small muted">Ce médicament n&apos;est plus disponible dans cette officine.</p>
              <CreerAlerteButton
                denomination={offer.medicineName}
                dosage={offer.dosage}
                forme={offer.form}
                fallback={
                  pharmacy.latitude !== null && pharmacy.longitude !== null
                    ? { lat: pharmacy.latitude, lon: pharmacy.longitude }
                    : null
                }
              />
            </>
          )}
          <p className="small muted">Au plus {max} boîte{max > 1 ? "s" : ""} par réservation.</p>
        </section>
        <aside className="espace__cote">
          <div className="encart">
            <h2>{pharmacy.name}</h2>
            <p className="small muted">
              {[pharmacy.addressLine ?? pharmacy.district, pharmacy.city].filter(Boolean).join(" · ")}
            </p>
            {mapUrl ? (
              <a className="button button--ink" href={mapUrl} target="_blank" rel="noreferrer">
                Itinéraire
              </a>
            ) : (
              <p className="small muted">Position de l’officine non renseignée.</p>
            )}
            <Link className="accueil-lien" href={`/officines/${pharmacyId}`}>
              Voir la fiche de l’officine →
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
