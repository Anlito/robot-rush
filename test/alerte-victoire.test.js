'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { seuilZoneFinale, niveau, montees } = require('../public/js/alerte-victoire');

test('seuil de la zone finale : un sixième de la piste, au moins 3 cases et plus que le gain', () => {
  assert.equal(seuilZoneFinale(30, 2), 5);
  assert.equal(seuilZoneFinale(60, 2), 10);
  assert.equal(seuilZoneFinale(12, 2), 3);
  assert.equal(seuilZoneFinale(30, 6), 7);
  assert.equal(seuilZoneFinale(5, 2), 3);
  assert.equal(seuilZoneFinale(5, 8), 4); // jamais toute la piste
});

test('niveaux : zone finale puis balle de match', () => {
  assert.equal(niveau(24, 30, 2), 0);
  assert.equal(niveau(25, 30, 2), 1);
  assert.equal(niveau(27, 30, 2), 1);
  assert.equal(niveau(28, 30, 2), 2);
  assert.equal(niveau(29, 30, 2), 2);
  assert.equal(niveau(30, 30, 2), 0);
});

const etat = (positions, e = 'en_cours') => ({
  etat: e, reglages: { longueur: 30, gainAvancer: 2 },
  equipes: positions.map((position, id) => ({ id, nom: `E${id}`, position })),
});

test('alerte seulement quand une équipe monte de niveau', () => {
  assert.deepEqual(montees(null, etat([26, 0])), []); // connexion : pas d'alerte
  assert.deepEqual(montees(etat([24, 0]), etat([24, 2])), []);
  let m = montees(etat([24, 0]), etat([26, 0]));
  assert.equal(m.length, 1);
  assert.equal(m[0].equipe.id, 0);
  assert.equal(m[0].niveau, 1);
  assert.equal(m[0].reste, 4);
  assert.deepEqual(montees(etat([26, 0]), etat([27, 0])), []); // même niveau
  m = montees(etat([27, 0]), etat([28, 0]));
  assert.equal(m[0].niveau, 2);
  // Recul (pénalité) puis retour : l'alerte revient.
  assert.deepEqual(montees(etat([26, 0]), etat([23, 0])), []);
  assert.equal(montees(etat([23, 0]), etat([25, 0])).length, 1);
});

test('plusieurs équipes : la plus avancée d\'abord ; rien hors course', () => {
  const m = montees(etat([20, 20]), etat([25, 28]));
  assert.deepEqual(m.map((x) => x.equipe.id), [1, 0]);
  assert.deepEqual(montees(etat([20, 0]), etat([26, 0], 'pause')), []);
  assert.deepEqual(montees(etat([20, 0]), etat([30, 0], 'terminee')), []);
});
