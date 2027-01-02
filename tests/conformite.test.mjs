import test from "node:test";
import assert from "node:assert/strict";
import {
  versEffacement,
  versEffacements,
  statutEffacementLabel,
  demandeEffacementEnAttente
} from "../src/lib/proxymedoc/mapping.ts";

const brut = {
  id: 4,
  patientId: 7,
  statut: "EN_ATTENTE",
  motifDemande: "Je souhaite clore mon compte",
  creeLe: "2026-12-20T10:15:00",
  decideLe: null,
  motifDecision: null
};

test("versEffacement convertit la réponse du backend", () => {
  assert.deepEqual(versEffacement(brut), {
    id: "4",
    statut: "EN_ATTENTE",
    motifDemande: "Je souhaite clore mon compte",
    creeLe: "2026-12-20T10:15:00",
    decideLe: null,
    motifDecision: null
  });
  assert.equal(versEffacement(null), null);
  assert.equal(versEffacement({}), null);
});

test("versEffacements accepte une liste et ignore les entrées invalides", () => {
  const acceptee = { ...brut, id: 3, statut: "ACCEPTEE", decideLe: "2026-12-21T09:00:00", motifDecision: "Accord" };
  assert.deepEqual(versEffacements([brut, null, {}, acceptee]).map(d => d.id), ["4", "3"]);
  assert.deepEqual(versEffacements(null), []);
});

test("statutEffacementLabel rend un libellé lisible", () => {
  assert.equal(statutEffacementLabel("EN_ATTENTE"), "En attente de décision");
  assert.equal(statutEffacementLabel("ACCEPTEE"), "Acceptée");
  assert.equal(statutEffacementLabel("REFUSEE"), "Refusée");
  assert.equal(statutEffacementLabel(null), "—");
});

test("demandeEffacementEnAttente détecte une demande en cours", () => {
  assert.equal(demandeEffacementEnAttente([versEffacement(brut)]), true);
  assert.equal(demandeEffacementEnAttente([]), false);
  assert.equal(
    demandeEffacementEnAttente([versEffacement({ ...brut, statut: "REFUSEE" })]),
    false
  );
});
