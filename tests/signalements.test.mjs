import test from "node:test";
import assert from "node:assert/strict";
import {
  versSignalementPatient,
  versSignalementsPatient,
  typeSignalementLabel,
  statutSignalementLabel
} from "../src/lib/proxymedoc/mapping.ts";

const brut = {
  id: 11,
  type: "PRIX",
  offreId: 42,
  pharmacieId: 3,
  message: "Le prix affiché n'est pas celui appliqué en caisse",
  statut: "OUVERT",
  creeLe: "2026-12-20T10:15:00",
  reponse: null,
  traiteLe: null
};

test("versSignalementPatient convertit la réponse du backend", () => {
  assert.deepEqual(versSignalementPatient(brut), {
    id: "11",
    type: "PRIX",
    offreId: "42",
    pharmacieId: "3",
    message: "Le prix affiché n'est pas celui appliqué en caisse",
    statut: "OUVERT",
    creeLe: "2026-12-20T10:15:00",
    reponse: null,
    traiteLe: null
  });
  assert.equal(versSignalementPatient(null), null);
  assert.equal(versSignalementPatient({}), null);
});

test("versSignalementsPatient accepte une liste et ignore les entrées invalides", () => {
  const traite = { ...brut, id: 12, statut: "TRAITE", reponse: "Merci, prix corrigé", traiteLe: "2026-12-21T09:00:00" };
  assert.deepEqual(versSignalementsPatient([brut, null, {}, traite]).map(s => s.id), ["11", "12"]);
  assert.deepEqual(versSignalementsPatient(null), []);
});

test("typeSignalementLabel et statutSignalementLabel rendent des libellés lisibles", () => {
  assert.equal(typeSignalementLabel("PRIX"), "Prix");
  assert.equal(typeSignalementLabel("STOCK"), "Disponibilité");
  assert.equal(typeSignalementLabel("HORAIRES"), "Horaires");
  assert.equal(typeSignalementLabel(null), "—");
  assert.equal(statutSignalementLabel("OUVERT"), "En attente");
  assert.equal(statutSignalementLabel("TRAITE"), "Traité");
  assert.equal(statutSignalementLabel(null), "—");
});
