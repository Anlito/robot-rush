'use strict';

const blocs = require('./blocs');

// Un type de question = quatre fonctions côté serveur :
//  - preparer(q, rng) : vue envoyée à l'élève (jamais la bonne réponse) + données privées gardées par le serveur ;
//  - valider(q, reponse, prive) : true si la réponse est juste ;
//  - textes(q, reponse, prive) : { donnee, bonne } en clair, affichés après une mauvaise réponse ;
//  - verifier(q) : message d'erreur si la question est mal remplie, sinon null.

function melanger(tableau, rng) {
  const t = tableau.slice();
  for (let i = t.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [t[i], t[j]] = [t[j], t[i]];
  }
  return t;
}

const nettoyer = (t) => String(t ?? '').trim().replace(/\s+/g, ' ');
const pareil = (a, b) => nettoyer(a).toLowerCase() === nettoyer(b).toLowerCase();

// ---------- 1. QCM : 4 réponses, une bonne ----------
const qcm = {
  preparer(q, rng) {
    const choix = q.donnees.choix;
    // ordre[i] = index d'origine du choix affiché en position i
    const ordre = melanger(choix.map((_, i) => i), rng);
    return { vue: { choix: ordre.map((i) => choix[i]) }, prive: { ordre } };
  },
  valider(q, reponse, prive) {
    const i = Number(reponse);
    if (!Number.isInteger(i) || i < 0 || i >= prive.ordre.length) return false;
    return prive.ordre[i] === q.donnees.bonne;
  },
  textes(q, reponse, prive) {
    const i = Number(reponse);
    const donnee = Number.isInteger(i) && prive.ordre[i] !== undefined ? q.donnees.choix[prive.ordre[i]] : null;
    return { donnee, bonne: q.donnees.choix[q.donnees.bonne] };
  },
  verifier(q) {
    const d = q.donnees || {};
    if (!Array.isArray(d.choix) || d.choix.length < 2) return 'il faut au moins 2 réponses';
    if (d.choix.some((c) => !nettoyer(c))) return 'une réponse est vide';
    if (!Number.isInteger(d.bonne) || d.bonne < 0 || d.bonne >= d.choix.length) return 'bonne réponse non choisie';
    return null;
  },
};

// ---------- 2. Remise en ordre ----------
// L'élève renvoie les positions affichées dans l'ordre qu'il a choisi. On compare les textes :
// deux étapes identiques (« Attendre 1 s » deux fois) sont donc interchangeables.
const ordre = {
  preparer(q, rng) {
    const elements = q.donnees.elements;
    let affichage = melanger(elements.map((_, i) => i), rng);
    // Jamais déjà dans le bon ordre au départ.
    for (let essai = 0; essai < 10 && affichage.every((v, i) => elements[v] === elements[i]); essai++) affichage = melanger(affichage, rng);
    return { vue: { elements: affichage.map((i) => elements[i]) }, prive: { affichage } };
  },
  lire(q, reponse, prive) {
    if (!Array.isArray(reponse) || reponse.length !== prive.affichage.length) return null;
    const vus = new Set();
    const textes = [];
    for (const r of reponse) {
      const i = Number(r);
      if (!Number.isInteger(i) || i < 0 || i >= prive.affichage.length || vus.has(i)) return null;
      vus.add(i);
      textes.push(q.donnees.elements[prive.affichage[i]]);
    }
    return textes;
  },
  valider(q, reponse, prive) {
    const textes = ordre.lire(q, reponse, prive);
    return Boolean(textes) && textes.every((t, i) => t === q.donnees.elements[i]);
  },
  textes(q, reponse, prive) {
    const textes = ordre.lire(q, reponse, prive);
    return { donnee: textes ? textes.join(' → ') : null, bonne: q.donnees.elements.join(' → ') };
  },
  verifier(q) {
    const e = (q.donnees || {}).elements;
    if (!Array.isArray(e) || e.length < 2) return 'il faut au moins 2 étapes';
    if (e.some((x) => !nettoyer(x))) return 'une étape est vide';
    return null;
  },
};

// ---------- 3. Calcul : réponse numérique exacte ----------
function lireNombre(texte) {
  const t = String(texte ?? '').trim().replace(/\s/g, '').replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}
