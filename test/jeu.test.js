'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { Partie, ErreurJeu } = require('../server/jeu');
const { PAIRES_CHANTIER, PAIRES_FARCES } = require('../server/constantes');

// Questions QCM dont la bonne réponse est toujours « B ».
const QUESTIONS = Array.from({ length: 5 }, (_, i) => ({
  id: `q${i}`, type: 'qcm', enonce: `Question ${i}`, donnees: { choix: ['A', 'B', 'C', 'D'], bonne: 1 },
}));

// Générateur pseudo-aléatoire déterministe.
function rngFixe(graine = 42) {
  let s = graine;
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}

function nouvellePartie({ nbEquipes = 3, reglages = {}, eleves = null } = {}) {
  const horloge = { now: 0 };
  const p = new Partie({ questions: QUESTIONS, nbEquipes, reglages, paires: PAIRES_CHANTIER, rng: rngFixe(), maintenant: () => horloge.now });
  const avancerTemps = (ms) => { horloge.now += ms; p.tick(); };
  const liste = eleves || p.equipes.map((e) => [e.id, `eleve${e.id}`]);
  const j = {};
  for (const [equipeId, pseudo] of liste) j[pseudo] = p.rejoindre({ code: p.equipes[equipeId].code, pseudo }).jeton;
  return { p, j, avancerTemps };
}

// Répond juste, quel que soit le mélange des choix.
function bonneReponse(p, jeton) {
  const joueur = p.joueurs.get(jeton);
  const index = joueur.question.vue.choix.indexOf('B');
  return p.repondre(jeton, { reponse: index });
}
function mauvaiseReponse(p, jeton) {
  const joueur = p.joueurs.get(jeton);
  return p.repondre(jeton, { reponse: joueur.question.vue.choix.indexOf('A') });
}

// Attaque avec l'obstacle voulu (on force le tirage pour rendre le test lisible).
function attaquer(p, jeton, obstacle, cible) {
  bonneReponse(p, jeton);
  p.choisirAction(jeton, 'attaque');
  p.joueurs.get(jeton).tirage.obstacles = [obstacle, 'mur'];
  return p.attaquer(jeton, { obstacle, cible });
}
function prendre(p, jeton, solution) {
  bonneReponse(p, jeton);
  p.choisirAction(jeton, 'solution');
  p.joueurs.get(jeton).tirage.solutions = [solution];
  return p.prendreSolution(jeton, solution);
}

test('codes : 4 caractères, sans O, 0, I, 1, tous différents', () => {
  const { p } = nouvellePartie({ nbEquipes: 8 });
  const codes = p.equipes.map((e) => e.code);
  assert.equal(new Set(codes).size, 8);
  for (const c of codes) assert.match(c, /^[A-HJ-NP-Z2-9]{4}$/);
});

test('rejoindre : code en minuscules accepté, code inconnu et pseudo pris refusés', () => {
  const { p } = nouvellePartie({ eleves: [] });
  const code = p.equipes[1].code;
  const j = p.rejoindre({ code: ` ${code.toLowerCase()} `, pseudo: 'Lina' });
  assert.equal(j.equipeId, 1);
  assert.throws(() => p.rejoindre({ code: 'ZZZZ', pseudo: 'Noah' }), ErreurJeu);
  assert.throws(() => p.rejoindre({ code, pseudo: 'lina' }), /déjà pris/);
});

test('reconnexion : le jeton redonne la même équipe et le même pseudo', () => {
  const { p, j } = nouvellePartie();
  p.demarrer();
  p.deconnecter(j.eleve1);
  const retour = p.rejoindre({ jeton: j.eleve1 });
  assert.equal(retour.pseudo, 'eleve1');
  assert.equal(retour.equipeId, 1);
  assert.equal(retour.connecte, true);
});

test('démarrer : avertit quand des équipes sont vides, puis démarre si on force', () => {
  const { p } = nouvellePartie({ nbEquipes: 3, eleves: [[0, 'a'], [1, 'b']] });
  const r = p.demarrer();
  assert.match(r.avertissement, /3 équipes configurées, 2 codes utilisés/);
  assert.equal(p.etat, 'lobby');
  p.demarrer({ forcer: true });
  assert.equal(p.etat, 'en_cours');
});

test('démarrer sans élève : refusé', () => {
  const { p } = nouvellePartie({ eleves: [] });
  assert.throws(() => p.demarrer(), /Aucun élève/);
});

test('bonne réponse puis Avancer : +2 cases et nouvelle question', () => {
  const { p, j } = nouvellePartie();
  p.demarrer();
  assert.deepEqual(bonneReponse(p, j.eleve0), { correct: true });
  p.choisirAction(j.eleve0, 'avancer');
  assert.equal(p.equipes[0].position, 2);
  assert.equal(p.joueurs.get(j.eleve0).phase, 'question');
});

test('la vue élève ne contient jamais la bonne réponse', () => {
  const { p, j } = nouvellePartie();
  p.demarrer();
  const vue = JSON.stringify(p.vueEleve(j.eleve0));
  assert.ok(!vue.includes('bonne'));
  assert.ok(!vue.includes('ordre'));
});

