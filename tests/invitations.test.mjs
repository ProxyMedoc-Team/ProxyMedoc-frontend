import test from "node:test";
import assert from "node:assert/strict";
import {
  versInvitation,
  versInvitations,
  statutInvitationLabel,
  roleOfficineLabel,
  invitationEnAttente
} from "../src/lib/proxymedoc/mapping.ts";
import { extraireEvenementsSse } from "../src/lib/proxymedoc/sse.ts";

const brut = {
  id: 18,
  pharmacieId: 3,
  pharmacieNom: "Pharmacie du Marché",
  role: "PREPARATEUR",
  statut: "INVITE",
  dateInvitation: "2026-12-20T10:15:00",
  dateReponse: null
};

test("versInvitation convertit la réponse du backend", () => {
  assert.deepEqual(versInvitation(brut), {
    id: "18",
    pharmacieId: "3",
    pharmacieNom: "Pharmacie du Marché",
    role: "PREPARATEUR",
    statut: "INVITE",
    dateInvitation: "2026-12-20T10:15:00",
    dateReponse: null
  });
  assert.equal(versInvitation(null), null);
  assert.equal(versInvitation({}), null);
});

test("versInvitations accepte une liste et ignore les entrées invalides", () => {
  assert.deepEqual(versInvitations([brut, null, {}, { ...brut, id: 19 }]).map(i => i.id), ["18", "19"]);
  assert.deepEqual(versInvitations(null), []);
});

test("statutInvitationLabel et roleOfficineLabel rendent des libellés lisibles", () => {
  assert.equal(statutInvitationLabel("INVITE"), "En attente");
  assert.equal(statutInvitationLabel("ACTIF"), "Acceptée");
  assert.equal(statutInvitationLabel("REFUSE"), "Refusée");
  assert.equal(statutInvitationLabel("ANNULE"), "Annulée");
  assert.equal(statutInvitationLabel("RETIRE"), "Retirée");
  assert.equal(statutInvitationLabel(null), "—");
  assert.equal(roleOfficineLabel("TITULAIRE"), "Titulaire");
  assert.equal(roleOfficineLabel("PREPARATEUR"), "Préparateur");
  assert.equal(roleOfficineLabel(null), "—");
});

test("invitationEnAttente n'autorise une action que sur INVITE", () => {
  const invitation = versInvitation(brut);
  assert.equal(invitationEnAttente(invitation), true);
  assert.equal(invitationEnAttente({ ...invitation, statut: "ACTIF" }), false);
  assert.equal(invitationEnAttente(null), false);
});

test("extraireEvenementsSse décode les trames et conserve un bloc incomplet", () => {
  const flux = ": ping\n\nevent: ouvert\ndata: {}\n\nevent: notification\ndata: {\"type\":\"NOUVELLE_NOTIFICATION\"}\n\n";
  const premiere = extraireEvenementsSse(flux);
  assert.deepEqual(premiere.evenements, [
    { event: "ouvert", data: "{}" },
    { event: "notification", data: '{"type":"NOUVELLE_NOTIFICATION"}' }
  ]);
  assert.equal(premiere.reste, "");

  const tronque = extraireEvenementsSse("event: notification\ndata: {\"type\":\"ALERTE\"}\n\nevent: notific");
  assert.deepEqual(tronque.evenements, [{ event: "notification", data: '{"type":"ALERTE"}' }]);
  assert.equal(tronque.reste, "event: notific");

  const suite = extraireEvenementsSse(tronque.reste + "ation\ndata: {\"type\":\"RESERVATION\"}\n\n");
  assert.deepEqual(suite.evenements, [{ event: "notification", data: '{"type":"RESERVATION"}' }]);
});

test("extraireEvenementsSse gère CRLF, données multilignes et lignes sans valeur", () => {
  const resultat = extraireEvenementsSse("event: notification\r\ndata: ligne 1\r\ndata: ligne 2\r\n\r\ndata: sans-evenement\n\n");
  assert.deepEqual(resultat.evenements, [
    { event: "notification", data: "ligne 1\nligne 2" },
    { event: "message", data: "sans-evenement" }
  ]);
  assert.equal(resultat.reste, "");
});
