'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { hebergement } = require('../server/reseau');

test('hébergement : Coolify reconnu, adresse publique en HTTPS', () => {
  assert.deepEqual(hebergement({ COOLIFY_FQDN: 'robotrush.212.80.192.167.sslip.io' }),
    { nom: 'Coolify', adresse: 'https://robotrush.212.80.192.167.sslip.io', volume: null });
  // Plusieurs adresses : la première est affichée aux élèves.
  assert.equal(hebergement({ COOLIFY_URL: 'http://a.exemple.fr,https://b.exemple.fr' }).adresse, 'http://a.exemple.fr');
  assert.deepEqual(hebergement({ COOLIFY_RESOURCE_UUID: 'abc' }), { nom: 'Coolify', adresse: null, volume: null });
});

test('hébergement : PC du professeur (aucune variable d\'hébergeur)', () => {
  assert.deepEqual(hebergement({}), { nom: null, adresse: null, volume: null });
});