test('mauvaise réponse : 3 s d\'attente puis nouvelle question', () => {
  const { p, j, avancerTemps } = nouvellePartie();
  p.demarrer();
  assert.deepEqual(mauvaiseReponse(p, j.eleve0), { correct: false });
  const joueur = p.joueurs.get(j.eleve0);
  assert.equal(joueur.phase, 'erreur');
  assert.equal(joueur.retour.bonne, 'B');
  assert.throws(() => p.choisirAction(j.eleve0, 'avancer'));
  avancerTemps(2900);
  assert.equal(joueur.phase, 'erreur');
  avancerTemps(200);
  assert.equal(joueur.phase, 'question');
});

test('temps dépassé = mauvaise réponse', () => {
  const { p, j, avancerTemps } = nouvellePartie();
  p.demarrer();
  avancerTemps(30001);
  const joueur = p.joueurs.get(j.eleve0);
  assert.equal(joueur.phase, 'erreur');
  assert.equal(joueur.retour.tempsDepasse, true);
});

test('délai de choix écoulé : Avancer par défaut', () => {
  const { p, j, avancerTemps } = nouvellePartie();
  p.demarrer();
  bonneReponse(p, j.eleve0);
  avancerTemps(8001);
  assert.equal(p.equipes[0].position, 2);
});

test('attaque sans solution en stock : robot bloqué 15 s, puis protégé 3 s', () => {
  const { p, j, avancerTemps } = nouvellePartie();
  p.demarrer();
  attaquer(p, j.eleve0, 'trou', 1);
  const cible = p.equipes[1];
  assert.equal(cible.blocage.obstacle, 'trou');
  assert.equal(p.joueurs.get(j.eleve0).stats.attaques, 1);
  // Bloquée : impossible d'avancer, impossible de recevoir un autre obstacle.
  bonneReponse(p, j.eleve1);
  assert.throws(() => p.choisirAction(j.eleve1, 'avancer'), /bloqué/);
  assert.throws(() => attaquer(p, j.eleve2, 'mur', 1), /déjà bloquée/);
  avancerTemps(15000);
  assert.equal(cible.blocage, null);
  // Protégée 3 s.
  p.joueurs.get(j.eleve2).phase = 'question';
  assert.throws(() => attaquer(p, j.eleve2, 'mur', 1), /protégée/);
  avancerTemps(3000);
  p.joueurs.get(j.eleve2).phase = 'question';
  attaquer(p, j.eleve2, 'mur', 1);
  assert.equal(cible.blocage.obstacle, 'mur');
});

test('solution en stock : consommée automatiquement, obstacle annulé', () => {
  const { p, j } = nouvellePartie();
  p.demarrer();
  prendre(p, j.eleve1, 'pont');
  assert.equal(p.equipes[1].stock.pont, 1);
  attaquer(p, j.eleve0, 'trou', 1);
  assert.equal(p.equipes[1].stock.pont, 0);
  assert.equal(p.equipes[1].blocage, null);
  assert.equal(p.fil[0].type, 'parade');
});

test('coéquipier qui prend la bonne solution : déblocage immédiat, solution consommée', () => {
  const { p, j } = nouvellePartie({ eleves: [[0, 'a'], [1, 'b'], [1, 'c'], [2, 'd']] });
  p.demarrer();
  attaquer(p, j.a, 'rocher', 1);
  assert.ok(p.equipes[1].blocage);
  prendre(p, j.c, 'pelleteuse');
  assert.equal(p.equipes[1].blocage, null);
  assert.equal(p.equipes[1].stock.pelleteuse, 0);
  assert.ok(p.equipes[1].protegeJusqua > p.t);
  assert.equal(p.joueurs.get(j.c).stats.solutions, 1);
});

test('mauvaise solution pendant un blocage : stockée, le robot reste bloqué', () => {
  const { p, j } = nouvellePartie();
  p.demarrer();
  attaquer(p, j.eleve0, 'boue', 1);
  prendre(p, j.eleve1, 'pont');
  assert.ok(p.equipes[1].blocage);
  assert.equal(p.equipes[1].stock.pont, 1);
});

test('solution garantie : le tirage contient celle qui débloque', () => {
  const { p, j } = nouvellePartie();
  p.demarrer();
  for (let essai = 0; essai < 20; essai++) {
    p.equipes[1].blocage = { obstacle: 'mur', finA: p.t + 15000 };
    p.joueurs.get(j.eleve1).phase = 'question';
    bonneReponse(p, j.eleve1);
    assert.equal(p.options(p.joueurs.get(j.eleve1)).avancer, false);
    p.choisirAction(j.eleve1, 'solution');
    assert.ok(p.joueurs.get(j.eleve1).tirage.solutions.includes('echelle'));
  }
});

