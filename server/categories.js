'use strict';

// Catégories des questions (matières du collège, culture générale, numérique…), pour ranger la banque
// et la filtrer. Une question peut en avoir plusieurs, ou aucune (anciennes questions, anciens fichiers).
// Le professeur peut en créer d'autres : elles sont gardées dans data/categories.json.

const CATEGORIES_DEFAUT = [
  // Matières du collège
  'Français', 'Mathématiques', 'Histoire-géographie', 'EMC', 'Anglais', 'Espagnol', 'Allemand', 'Italien',
  'Latin et grec', 'SVT', 'Physique-chimie', 'Technologie', 'Éducation musicale', 'Arts plastiques', 'EPS',
  // Thèmes transversaux
  'Programmation', 'Numérique et informatique', 'Internet et réseaux', 'Réseaux sociaux et médias',
  'Culture générale', 'Développement durable', 'Santé et sécurité', 'Orientation et métiers',
];

const MAX_NOM = 40;
const MAX_PAR_QUESTION = 6;
const MAX_PERSO = 100;

// Comparaison sans majuscules, accents ni ponctuation : « mathematiques » = « Mathématiques ».
const cle = (nom) => String(nom ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');

// Écritures courantes (notamment par une IA) ramenées au nom de la liste.
const ALIAS = Object.fromEntries(Object.entries({
  maths: 'Mathématiques', math: 'Mathématiques', mathematique: 'Mathématiques',
  histoiregeo: 'Histoire-géographie', histoire: 'Histoire-géographie', geographie: 'Histoire-géographie', hg: 'Histoire-géographie',
  enseignementmoraletcivique: 'EMC', educationcivique: 'EMC',
  sciencesdelavieetdelaterre: 'SVT', physique: 'Physique-chimie', chimie: 'Physique-chimie', pc: 'Physique-chimie',
  techno: 'Technologie', musique: 'Éducation musicale', artsplastiques: 'Arts plastiques', arts: 'Arts plastiques',
  sport: 'EPS', educationphysiqueetsportive: 'EPS', latin: 'Latin et grec', grec: 'Latin et grec',
  informatique: 'Numérique et informatique', numerique: 'Numérique et informatique',
  reseaux: 'Internet et réseaux', internet: 'Internet et réseaux', reseauxsociaux: 'Réseaux sociaux et médias',
  medias: 'Réseaux sociaux et médias', emi: 'Réseaux sociaux et médias', culture: 'Culture générale',
  algorithmique: 'Programmation', code: 'Programmation',
}).map(([k, v]) => [cle(k), v]));

/** Nom propre d'une catégorie saisie (espaces superflus retirés, longueur bornée), ou '' si vide. */
const nomPropre = (v) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NOM);

/**
 * Liste de catégories lue d'une question : tableau, ou texte « A, B » (fichiers écrits à la main ou par une IA).
 * Le champ au singulier « categorie » est aussi accepté. Sans catégorie : liste vide.
 */
function lireCategories(q) {
  let brut = q.categories ?? q.categorie ?? [];
  if (typeof brut === 'string') brut = brut.split(/[,;]/);
  if (!Array.isArray(brut)) return [];
  const vus = new Set();
  const sortie = [];
  for (const v of brut) {
    const nom = nomPropre(v);
    if (!nom || vus.has(cle(nom))) continue;
    vus.add(cle(nom));
    sortie.push(nom);
    if (sortie.length >= MAX_PAR_QUESTION) break;
  }
  return sortie;
}

/** Le jeu de catégories connues : celles par défaut plus celles du professeur. */
class Categories {
  constructor({ perso = [], sauver = () => {} } = {}) {
    this.sauver = sauver;
    this.perso = [];
    for (const n of Array.isArray(perso) ? perso : []) this.ajouterSansSauver(n);
  }

  toutes() { return [...CATEGORIES_DEFAUT, ...this.perso]; }

  /** Nom officiel d'une catégorie connue (ou d'un alias), sinon null. */
  trouver(nom) {
    const k = cle(nom);
    if (!k) return null;
    return this.toutes().find((c) => cle(c) === k) || ALIAS[k] || null;
  }

  ajouterSansSauver(nom) {
    const propre = nomPropre(nom);
    if (!propre || !cle(propre)) return null;
    const existante = this.trouver(propre);
    if (existante) return { nom: existante, cree: false };
    if (this.perso.length >= MAX_PERSO) return null;
    this.perso.push(propre);
    return { nom: propre, cree: true };
  }

  /** Crée une catégorie du professeur (ou renvoie celle qui existe déjà sous un autre nom). */
  ajouter(nom) {
    const r = this.ajouterSansSauver(nom);
    if (r && r.cree) this.sauver(this.perso);
    return r;
  }

  /** Catégories d'une question ramenées aux noms connus ; les nouvelles sont créées. */
  harmoniser(liste) {
    let cree = false;
    const sortie = [];
    for (const n of liste) {
      const r = this.ajouterSansSauver(n);
      if (!r) continue;
      cree = cree || r.cree;
      if (!sortie.includes(r.nom)) sortie.push(r.nom);
    }
    if (cree) this.sauver(this.perso);
    return sortie;
  }

  estPerso(nom) { return this.perso.includes(nom); }

  supprimer(nom) {
    const i = this.perso.indexOf(nom);
    if (i < 0) return false;
    this.perso.splice(i, 1);
    this.sauver(this.perso);
    return true;
  }

  renommer(ancien, nouveau) {
    const i = this.perso.indexOf(ancien);
    const propre = nomPropre(nouveau);
    if (i < 0 || !propre || !cle(propre)) return null;
    const existante = this.trouver(propre);
    if (existante && existante !== ancien) {
      // Fusion avec une catégorie existante.
      this.perso.splice(i, 1);
      this.sauver(this.perso);
      return existante;
    }
    this.perso[i] = propre;
    this.sauver(this.perso);
    return propre;
  }
}

module.exports = { Categories, CATEGORIES_DEFAUT, lireCategories, cle, MAX_NOM, MAX_PAR_QUESTION };
