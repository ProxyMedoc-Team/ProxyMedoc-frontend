import test from "node:test";
import assert from "node:assert/strict";
import {
  versPrescription,
  versPrescriptions,
  etatPrescriptionLabel,
  peutTransmettrePrescription,
  versCouverture,
  versCouvertures
} from "../src/lib/proxymedoc/mapping.ts";

const brut = {
  id: "11111111-1111-4111-8111-111111111111",
  code: "ORD-2026-0001",
  statut: "EMISE",
  version: 2,
  origine: "ELECTRONIQUE",
  medecinId: 9,
  medecinNom: "Dr Mballa",
  patientId: 7,
  patientNom: "A. Nguema",
  dateCreation: "2026-12-10T09:00:00",
  dateEmission: "2026-12-10T09:05:00",
  dateExpiration: "2027-06-10",
  motifAnnulation: null,
  empreinte: "abc123",
  mention: "Ordonnance signée électroniquement",
  signature: "Signature électronique qualifiée",
  remplaceId: null,
  remplaceeParId: null,
  ordonnancePapierId: null,
  lignes: [
    {
      id: 50,
      ordre: 1,
      referentielId: 12,
      denomination: "Paracétamol",
      forme: "Comprimé",
      dosage: "500 mg",
      posologie: "1 comprimé 3 fois par jour",
      duree: "5 jours",
      quantitePrescrite: 15,
      unite: "boite",
      quantiteEngagee: 0,
      quantiteDelivree: 0,
      reliquat: 15
    }
  ],
  partage: null
};

const couvertureBrut = {
  pharmacieId: 3,
  pharmacieNom: "Pharmacie du Marché",
  quartier: "Bastos",
  adresseComplete: "Rue du Marché, Bastos, Yaoundé",
  telephone: "+237 690 00 00 00",
  latitude: 3.87,
  longitude: 11.52,
  distanceKm: 1.24,
  distanceType: "vol_oiseau",
  etat: "OUVERTE",
  complete: true,
  lignesCouvertes: 1,
  lignesTotal: 1,
  prixTotal: 1500,
  lignes: [
    {
      ligneId: 50,
      denomination: "Paracétamol",
      dosage: "500 mg",
      forme: "Comprimé",
      quantite: 15,
      unite: "boite",
      couverte: true,
      medicamentId: 21,
      prix: 100,
      uniteVente: "boite",
      indicateur: "EN_STOCK"
    }
  ]
};

test("versPrescription convertit la réponse du backend avec lignes et partage", () => {
  const p = versPrescription(brut);
  assert.equal(p.id, brut.id);
  assert.equal(p.code, "ORD-2026-0001");
  assert.equal(p.statut, "EMISE");
  assert.equal(p.lignes.length, 1);
  assert.equal(p.lignes[0].reliquat, 15);
  assert.equal(p.partage, null);
  assert.deepEqual(versPrescription({
    ...brut,
    partage: { pharmacieId: 3, pharmacieNom: "Pharmacie du Marché", depuis: "2026-12-11T10:00:00" }
  }).partage, {
    pharmacieId: "3",
    pharmacieNom: "Pharmacie du Marché",
    depuis: "2026-12-11T10:00:00"
  });
  assert.equal(versPrescription(null), null);
  assert.equal(versPrescription({}), null);
});

test("versPrescriptions accepte une liste paginée ou un tableau", () => {
  assert.deepEqual(versPrescriptions({ contenu: [brut], total: 1, pages: 1 }).map(p => p.id), [brut.id]);
  assert.deepEqual(versPrescriptions([brut, null, {}]).map(p => p.id), [brut.id]);
  assert.deepEqual(versPrescriptions(null), []);
});

test("etatPrescriptionLabel rend un libellé lisible", () => {
  assert.equal(etatPrescriptionLabel("EMISE"), "Émise");
  assert.equal(etatPrescriptionLabel("PARTIELLEMENT_DELIVREE"), "Partiellement délivrée");
  assert.equal(etatPrescriptionLabel("TOTALEMENT_DELIVREE"), "Totalement délivrée");
  assert.equal(etatPrescriptionLabel("ANNULEE"), "Annulée");
  assert.equal(etatPrescriptionLabel("EXPIREE"), "Expirée");
  assert.equal(etatPrescriptionLabel("REMPLACEE"), "Remplacée");
  assert.equal(etatPrescriptionLabel("BROUILLON"), "Brouillon");
  assert.equal(etatPrescriptionLabel(null), "—");
});

test("peutTransmettrePrescription n'autorise que les ordonnances encore servables", () => {
  const p = versPrescription(brut);
  assert.equal(peutTransmettrePrescription(p), true);
  assert.equal(peutTransmettrePrescription({ ...p, statut: "PARTIELLEMENT_DELIVREE" }), true);
  assert.equal(peutTransmettrePrescription({ ...p, statut: "TOTALEMENT_DELIVREE" }), false);
  assert.equal(peutTransmettrePrescription({ ...p, statut: "EXPIREE" }), false);
  assert.equal(peutTransmettrePrescription({ ...p, statut: "ANNULEE" }), false);
  assert.equal(peutTransmettrePrescription({ ...p, statut: "BROUILLON" }), false);
});

test("versCouverture et versCouvertures convertissent la réponse de REC-03", () => {
  const c = versCouverture(couvertureBrut);
  assert.equal(c.pharmacieId, "3");
  assert.equal(c.complete, true);
  assert.equal(c.lignesCouvertes, 1);
  assert.equal(c.lignesTotal, 1);
  assert.equal(c.prixTotal, 1500);
  assert.equal(c.lignes[0].couverte, true);
  assert.equal(c.lignes[0].medicamentId, "21");
  assert.equal(versCouverture(null), null);
  assert.deepEqual(versCouvertures([couvertureBrut, null, {}]).map(item => item.pharmacieId), ["3"]);
});
