'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Banque } = require('../server/banque');
const { Categories, CATEGORIES_DEFAUT, lireCategories } = require('../server/categories');
const seedQ = require('../seed/questions.json');
const seedP = require('../seed/parcours.json');

const copie = (x) => JSON.parse(JSON.stringify(x));
function banque(options = {}) {
  const ecrits = [];
  const b = new Banque({ questions: copie(seedQ), parcours: copie(seedP), sauver: (cle, v) => ecrits.push([cle, copie(v)]), ...options });
  return { b, ecrits };
}
const qcm = (extra) => ({ type: 'qcm', enonce: '2 + 2 ?', donnees: { choix: ['4', '5'], bonne: 0 }, ...extra });

test('catégories de départ : matières du collège et thèmes transversaux', () => {
  for (const c of ['Mathématiques', 'Français', 'Technologie', 'SVT', 'EPS', 'Culture générale', 'Internet et réseaux']) {
    assert.ok(CATEGORIES_DEFAUT.includes(c), c);
  }
});

test('lecture : tableau, texte séparé par des virgules, champ au singulier, doublons et vides retirés', () => {
  assert.deepEqual(lireCategories({ categories: ['Maths', ' ', 'maths', 'SVT'] }), ['Maths', 'SVT']);
  assert.deepEqual(lireCategories({ categories: 'Français, Histoire' }), ['Français', 'Histoire']);
  assert.deepEqual(lireCategories({ categorie: 'Technologie' }), ['Technologie']);
  assert.deepEqual(lireCategories({}), []);
  assert.equal(lireCategories({ categories: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] }).length, 6);
});

test('ancienne question sans catégorie : gardée, liste vide', () => {
  const b = new Banque({ questions: [{ id: 'q-1', ...qcm() }], parcours: [] });
  assert.deepEqual(b.question('q-1').categories, []);
});

test('enregistrement : noms ramenés à la liste (casse, accents, alias) ; un nom inconnu crée une catégorie', () => {
  const { b, ecrits } = banque();
  const r = b.enregistrerQuestion(qcm({ categories: ['mathematiques', 'maths', 'Robotique'] }));
  assert.deepEqual(r.question.categories, ['Mathématiques', 'Robotique']);
  assert.deepEqual(b.categories.perso, ['Robotique']);
  assert.deepEqual(ecrits.find(([cle]) => cle === 'categories'), ['categories', ['Robotique']]);
  const vue = b.vue().categories;
  assert.deepEqual(vue.find((c) => c.nom === 'Robotique'), { nom: 'Robotique', perso: true, nb: 1 });
  assert.equal(vue.find((c) => c.nom === 'Technologie').nb, 23);
});

test('créer, renommer (fusion comprise) et supprimer une catégorie du professeur', () => {
  const { b } = banque();
  assert.deepEqual(b.ajouterCategorie('Robotique'), { categorie: 'Robotique', creee: true });
  assert.deepEqual(b.ajouterCategorie('robotique'), { categorie: 'Robotique', creee: false });
  assert.deepEqual(b.ajouterCategorie('Physique'), { categorie: 'Physique-chimie', creee: false });
  const { question } = b.enregistrerQuestion(qcm({ categories: ['Robotique', 'Technologie'] }));
  assert.equal(b.renommerCategorie('Robotique', 'Robots').categorie, 'Robots');
  assert.deepEqual(b.question(question.id).categories, ['Robots', 'Technologie']);
  // Renommer en une catégorie existante : fusion, sans doublon.
  b.renommerCategorie('Robots', 'technologie');
  assert.deepEqual(b.question(question.id).categories, ['Technologie']);
  assert.deepEqual(b.categories.perso, []);
  b.ajouterCategorie('Club robot');
  b.enregistrerQuestion({ ...b.question(question.id), categories: ['Club robot', 'Technologie'] });
  assert.equal(b.supprimerCategorie('Club robot').questionsModifiees, 1);
  assert.deepEqual(b.question(question.id).categories, ['Technologie']);
  assert.throws(() => b.supprimerCategorie('Technologie'), /départ/);
});

test('import : fichier sans catégorie accepté ; catégories du fichier et catégories créées par un collègue reprises', () => {
  const { b } = banque();
  const r = b.importer({ format: 'robot-rush', categories: ['Atelier robot'], questions: [qcm({ id: 'x1' }), qcm({ id: 'x2', categories: ['maths', 'Codage'] })] });
  assert.equal(r.questions, 2);
  const [x1, x2] = b.questions.slice(-2);
  assert.deepEqual(x1.categories, []);
  assert.deepEqual(x2.categories, ['Mathématiques', 'Codage']);
  assert.deepEqual(b.categories.perso, ['Atelier robot', 'Codage']);
  // L'export emporte les catégories créées.
  assert.deepEqual(b.exporter().categories, ['Atelier robot', 'Codage']);
});

test('catégories perso rechargées depuis le disque, doublons ignorés', () => {
  const c = new Categories({ perso: ['Robotique', 'robotique', 'Maths', ''] });
  assert.deepEqual(c.perso, ['Robotique']);
});