test('hasard total : le tirage ne contient pas toujours la solution qui débloque', () => {
  const { p, j } = nouvellePartie({ reglages: { solutionGarantie: false } });
  p.demarrer();
  let absente = 0;
  for (let essai = 0; essai < 40; essai++) {
    p.equipes[1].blocage = { obstacle: 'mur', finA: p.t + 15000 };
    p.joueurs.get(j.eleve1).phase = 'question';
    bonneReponse(p, j.eleve1);
    p.choisirAction(j.eleve1, 'solution');
    if (!p.joueurs.get(j.eleve1).tirage.solutions.includes('echelle')) absente++;
  }
  assert.ok(absente > 0);
});

test('stock plein : plafonné à 3, exclu du tirage, option grisée quand tout est plein', () => {
  const { p, j } = nouvellePartie();
  p.demarrer();
  for (let i = 0; i < 3; i++) prendre(p, j.eleve0, 'pont');
  assert.equal(p.equipes[0].stock.pont, 3);
  bonneReponse(p, j.eleve0);
  p.choisirAction(j.eleve0, 'solution');
  assert.ok(!p.joueurs.get(j.eleve0).tirage.solutions.includes('pont'));
  p.equipes[0].stock = { pont: 3, echelle: 3, pelleteuse: 3, chenilles: 3 };
  p.joueurs.get(j.eleve0).phase = 'question';
  bonneReponse(p, j.eleve0);
  assert.equal(p.options(p.joueurs.get(j.eleve0)).solution, false);
  assert.throws(() => p.choisirAction(j.eleve0, 'solution'), /plein/);
});

test('2 équipes : la cible est automatique', () => {
  const { p, j } = nouvellePartie({ nbEquipes: 2 });
  p.demarrer();
  bonneReponse(p, j.eleve0);
  p.choisirAction(j.eleve0, 'attaque');
  const obstacle = p.joueurs.get(j.eleve0).tirage.obstacles[0];
  p.attaquer(j.eleve0, { obstacle });
  assert.ok(p.equipes[1].blocage);
});

test('on ne peut pas s\'attaquer soi-même', () => {
  const { p, j } = nouvellePartie();
  p.demarrer();
  assert.throws(() => attaquer(p, j.eleve0, 'trou', 0), /adverse/);
});

test('aucune cible disponible : Attaquer grisé', () => {
  const { p, j } = nouvellePartie();
  p.demarrer();
  p.equipes[1].blocage = { obstacle: 'trou', finA: 99999 };
  p.equipes[2].protegeJusqua = 99999;
  bonneReponse(p, j.eleve0);
  assert.equal(p.options(p.joueurs.get(j.eleve0)).attaque, false);
});

test('équipe ciblée pendant que son élève choisit : « Avancer » devient impossible', () => {
  const { p, j } = nouvellePartie();
  p.demarrer();
  bonneReponse(p, j.eleve1);
  attaquer(p, j.eleve0, 'trou', 1);
  assert.throws(() => p.choisirAction(j.eleve1, 'avancer'), /bloqué/);
});

test('délai écoulé pendant un blocage : une solution est prise à la place d\'Avancer', () => {
  const { p, j, avancerTemps } = nouvellePartie();
  p.demarrer();
  attaquer(p, j.eleve0, 'trou', 1);
  bonneReponse(p, j.eleve1);
  avancerTemps(8001);
  assert.equal(p.equipes[1].position, 0);
  assert.equal(p.joueurs.get(j.eleve1).stats.solutions, 1);
  assert.equal(p.equipes[1].blocage, null); // solution garantie : le pont a été pris
});

test('arrivée : première équipe à 30 cases gagne', () => {
  const { p, j } = nouvellePartie();
  p.demarrer();
  p.equipes[2].position = 28;
  bonneReponse(p, j.eleve2);
  p.choisirAction(j.eleve2, 'avancer');
  assert.equal(p.etat, 'terminee');
  assert.equal(p.resultat.raison, 'arrivee');
  assert.equal(p.resultat.classement[0].equipe, 2);
  assert.equal(p.resultat.meilleurs.justes.pseudo, 'eleve2');
  assert.equal(p.joueurs.get(j.eleve0).phase, 'fin');
});

test('fin du temps : la plus avancée gagne, égalité départagée par les réponses justes', () => {
  const { p, avancerTemps } = nouvellePartie();
  p.demarrer();
  Object.assign(p.equipes[0], { position: 10, justes: 5 });
  Object.assign(p.equipes[1], { position: 10, justes: 7 });
  Object.assign(p.equipes[2], { position: 4, justes: 9 });
  avancerTemps(12 * 60000);
  assert.equal(p.etat, 'terminee');
  assert.equal(p.resultat.raison, 'temps');
  assert.deepEqual(p.resultat.classement.map((c) => [c.equipe, c.rang]), [[1, 1], [0, 2], [2, 3]]);
});

test('égalité parfaite : ex æquo', () => {
  const { p } = nouvellePartie();
  p.demarrer();
  Object.assign(p.equipes[0], { position: 10, justes: 5 });
  Object.assign(p.equipes[1], { position: 10, justes: 5 });
  p.arreter();
  assert.deepEqual(p.resultat.classement.map((c) => c.rang), [1, 1, 3]);
});