const calcul = {
  preparer(q) {
    return { vue: { unite: q.donnees.unite || null }, prive: {} };
  },
  valider(q, reponse) {
    const n = lireNombre(reponse);
    return n !== null && Math.abs(n - Number(q.donnees.reponse)) < 1e-9;
  },
  textes(q, reponse) {
    const u = q.donnees.unite ? ` ${q.donnees.unite}` : '';
    const n = lireNombre(reponse);
    return { donnee: reponse === null || reponse === undefined || reponse === '' ? null : `${n === null ? nettoyer(reponse) : String(n).replace('.', ',')}${u}`,
      bonne: `${String(q.donnees.reponse).replace('.', ',')}${u}` };
  },
  verifier(q) {
    const r = (q.donnees || {}).reponse;
    if (r === undefined || r === null || r === '' || !Number.isFinite(Number(r))) return 'réponse numérique manquante';
    return null;
  },
};

// ---------- 4. Blocs à assembler (Blockly, module du distributeur de céréales) ----------
const TAILLE_MAX_PROGRAMME = 60000; // caractères de la sauvegarde Blockly envoyée par l'élève
function lireProgramme(reponse) {
  try {
    const texte = typeof reponse === 'string' ? reponse : JSON.stringify(reponse);
    if (!texte || texte.length > TAILLE_MAX_PROGRAMME) return null;
    return blocs.depuisBlockly(typeof reponse === 'string' ? JSON.parse(reponse) : reponse);
  } catch {
    return null;
  }
}
const blocsType = {
  preparer(q) {
    const autorises = (q.donnees.blocs || blocs.BLOCS_DISPONIBLES).filter((b) => blocs.BLOCS_DISPONIBLES.includes(b));
    return { vue: { blocs: autorises, broches: Boolean(q.donnees.broches) }, prive: {} };
  },
  valider(q, reponse) {
    const lu = lireProgramme(reponse);
    return Boolean(lu) && lu.incomplets === 0 && blocs.programmeAccepte(lu.programme, q.donnees.sequences, { broches: Boolean(q.donnees.broches) });
  },
  textes(q, reponse) {
    const lu = lireProgramme(reponse);
    return { donnee: lu ? blocs.texteProgramme(lu.programme) : null, bonne: blocs.texteProgramme(q.donnees.sequences[0]) };
  },
  verifier(q) {
    const d = q.donnees || {};
    const s = d.sequences;
    if (!Array.isArray(s) || !s.length || !s.every(Array.isArray)) return 'aucune séquence acceptée';
    if (s.some((x) => !x.length)) return 'une séquence acceptée est vide';
    if (d.broches && s.some((x) => blocs.brochesManquantes(x))) return 'broches activées : choisir la broche de chaque bloc dans les séquences acceptées';
    return null;
  },
};

// ---------- 5. Programme à compléter ----------
// Deux versions : « texte » (trous à remplir par liste déroulante ou glisser-déposer)
// et « blocs » (programme Blockly de départ avec des trous, à compléter avec d'autres blocs ou des valeurs).
const MARQUEUR = '___';
const completerTexte = {
  preparer(q, rng) {
    const d = q.donnees;
    const segments = d.texte.split(MARQUEUR);
    const mode = d.mode === 'glisser' ? 'glisser' : 'liste';
    const vue = { segments, mode };
    if (mode === 'liste') {
      vue.options = d.trous.map((t) => melanger([t.bonne, ...(t.distracteurs || [])], rng));
    } else {
      // Glisser-déposer : une seule réserve d'étiquettes pour tous les trous.
      const toutes = [];
      for (const t of d.trous) for (const x of [t.bonne, ...(t.distracteurs || [])]) if (!toutes.some((y) => pareil(x, y))) toutes.push(x);
      vue.etiquettes = melanger(toutes, rng);
    }
    return { vue, prive: {} };
  },
  valider(q, reponse) {
    const trous = q.donnees.trous;
    return Array.isArray(reponse) && reponse.length === trous.length && trous.every((t, i) => pareil(reponse[i], t.bonne));
  },
  textes(q, reponse) {
    const remplir = (valeurs) => q.donnees.texte.split(MARQUEUR)
      .map((s, i) => (i === 0 ? s : `[${valeurs[i - 1] ?? '…'}]${s}`)).join('').replace(/\s*\n\s*/g, ' · ');
    return { donnee: Array.isArray(reponse) ? remplir(reponse.map(nettoyer)) : null, bonne: remplir(q.donnees.trous.map((t) => t.bonne)) };
  },
  verifier(q) {
    const d = q.donnees || {};
    if (typeof d.texte !== 'string') return 'programme manquant';
    const n = d.texte.split(MARQUEUR).length - 1;
    if (n === 0) return `aucun trou (écrire ${MARQUEUR} à la place de chaque trou)`;
    if (!Array.isArray(d.trous) || d.trous.length !== n) return `${n} trou(s) dans le programme mais ${(d.trous || []).length} réponse(s)`;
    if (d.trous.some((t) => !nettoyer(t.bonne))) return 'bonne réponse d\'un trou manquante';
    return null;
  },
};

