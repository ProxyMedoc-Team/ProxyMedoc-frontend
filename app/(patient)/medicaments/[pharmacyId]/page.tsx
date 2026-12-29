import Link from "next/link";
import { notFound } from "next/navigation";
import { ReserveButton } from "@/features/reservations/ReserveButton";
import { formatFcfa, type MedicineOffer, type PharmacySummary } from "@/features/search/types";
import { requireSession } from "@/lib/dal";
import { fetchPublic } from "@/lib/publicBackend";

type PageProps = {
  params: Promise<{ pharmacyId: string }>;
  searchParams: Promise<{ groupingKey?: string }>;
};

export default async function MedicinePage({ params, searchParams }: PageProps) {
  const session = await requireSession();
  const { pharmacyId } = await params;
  const groupingKey = (await searchParams).groupingKey ?? "";
  const query = new URLSearchParams({ groupingKey });

  const [offers, pharmacy] = await Promise.all([
    fetchPublic<MedicineOffer[]>(`/api/public/search/offers?${query}`, session.token),
    fetchPublic<PharmacySummary>(`/api/public/pharmacies/${encodeURIComponent(pharmacyId)}`, session.token)
  ]);
  if (!offers || !pharmacy) {
    return <p className="alert alert--error">Page momentanément indisponible. Réessayez.</p>;
  }
  const offer = offers.find(item => item.pharmacyId === pharmacyId);
  if (!offer) notFound();

  const max = Math.min(5, offer.quantity);
  const mapUrl =
    pharmacy.latitude !== null && pharmacy.longitude !== null
      ? `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`
      : null;

  return (
    <div className="stack">
      <Link className="small" href={`/medicaments?${query}`}>← Autres pharmacies</Link>
      <div className="card stack">
        <h1>{offer.medicineName}</h1>
        <p className="small muted">{offer.dosage} · {offer.form} · {offer.dci}</p>
        <p className="price">{formatFcfa(offer.priceFcfa)}</p>
        <p className="small">Stock indicatif : {offer.quantity}. Quantité maximale : {max}.</p>
        {offer.prescriptionRequired ? (
          <p className="alert">Ordonnance requise pour ce médicament.</p>
        ) : null}
        {max > 0 ? (
          <ReserveButton
            pharmacyId={pharmacyId}
            medicineId={offer.medicineId}
            medicineName={offer.medicineName}
            pharmacyName={pharmacy.name}
            unitPrice={offer.priceFcfa}
            maxQuantity={max}
          />
        ) : null}
        {mapUrl ? (
          <a className="button button--ghost" href={mapUrl} target="_blank" rel="noreferrer">
            Afficher sur la carte
          </a>
        ) : (
          <p className="small muted">Position de l’officine non renseignée.</p>
        )}
      </div>
      <div className="card stack">
        <h2>{pharmacy.name}</h2>
        <p className="small">{pharmacy.addressLine ?? pharmacy.district} · {pharmacy.city}</p>
        <Link href={`/officines/${pharmacyId}`}>Voir la fiche de l’officine</Link>
      </div>
    </div>
  );
}