test('pause : le temps, les blocages et les questions sont gelés', () => {
  const { p, j, avancerTemps } = nouvellePartie();
  p.demarrer();
  attaquer(p, j.eleve0, 'trou', 1);
  const restant = p.equipes[1].blocage.finA - p.t;
  p.pause();
  avancerTemps(60000);
  assert.ok(p.equipes[1].blocage);
  assert.equal(p.equipes[1].blocage.finA - p.t, restant);
  assert.throws(() => bonneReponse(p, j.eleve2), /pause/);
  p.reprendre();
  avancerTemps(restant);
  assert.equal(p.equipes[1].blocage, null);
});

test('élève déconnecté : sa question expire sans erreur et il en reçoit une à son retour', () => {
  const { p, j, avancerTemps } = nouvellePartie();
  p.demarrer();
  p.deconnecter(j.eleve0);
  avancerTemps(31000);
  const joueur = p.joueurs.get(j.eleve0);
  assert.equal(joueur.phase, 'attente');
  p.connecter(j.eleve0);
  assert.equal(joueur.phase, 'question');
});

test('élève qui rejoint en cours de partie : reçoit une question', () => {
  const { p } = nouvellePartie();
  p.demarrer();
  const nouveau = p.rejoindre({ code: p.equipes[0].code, pseudo: 'Retard' });
  assert.equal(nouveau.phase, 'question');
});

test('retirer et déplacer un élève', () => {
  const { p, j } = nouvellePartie();
  const retires = [];
  p.on('retire', (jeton) => retires.push(jeton));
  p.deplacerEleve(j.eleve0, 2);
  assert.equal(p.joueurs.get(j.eleve0).equipeId, 2);
  p.retirerEleve(j.eleve1);
  assert.deepEqual(retires, [j.eleve1]);
  assert.equal(p.joueurs.has(j.eleve1), false);
});

test('moins d\'équipes en salle d\'attente : les élèves des équipes supprimées sont renvoyés', () => {
  const { p, j } = nouvellePartie({ nbEquipes: 4 });
  const retires = [];
  p.on('retire', (jeton) => retires.push(jeton));
  p.configurer({ nbEquipes: 2 });
  assert.deepEqual(retires.sort(), [j.eleve2, j.eleve3].sort());
});

test('réglages : bornes vérifiées et verrouillés après le départ', () => {
  const { p } = nouvellePartie();
  assert.throws(() => p.configurer({ reglages: { longueur: 1 } }), /entre 5 et 100/);
  p.configurer({ reglages: { longueur: 40 } });
  assert.equal(p.reglages.longueur, 40);
  p.demarrer();
  assert.throws(() => p.configurer({ reglages: { longueur: 30 } }), /verrouillés/);
});

test('questions : pas de répétition pour un élève tant que possible', () => {
  const { p, j } = nouvellePartie();
  p.demarrer();
  const vues = [];
  for (let i = 0; i < QUESTIONS.length; i++) {
    vues.push(p.joueurs.get(j.eleve0).question.q.id);
    bonneReponse(p, j.eleve0);
    p.choisirAction(j.eleve0, 'avancer');
  }
  assert.equal(new Set(vues).size, QUESTIONS.length);
});

test('nouvelle partie avec les mêmes équipes : tout est remis à zéro, élèves gardés', () => {
  const { p, j } = nouvellePartie();
  p.demarrer();
  prendre(p, j.eleve0, 'pont');
  p.arreter();
  p.nouvellePartie({ garderEquipes: true });
  assert.equal(p.etat, 'lobby');
  assert.equal(p.equipes[0].stock.pont, 0);
  assert.equal(p.joueurs.size, 3);
  p.nouvellePartie({ garderEquipes: false });
  assert.equal(p.joueurs.size, 0);
});

test('pseudos signalés : mots isolés, variantes leet, sans faux positifs', () => {
  const { pseudoSignale } = require('../server/jeu');
  for (const p of ['Pr0ut', 'gros caca', 'GrosCaca', 'CON', 'Merdouille']) assert.equal(pseudoSignale(p), true, p);
  for (const p of ['Constance', 'Pascal', 'Lina', 'Noah', 'Scott', 'Bitcoin']) assert.equal(pseudoSignale(p), false, p);
});

test('fil : le pseudo de l\'élève accompagne les actions de son équipe', () => {
  const { p, j } = nouvellePartie();
  p.demarrer();
  prendre(p, j.eleve0, 'pont');
  assert.equal(p.fil[0].pseudo, 'eleve0');
  attaquer(p, j.eleve1, 'trou', 0);
  assert.equal(p.fil[0].type, 'parade');
  assert.match(p.fil[0].texte, /franchit le trou avec son pont/);
});

