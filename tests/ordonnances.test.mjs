import test from "node:test";
import assert from "node:assert/strict";
import {
  versOrdonnance,
  versOrdonnances,
  statutOrdonnanceLabel,
  peutAnnulerOrdonnance
} from "../src/lib/proxymedoc/mapping.ts";

const brut = {
  id: 12,
  dateEnvoi: "2026-12-20T10:15:00",
  statut: "EN_ATTENTE",
  commentairePharmacie: null,
  fichierDisponible: true,
  patientId: 7,
  patientNom: "Amina",
  pharmacieId: 3,
  pharmacieNom: "Pharmacie du Marché",
  doublonSuspect: false,
  resultatVerification: null,
  motifVerification: null,
  dateVerification: null,
  prescriptionId: null
};

test("versOrdonnance convertit la réponse du backend", () => {
  assert.deepEqual(versOrdonnance(brut), {
    id: "12",
    dateEnvoi: "2026-12-20T10:15:00",
    statut: "EN_ATTENTE",
    commentairePharmacie: null,
    fichierDisponible: true,
    pharmacieId: "3",
    pharmacieNom: "Pharmacie du Marché",
    doublonSuspect: false,
    resultatVerification: null,
    motifVerification: null,
    prescriptionId: null
  });
  assert.equal(versOrdonnance(null), null);
  assert.equal(versOrdonnance({}), null);
});

test("versOrdonnances accepte un tableau ou une page et trie du plus récent au plus ancien", () => {
  const recent = { ...brut, id: 15, dateEnvoi: "2026-12-25T09:00:00" };
  assert.deepEqual(
    versOrdonnances({ contenu: [brut, recent] }).map(o => o.id),
    ["15", "12"]
  );
  assert.deepEqual(versOrdonnances([]), []);
  assert.deepEqual(versOrdonnances(null), []);
});

test("statutOrdonnanceLabel rend un libellé lisible pour chaque statut", () => {
  assert.equal(statutOrdonnanceLabel("EN_ATTENTE"), "En attente");
  assert.equal(statutOrdonnanceLabel("VALIDEE"), "Validée");
  assert.equal(statutOrdonnanceLabel("PRETE"), "Prête");
  assert.equal(statutOrdonnanceLabel("REFUSEE"), "Refusée");
  assert.equal(statutOrdonnanceLabel("ANNULEE"), "Annulée");
  assert.equal(statutOrdonnanceLabel("INCONNU"), "INCONNU");
});

test("seules les ordonnances EN_ATTENTE ou VALIDEE peuvent être annulées par le patient", () => {
  assert.equal(peutAnnulerOrdonnance("EN_ATTENTE"), true);
  assert.equal(peutAnnulerOrdonnance("VALIDEE"), true);
  assert.equal(peutAnnulerOrdonnance("PRETE"), false);
  assert.equal(peutAnnulerOrdonnance("REFUSEE"), false);
  assert.equal(peutAnnulerOrdonnance("ANNULEE"), false);
  assert.equal(peutAnnulerOrdonnance(null), false);
});
