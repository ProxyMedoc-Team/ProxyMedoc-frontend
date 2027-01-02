import test from "node:test";
import assert from "node:assert/strict";
import {
  versAlerte,
  versAlertes,
  statutAlerteLabel,
  formatterZoneAlerte
} from "../src/lib/proxymedoc/mapping.ts";

const brut = {
  id: 9,
  libelle: "Paracétamol 500 mg (Comprimé)",
  lat: 4.0511,
  lon: 9.7679,
  rayonKm: 5,
  statut: "ACTIVE",
  creeLe: "2026-12-20T10:15:00",
  expireLe: "2027-01-19T10:15:00",
  declencheeLe: null,
  pharmacieId: null
};

test("versAlerte convertit la réponse du backend", () => {
  assert.deepEqual(versAlerte(brut), {
    id: "9",
    libelle: "Paracétamol 500 mg (Comprimé)",
    lat: 4.0511,
    lon: 9.7679,
    rayonKm: 5,
    statut: "ACTIVE",
    creeLe: "2026-12-20T10:15:00",
    expireLe: "2027-01-19T10:15:00",
    declencheeLe: null,
    pharmacieId: null
  });
  assert.equal(versAlerte(null), null);
  assert.equal(versAlerte({}), null);
});

test("versAlertes accepte une liste et ignore les entrées invalides", () => {
  const declenchee = { ...brut, id: 10, statut: "DECLENCHEE", declencheeLe: "2026-12-25T08:00:00", pharmacieId: 3 };
  assert.deepEqual(
    versAlertes([brut, null, {}, declenchee]).map(a => a.id),
    ["9", "10"]
  );
  assert.deepEqual(versAlertes(null), []);
});

test("statutAlerteLabel rend un libellé lisible", () => {
  assert.equal(statutAlerteLabel("ACTIVE"), "En attente");
  assert.equal(statutAlerteLabel("DECLENCHEE"), "Déclenchée");
  assert.equal(statutAlerteLabel("EXPIREE"), "Expirée");
  assert.equal(statutAlerteLabel(null), "—");
});

test("formatterZoneAlerte décrit la zone et le rayon", () => {
  assert.equal(formatterZoneAlerte(4.0511, 9.7679, 5), "Rayon de 5 km");
  assert.equal(formatterZoneAlerte(null, null, 20), "Zone non précisée");
  assert.equal(formatterZoneAlerte(4.0511, 9.7679, null), "Zone non précisée");
});