test('fin du blocage « solution » : pas de fin automatique, seule la solution débloque', () => {
  const { p, j, avancerTemps } = nouvellePartie({ reglages: { finBlocage: 'solution' } });
  p.demarrer();
  attaquer(p, j.eleve0, 'trou', 1);
  avancerTemps(20000); // plus que la durée de blocage (15 s), moins que le temps de question (30 s)
  assert.equal(p.equipes[1].blocage.obstacle, 'trou');
  const vue = p.vuePublique().equipes[1].blocage;
  assert.equal(vue.restantMs, null);
  assert.equal(vue.solution, 'pont');
  prendre(p, j.eleve1, 'echelle');
  assert.ok(p.equipes[1].blocage, 'une autre solution ne débloque pas');
  prendre(p, j.eleve1, 'pont');
  assert.equal(p.equipes[1].blocage, null);
});

test('fin du blocage : réglage inconnu ignoré, durée par défaut', () => {
  const { p } = nouvellePartie({ reglages: { finBlocage: 'jamais' } });
  assert.equal(p.reglages.finBlocage, 'duree');
});

// Joue un tour complet pour un élève : rate les questions demandées, réussit les autres. Renvoie l'ordre vu.
function jouerTour(p, jeton, avancerTemps, rater = () => false) {
  const vues = [];
  for (let i = 0; i < QUESTIONS.length; i++) {
    const id = p.joueurs.get(jeton).question.q.id;
    vues.push(id);
    if (rater(id, i)) { mauvaiseReponse(p, jeton); avancerTemps(3000); } else { bonneReponse(p, jeton); p.choisirAction(jeton, 'avancer'); }
  }
  return vues;
}

test('deuxième tour : les questions ratées passent en premier (ordre aléatoire)', () => {
  const { p, j, avancerTemps } = nouvellePartie();
  p.demarrer();
  const tour1 = jouerTour(p, j.eleve0, avancerTemps, (id, i) => i === 1 || i === 3);
  assert.equal(new Set(tour1).size, QUESTIONS.length);
  const ratees = new Set([tour1[1], tour1[3]]);
  const tour2 = jouerTour(p, j.eleve0, avancerTemps, (id) => id === tour1[3]);
  assert.equal(new Set(tour2).size, QUESTIONS.length, 'toutes les questions une fois au deuxième tour');
  assert.deepEqual(new Set(tour2.slice(0, 2)), ratees, 'les deux ratées d\'abord');
});

test('deuxième tour : les questions ratées passent en premier (ordre du parcours)', () => {
  const horloge = { now: 0 };
  const parcours = { id: 'p', nom: 'P', ordre_aleatoire: false, questions: QUESTIONS.map((q) => q.id) };
  const p = new Partie({ questions: QUESTIONS, parcours, nbEquipes: 2, paires: PAIRES_CHANTIER,
    reglages: { serie: 0, casesSpeciales: false, rattrapage: false }, rng: rngFixe(), maintenant: () => horloge.now });
  const avancerTemps = (ms) => { horloge.now += ms; p.tick(); };
  const jeton = p.rejoindre({ code: p.equipes[0].code, pseudo: 'a' }).jeton;
  p.rejoindre({ code: p.equipes[1].code, pseudo: 'b' });
  p.demarrer();
  const tour1 = jouerTour(p, jeton, avancerTemps, (id) => id === 'q1' || id === 'q3');
  assert.deepEqual(tour1, ['q0', 'q1', 'q2', 'q3', 'q4']);
  const tour2 = jouerTour(p, jeton, avancerTemps);
  assert.deepEqual(tour2, ['q1', 'q3', 'q0', 'q2', 'q4']);
  const tour3 = jouerTour(p, jeton, avancerTemps);
  assert.deepEqual(tour3, ['q0', 'q1', 'q2', 'q3', 'q4'], 'tout réussi au tour 2 : retour à l\'ordre du parcours');
});

test('élève qui quitte la page : compté à part, revient avec son jeton', () => {
  const { p, j } = nouvellePartie();
  p.deconnecter(j.eleve1);
  const v = p.vuePublique({ avecEleves: true });
  assert.equal(v.nbEleves, 3);
  assert.equal(v.nbConnectes, 2);
  assert.equal(v.equipes[1].nbConnectes, 0);
  assert.deepEqual(v.equipes[1].partis, ['eleve1']);
  assert.deepEqual(v.equipes[1].eleves, []);
  p.connecter(j.eleve1);
  assert.equal(p.vuePublique({ avecEleves: true }).equipes[1].eleves[0], 'eleve1');
});