// Version blocs : le programme de départ (verrouillé, avec ses trous) est envoyé à l'élève ;
// la validation est celle des blocs (séquences acceptées, écritures équivalentes).
const completerBlocs = {
  preparer(q) {
    const { vue } = blocsType.preparer({ donnees: { ...q.donnees, blocs: q.donnees.blocs || [] } });
    return { vue: { ...vue, version: 'blocs', depart: blocs.versBlockly(q.donnees.depart, { verrouiller: true }) }, prive: {} };
  },
  valider: (q, reponse) => blocsType.valider(q, reponse),
  textes: (q, reponse) => blocsType.textes(q, reponse),
  verifier(q) {
    const d = q.donnees || {};
    if (!Array.isArray(d.sequences) || !d.sequences.length) return 'solution manquante : assembler le programme complet';
    const pb = blocsType.verifier(q);
    if (pb) return pb;
    if (!Array.isArray(d.depart) || !d.depart.length) return 'programme de départ manquant : préparer les trous';
    if (!blocs.compterTrous(d.depart)) return 'le programme de départ n\'a aucun trou';
    return null;
  },
};

const version = (q) => (q.donnees && q.donnees.version === 'blocs' ? completerBlocs : completerTexte);
const completer = {
  preparer: (q, rng) => version(q).preparer(q, rng),
  valider: (q, reponse, prive) => version(q).valider(q, reponse, prive),
  textes: (q, reponse, prive) => version(q).textes(q, reponse, prive),
  verifier: (q) => version(q).verifier(q),
};

// ---------- 6. Relier les paires : chaque élément de gauche avec son élément de droite ----------
// La colonne de droite est mélangée. L'élève renvoie, pour chaque élément de gauche (dans l'ordre),
// la position affichée de l'élément de droite qu'il a relié. On compare les textes : deux éléments de droite
// identiques sont donc interchangeables.
const relier = {
  preparer(q, rng) {
    const p = q.donnees.paires;
    let droite = melanger(p.map((_, i) => i), rng);
    // Jamais déjà dans le bon ordre au départ.
    for (let essai = 0; essai < 10 && droite.every((v, i) => p[v].droite === p[i].droite); essai++) droite = melanger(droite, rng);
    return { vue: { gauche: p.map((x) => x.gauche), droite: droite.map((i) => p[i].droite) }, prive: { droite } };
  },
  lire(q, reponse, prive) {
    const n = q.donnees.paires.length;
    if (!Array.isArray(reponse) || reponse.length !== n) return null;
    const vus = new Set();
    for (const r of reponse) {
      const i = Number(r);
      if (!Number.isInteger(i) || i < 0 || i >= n || vus.has(i)) return null;
      vus.add(i);
    }
    return reponse.map((r) => q.donnees.paires[prive.droite[Number(r)]].droite);
  },
  valider(q, reponse, prive) {
    const lus = relier.lire(q, reponse, prive);
    return Boolean(lus) && lus.every((t, i) => t === q.donnees.paires[i].droite);
  },
  textes(q, reponse, prive) {
    const lus = relier.lire(q, reponse, prive);
    const ecrire = (droites) => q.donnees.paires.map((p, i) => `${p.gauche} → ${droites[i]}`).join(' · ');
    return { donnee: lus ? ecrire(lus) : null, bonne: ecrire(q.donnees.paires.map((p) => p.droite)) };
  },
  verifier(q) {
    const p = (q.donnees || {}).paires;
    if (!Array.isArray(p) || p.length < 2) return 'il faut au moins 2 paires';
    if (p.some((x) => !nettoyer(x.gauche) || !nettoyer(x.droite))) return 'une paire est incomplète';
    if (new Set(p.map((x) => nettoyer(x.gauche).toLowerCase())).size !== p.length) return 'deux éléments de gauche sont identiques';
    return null;
  },
};

