'use strict';
// Onglet « Créer avec une IA » : les fichiers servis sur /ia/… doivent exister et être copiés dans l'image Docker.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const racine = path.join(__dirname, '..');
const index = fs.readFileSync(path.join(racine, 'server', 'index.js'), 'utf8');
const fichiers = JSON.parse(index.match(/const FICHIERS_IA = new Set\((\[[^\]]*\])\)/)[1].replace(/'/g, '"'));

test('les fichiers de l\'onglet IA existent et sont copiés dans l\'image Docker', () => {
  const docker = fs.readFileSync(path.join(racine, 'Dockerfile'), 'utf8');
  assert.ok(fichiers.length > 0);
  for (const f of fichiers) {
    assert.ok(fs.existsSync(path.join(racine, 'outils-salle', f)), f);
    assert.ok(docker.includes(`outils-salle/${f}`), `Dockerfile : outils-salle/${f} manquant`);
  }
});