test('bilan de fin de partie : par équipe et par question, sans aucun pseudo', () => {
  const { p, j, avancerTemps } = nouvellePartie();
  const bilans = [];
  p.on('bilan', (b) => bilans.push(b));
  p.demarrer();
  const q0 = p.joueurs.get(j.eleve0).question.q.id;
  bonneReponse(p, j.eleve0);
  const q1 = p.joueurs.get(j.eleve1).question.q.id;
  mauvaiseReponse(p, j.eleve1);
  avancerTemps(30001); // eleve2 (et les autres questions en cours) : temps écoulé
  p.arreter();
  assert.equal(bilans.length, 1);
  const b = bilans[0];
  assert.equal(b.raison, 'arret');
  assert.equal(b.nbEleves, 3);
  assert.equal(b.equipes.length, 3);
  const rouge = b.equipes.find((e) => e.nom === 'Rouge');
  assert.equal(rouge.justes, 1);
  const bleue = b.equipes.find((e) => e.nom === 'Bleue');
  assert.ok(bleue.fausses >= 1);
  const stat = (id) => b.questions.find((x) => x.id === id);
  assert.ok(stat(q0).justes >= 1);
  assert.ok(stat(q1).fausses >= 1);
  assert.ok(b.questions.some((x) => x.tempsEcoules >= 1));
  for (const x of b.questions) assert.ok(x.posees >= x.justes + x.fausses + x.tempsEcoules, x.id);
  assert.equal(stat(q0).parEquipe.Rouge.justes >= 1, true);
  const texte = JSON.stringify(b);
  for (const pseudo of ['eleve0', 'eleve1', 'eleve2']) assert.ok(!texte.includes(pseudo), `pseudo ${pseudo} dans le bilan`);
});

test('bilan : rien d\'enregistré si personne n\'a répondu', () => {
  const { p } = nouvellePartie();
  const bilans = [];
  p.on('bilan', (b) => bilans.push(b));
  p.demarrer();
  p.arreter();
  assert.equal(bilans.length, 0);
});

test('question bonus : cases gagnées tout de suite, puis le choix habituel ; perdu si l\'équipe est bloquée', () => {
  const horloge = { now: 0 };
  const questions = QUESTIONS.map((q) => ({ ...q, bonus: 3 }));
  const p = new Partie({ questions, nbEquipes: 2, paires: PAIRES_CHANTIER, rng: rngFixe(), maintenant: () => horloge.now });
  const a = p.rejoindre({ code: p.equipes[0].code, pseudo: 'a' }).jeton;
  const b = p.rejoindre({ code: p.equipes[1].code, pseudo: 'b' }).jeton;
  p.demarrer();
  assert.equal(p.vueEleve(a).question.bonus, 3);
  bonneReponse(p, a);
  assert.equal(p.equipes[0].position, 3);
  assert.equal(p.joueurs.get(a).phase, 'action');
  assert.equal(p.joueurs.get(a).retour.bonus, 3);
  assert.equal(p.fil[0].type, 'bonus');
  p.choisirAction(a, 'avancer');
  assert.equal(p.equipes[0].position, 5);
  // Équipe bloquée : pas de bonus.
  bonneReponse(p, b);
  p.choisirAction(b, 'attaque');
  p.joueurs.get(b).tirage.obstacles = ['trou', 'mur'];
  p.attaquer(b, { obstacle: 'trou', cible: 0 });
  bonneReponse(p, a);
  assert.equal(p.equipes[0].position, 5);
  assert.equal(p.joueurs.get(a).retour.bonusPerdu, 3);
});

test('question bonus : le bonus peut faire franchir l\'arrivée', () => {
  const horloge = { now: 0 };
  const p = new Partie({ questions: QUESTIONS.map((q) => ({ ...q, bonus: 5 })), nbEquipes: 2, reglages: { longueur: 5 }, paires: PAIRES_CHANTIER, rng: rngFixe(), maintenant: () => horloge.now });
  const a = p.rejoindre({ code: p.equipes[0].code, pseudo: 'a' }).jeton;
  p.rejoindre({ code: p.equipes[1].code, pseudo: 'b' });
  p.demarrer();
  bonneReponse(p, a);
  assert.equal(p.etat, 'terminee');
  assert.equal(p.resultat.raison, 'arrivee');
});

test('changer d\'équipe : possible avant le départ seulement', () => {
  const { p, j } = nouvellePartie();
  const retires = [];
  p.on('retire', (jeton) => retires.push(jeton));
  p.quitterEquipe(j.eleve0);
  assert.equal(p.joueurs.has(j.eleve0), false);
  assert.deepEqual(retires, [j.eleve0]);
  // Le même pseudo peut rejoindre une autre équipe.
  p.rejoindre({ code: p.equipes[2].code, pseudo: 'eleve0' });
  p.demarrer({ forcer: true });
  assert.throws(() => p.quitterEquipe(j.eleve1), /professeur/);
});

test('thème par défaut : farces (tarte, slime, banane, bug) avec leurs solutions', () => {
  const p = new Partie({ questions: QUESTIONS, nbEquipes: 2 });
  assert.deepEqual(p.paires.map((x) => x.obstacle.id), ['tarte', 'slime', 'banane', 'bug']);
  assert.deepEqual(p.paires.map((x) => x.solution.id), ['essuie-glace', 'aspirateur', 'ventouses', 'antivirus']);
  assert.deepEqual(p.paires, PAIRES_FARCES);
});