// ---------- 7. Vrai ou faux ----------
const vraiOuFaux = (v) => (v === true || v === 'vrai' ? true : v === false || v === 'faux' ? false : null);
const vraifaux = {
  preparer() { return { vue: {}, prive: {} }; },
  valider(q, reponse) {
    const r = vraiOuFaux(reponse);
    return r !== null && r === q.donnees.reponse;
  },
  textes(q, reponse) {
    const r = vraiOuFaux(reponse);
    return { donnee: r === null ? null : r ? 'Vrai' : 'Faux', bonne: q.donnees.reponse ? 'Vrai' : 'Faux' };
  },
  verifier(q) {
    return typeof (q.donnees || {}).reponse === 'boolean' ? null : 'choisir Vrai ou Faux';
  },
};

// ---------- 8. Réponse courte : un mot ou une expression, plusieurs écritures acceptées ----------
// Comparaison souple : sans majuscules, accents, ponctuation, traits d'union ni espaces ;
// sans articles ni déterminants (le, la, les, l', un, une, des, du, de, d', au, aux) ;
// singulier ou pluriel (s et x finals retirés, -aux lu comme -al).
const DETERMINANTS = new Set(['le', 'la', 'les', 'l', 'un', 'une', 'des', 'du', 'de', 'd', 'au', 'aux']);
function singulier(mot) {
  if (/\d/.test(mot) || mot.length < 4) return mot;
  if (mot.endsWith('aux') && !mot.endsWith('eaux')) return `${mot.slice(0, -3)}al`;
  return mot.replace(/[sx]$/, '');
}
function normaliser(t) {
  const mots = nettoyer(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .replace(/(\d)[.,](\d)/g, '$1v$2') // 1,5 = 1.5 mais pas 15
    .split(/[^a-z0-9]+/).filter(Boolean);
  const utiles = mots.filter((m) => !DETERMINANTS.has(m));
  return (utiles.length ? utiles : mots).map(singulier).join('');
}
const courte = {
  preparer() { return { vue: {}, prive: {} }; },
  valider(q, reponse) {
    const r = normaliser(reponse);
    return Boolean(r) && q.donnees.reponses.some((x) => normaliser(x) === r);
  },
  textes(q, reponse) {
    const r = nettoyer(reponse);
    return { donnee: r || null, bonne: q.donnees.reponses.filter(Boolean).slice(0, 3).join(' ou ') };
  },
  verifier(q) {
    const r = (q.donnees || {}).reponses;
    if (!Array.isArray(r) || !r.some((x) => normaliser(x))) return 'au moins une réponse acceptée';
    return null;
  },
};

// ---------- 9. Estimation : un nombre, juste à une marge près ----------
// Avec min et max, l'élève répond avec un curseur ; sinon il tape le nombre.
const nombreOuNull = (v) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const estimation = {
  preparer(q) {
    const d = q.donnees;
    const curseur = nombreOuNull(d.min) !== null && nombreOuNull(d.max) !== null;
    return { vue: { unite: d.unite || null, min: curseur ? Number(d.min) : null, max: curseur ? Number(d.max) : null,
      pas: curseur ? (nombreOuNull(d.pas) || 1) : null }, prive: {} };
  },
  valider(q, reponse) {
    const n = lireNombre(reponse);
    return n !== null && Math.abs(n - Number(q.donnees.reponse)) <= Number(q.donnees.tolerance) + 1e-9;
  },
  textes(q, reponse) {
    const u = q.donnees.unite ? ` ${q.donnees.unite}` : '';
    const ecrire = (n) => String(n).replace('.', ',');
    const n = lireNombre(reponse);
    return { donnee: n === null ? null : `${ecrire(n)}${u}`,
      bonne: `${ecrire(q.donnees.reponse)}${u}${Number(q.donnees.tolerance) ? ` (à ${ecrire(q.donnees.tolerance)} près)` : ''}` };
  },
  verifier(q) {
    const d = q.donnees || {};
    const r = nombreOuNull(d.reponse);
    if (r === null) return 'réponse numérique manquante';
    const tol = nombreOuNull(d.tolerance);
    if (tol === null || tol < 0) return 'marge acceptée manquante (0 pour une réponse exacte)';
    const min = nombreOuNull(d.min);
    const max = nombreOuNull(d.max);
    if ((min === null) !== (max === null)) return 'curseur : indiquer le minimum et le maximum, ou aucun des deux';
    if (min !== null && (min >= max || r < min || r > max)) return 'curseur : la réponse doit être entre le minimum et le maximum';
    if (min !== null && (max - min) / (nombreOuNull(d.pas) || 1) > 2000) return 'curseur : trop de positions (augmenter le pas)';
    return null;
  },
};

// ---------- 10. Tri : ranger chaque élément dans sa catégorie ----------
// L'élève renvoie, pour chaque élément affiché (ordre mélangé), l'index de la catégorie choisie.
const tri = {
  preparer(q, rng) {
    const ordreAffiche = melanger(q.donnees.elements.map((_, i) => i), rng);
    return { vue: { categories: q.donnees.categories, elements: ordreAffiche.map((i) => q.donnees.elements[i].texte) },
      prive: { ordre: ordreAffiche } };
  },
  lire(q, reponse, prive) {
    const n = q.donnees.categories.length;
    if (!Array.isArray(reponse) || reponse.length !== prive.ordre.length) return null;
    const lus = reponse.map(Number);
    return lus.every((c) => Number.isInteger(c) && c >= 0 && c < n) ? lus : null;
  },
  valider(q, reponse, prive) {
    const lus = tri.lire(q, reponse, prive);
    return Boolean(lus) && lus.every((c, i) => q.donnees.elements[prive.ordre[i]].categorie === c);
  },
  textes(q, reponse, prive) {
    const { categories, elements } = q.donnees;
    const lus = tri.lire(q, reponse, prive);
    const ecrire = (cat) => categories.map((c, k) => `${c} : ${elements.filter((_, i) => cat(i) === k).map((e) => e.texte).join(', ') || '—'}`).join(' · ');
    const choisie = (i) => (lus ? lus[prive.ordre.indexOf(i)] : -1);
    return { donnee: lus ? ecrire(choisie) : null, bonne: ecrire((i) => elements[i].categorie) };
  },
  verifier(q) {
    const d = q.donnees || {};
    const c = d.categories;
    if (!Array.isArray(c) || c.length < 2 || c.length > 4) return 'il faut 2 à 4 catégories';
    if (c.some((x) => !nettoyer(x))) return 'une catégorie est vide';
    const e = d.elements;
    if (!Array.isArray(e) || e.length < 2) return 'il faut au moins 2 éléments à trier';
    if (e.some((x) => !nettoyer(x.texte))) return 'un élément est vide';
    if (e.some((x) => !Number.isInteger(x.categorie) || x.categorie < 0 || x.categorie >= c.length)) return 'un élément n\'a pas de catégorie';
    return null;
  },
};

// ---------- 11. Image à cliquer : toucher la bonne zone de l'image ----------
// Zones en pourcentages de l'image : { x, y, l, h } (coin haut gauche, largeur, hauteur).
// L'élève renvoie { x, y } en pourcentages.
const dansZone = (p, z) => p.x >= z.x && p.x <= z.x + z.l && p.y >= z.y && p.y <= z.y + z.h;
const lirePoint = (r) => {
  const x = Number(r && r.x);
  const y = Number(r && r.y);
  return Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= 100 && y >= 0 && y <= 100 ? { x, y } : null;
};
const zone = {
  preparer() { return { vue: {}, prive: {} }; },
  valider(q, reponse) {
    const p = lirePoint(reponse);
    return Boolean(p) && q.donnees.zones.some((z) => dansZone(p, z));
  },
  textes(q, reponse) {
    return { donnee: lirePoint(reponse) ? 'à côté de la zone' : null, bonne: q.donnees.libelle || 'la zone attendue de l\'image' };
  },
  verifier(q) {
    if (!q.image) return 'ajouter l\'image sur laquelle l\'élève doit cliquer';
    const z = (q.donnees || {}).zones;
    if (!Array.isArray(z) || !z.length) return 'tracer au moins une zone sur l\'image';
    if (z.some((x) => !(x.l > 0 && x.h > 0))) return 'une zone est vide';
    return null;
  },
};

const TYPES = { qcm, ordre, calcul, blocs: blocsType, completer, relier, vraifaux, courte, estimation, tri, zone };

function typeJouable(q) {
  const t = TYPES[q.type];
  return Boolean(t) && !t.verifier(q);
}

module.exports = { TYPES, typeJouable, melanger, lireNombre, normaliser };