test('choix des couleurs : les équipes gardent leur code et leurs élèves, une couleur retirée renvoie ses élèves', () => {
  const { p, j } = nouvellePartie({ nbEquipes: 3 }); // Rouge, Bleue, Verte avec un élève chacune
  const [rouge, bleue] = p.equipes;
  const retires = [];
  p.on('retire', (jeton) => retires.push(jeton));
  p.configurer({ couleurs: ['Rose', 'Bleue', 'Rouge'] });
  assert.deepEqual(p.equipes.map((e) => e.nom), ['Rose', 'Bleue', 'Rouge']);
  assert.deepEqual(p.equipes.map((e) => e.id), [0, 1, 2]);
  assert.equal(p.equipes[2].code, rouge.code);
  assert.equal(p.equipes[1].code, bleue.code);
  assert.equal(new Set(p.equipes.map((e) => e.code)).size, 3);
  assert.equal(p.joueurs.get(j.eleve0).equipeId, 2); // l'élève de la Rouge suit son équipe
  assert.equal(p.joueurs.get(j.eleve1).equipeId, 1);
  assert.deepEqual(retires, [j.eleve2]); // la Verte a disparu
  // Changer ensuite le nombre d'équipes garde les couleurs choisies en tête.
  p.configurer({ nbEquipes: 4 });
  assert.deepEqual(p.equipes.map((e) => e.nom), ['Rose', 'Bleue', 'Rouge', 'Verte']);
  assert.throws(() => p.configurer({ couleurs: ['Rose'] }), ErreurJeu);
  assert.throws(() => p.configurer({ couleurs: ['Rose', 'Rose'] }), ErreurJeu);
  assert.throws(() => p.configurer({ couleurs: ['Rose', 'Mauve'] }), ErreurJeu);
});

test('couleurs enregistrées : une nouvelle partie part des couleurs choisies', () => {
  const p = new Partie({ questions: QUESTIONS, couleurs: ['Violette', 'Orange'], nbEquipes: 4 });
  assert.deepEqual(p.equipes.map((e) => e.nom), ['Violette', 'Orange']);
  p.nouvellePartie({ garderEquipes: false });
  assert.deepEqual(p.equipes.map((e) => e.nom), ['Violette', 'Orange']);
});

// ---------- Séries, cases spéciales, rattrapage ----------

const SANS_BONUS = { serie: 0, casesSpeciales: false, rattrapage: false };

test('série : 3 bonnes réponses d\'affilée donnent 1 case, une erreur remet à zéro', () => {
  const { p, j } = nouvellePartie({ reglages: { ...SANS_BONUS, serie: 3 } });
  p.demarrer();
  const e = p.equipes[0];
  const jouer = () => { bonneReponse(p, j.eleve0); p.choisirAction(j.eleve0, 'avancer'); };
  jouer(); jouer();
  assert.equal(e.position, 4);
  bonneReponse(p, j.eleve0);
  assert.equal(e.position, 5, 'boost immédiat à la 3e');
  assert.equal(p.joueurs.get(j.eleve0).retour.boost, true);
  p.choisirAction(j.eleve0, 'avancer');
  mauvaiseReponse(p, j.eleve0);
  assert.equal(p.vueEleve(j.eleve0).serie, 0);
});

test('série : boost perdu si l\'équipe est bloquée', () => {
  const { p, j } = nouvellePartie({ reglages: { ...SANS_BONUS, serie: 1 } });
  p.demarrer();
  attaquer(p, j.eleve1, 'mur', 0);
  const avant = p.equipes[0].position;
  bonneReponse(p, j.eleve0);
  assert.equal(p.equipes[0].position, avant);
  assert.equal(p.joueurs.get(j.eleve0).retour.boost, false);
});

test('cases spéciales : réparties sur la piste, jamais au départ ni à l\'arrivée', () => {
  const { p } = nouvellePartie({ reglages: { ...SANS_BONUS, casesSpeciales: true } });
  p.demarrer();
  assert.equal(p.cases.length, 5);
  for (const c of p.cases) {
    assert.ok(c.position > 0 && c.position < 30);
    assert.ok(['turbo', 'bouclier', 'coffre'].includes(c.type));
  }
  assert.deepEqual(p.vuePublique().cases, p.cases);
});

test('cases spéciales : turbo, bouclier et coffre', () => {
  const { p, j } = nouvellePartie({ reglages: { ...SANS_BONUS, casesSpeciales: true } });
  p.demarrer();
  p.cases = [{ position: 2, type: 'turbo' }, { position: 6, type: 'bouclier' }, { position: 8, type: 'coffre' }];
  const e = p.equipes[0];
  bonneReponse(p, j.eleve0); p.choisirAction(j.eleve0, 'avancer');
  assert.equal(e.position, 4, 'turbo : 2 + 2');
  bonneReponse(p, j.eleve0); p.choisirAction(j.eleve0, 'avancer');
  assert.equal(e.position, 6);
  assert.ok(e.protegeJusqua > p.t, 'bouclier');
  assert.equal(p.ciblesPossibles(p.equipes[1]).some((x) => x.id === 0), false);
  bonneReponse(p, j.eleve0); p.choisirAction(j.eleve0, 'avancer');
  assert.equal(Object.values(e.stock).reduce((a, b) => a + b, 0), 1, 'coffre : une solution en stock');
});

test('rattrapage : une équipe loin derrière gagne 1 case de plus', () => {
  const { p, j } = nouvellePartie({ reglages: { ...SANS_BONUS, rattrapage: true } });
  p.demarrer();
  p.equipes[1].position = 10;
  assert.equal(p.vuePublique().equipes[0].aspiration, true);
  bonneReponse(p, j.eleve0); p.choisirAction(j.eleve0, 'avancer');
  assert.equal(p.equipes[0].position, 3);
  assert.equal(p.vuePublique().equipes[1].aspiration, false);
});

test('arrivée par une case turbo : la course se termine', () => {
  const { p, j } = nouvellePartie({ reglages: { ...SANS_BONUS, longueur: 10, casesSpeciales: true } });
  p.demarrer();
  p.cases = [{ position: 9, type: 'turbo' }];
  p.equipes[0].position = 7;
  bonneReponse(p, j.eleve0); p.choisirAction(j.eleve0, 'avancer');
  assert.equal(p.etat, 'terminee');
  assert.equal(p.equipes[0].position, 10);
});

test('grande course : les questions de plusieurs parcours sont posées mélangées entre elles', () => {
  const parcours = { id: 'p1', ids: ['p1', 'p2'], nom: 'A + B', ordre_aleatoire: true, questions: QUESTIONS.map((q) => q.id) };
  const p = new Partie({ questions: QUESTIONS, parcours, nbEquipes: 2, paires: PAIRES_CHANTIER });
  assert.equal(p.questions.length, QUESTIONS.length);
  assert.deepEqual(p.vueAdmin().parcoursIds, ['p1', 'p2']);
  const ordres = new Set();
  for (let i = 0; i < 20; i++) ordres.add(p.nouveauTour({ fautes: new Set(), question: null }).join());
  assert.ok(ordres.size > 1, 'ordre tiré au hasard à chaque tour');
});

test('le professeur renomme une équipe sans changer sa couleur', () => {
  const { p } = nouvellePartie();
  p.renommerEquipe(0, '  Les   Fusées ');
  assert.equal(p.equipes[0].nom, 'Les Fusées');
  assert.equal(p.equipes[0].couleurNom, 'Rouge');
  assert.equal(p.vuePublique().equipes[0].couleurNom, 'Rouge');
  assert.throws(() => p.renommerEquipe(1, 'les fusées'), /déjà/);
  assert.throws(() => p.renommerEquipe(1, 'Un nom beaucoup trop long'), /trop long/);
  // Changer les couleurs garde l'équipe renommée et ses élèves.
  const nbAvant = p.joueurs.size;
  p.changerCouleurs(['Rouge', 'Bleue', 'Verte', 'Jaune']);
  assert.equal(p.equipes[0].nom, 'Les Fusées');
  assert.equal(p.joueurs.size, nbAvant);
  p.renommerEquipe(0, '');
  assert.equal(p.equipes[0].nom, 'Rouge');
});

test('pénalité : l\'équipe recule, sans passer sous le départ', () => {
  const { p, j } = nouvellePartie();
  assert.throws(() => p.penaliser(0, 2), /pendant la course/);
  p.demarrer({ forcer: true });
  p.equipes[1].position = 5;
  assert.equal(p.penaliser(1, 3).recul, 3);
  assert.equal(p.equipes[1].position, 2);
  assert.equal(p.penaliser(1, 3).recul, 2);
  assert.equal(p.equipes[1].position, 0);
  assert.equal(p.fil[0].type, 'penalite');
  assert.throws(() => p.penaliser(1, 9), /1 à 5/);
  assert.ok(j);
});

test('le professeur renomme un élève, et le fil oublie l\'ancien pseudo', () => {
  const { p, j } = nouvellePartie();
  const jeton = j.eleve0;
  p.joueurs.get(jeton).signale = true;
  p.ajouterFil({ type: 'stock', equipe: 0, pseudo: 'eleve0', texte: 'eleve0 a pris un aspirateur' });
  p.renommerEleve(jeton, '  Lou  ');
  const eleve = p.joueurs.get(jeton);
  assert.equal(eleve.pseudo, 'Lou');
  assert.equal(eleve.signale, false);
  assert.equal(p.fil[0].pseudo, 'Lou');
  assert.equal(p.fil[0].texte, 'Lou a pris un aspirateur');
  assert.equal(p.vueEleve(jeton).pseudo, 'Lou');
  assert.throws(() => p.renommerEleve(jeton, 'ELEVE1'), /déjà pris/);
  assert.throws(() => p.renommerEleve(jeton, '   '), /Choisis/);
  assert.throws(() => p.renommerEleve('inconnu', 'Zoé'), /introuvable/);
  // Son ancien pseudo est de nouveau libre.
  assert.ok(p.rejoindre({ code: p.equipes[1].code, pseudo: 'eleve0' }));
});
