'use strict';

// Codes d'équipe : 4 caractères, sans O, 0, I ni 1.
const ALPHABET_CODES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const LONGUEUR_CODE = 4;

// Avec N équipes, on prend les N premières dans cet ordre (voir design/README.md).
const EQUIPES = [
  { nom: 'Rouge', couleur: '#E0362C', symbole: 'etoile', texte: '#FFFFFF', clair: '#FBDCD9' },
  { nom: 'Bleue', couleur: '#2563EB', symbole: 'triangle', texte: '#FFFFFF', clair: '#DCE7FD' },
  { nom: 'Verte', couleur: '#16A34A', symbole: 'cercle', texte: '#16161D', clair: '#D7F0DF' },
  { nom: 'Jaune', couleur: '#F2B705', symbole: 'carre', texte: '#16161D', clair: '#FCF0C8' },
  { nom: 'Violette', couleur: '#7C3AED', symbole: 'losange', texte: '#FFFFFF', clair: '#E8DDFC' },
  { nom: 'Orange', couleur: '#F97316', symbole: 'eclair', texte: '#16161D', clair: '#FEE3CF' },
  { nom: 'Rose', couleur: '#DB2777', symbole: 'coeur', texte: '#FFFFFF', clair: '#F9DCEA' },
  { nom: 'Turquoise', couleur: '#0891B2', symbole: 'croix', texte: '#FFFFFF', clair: '#D3EEF4' },
];

// Réglages par défaut du brief (section 3.7). Durées en secondes, sauf dureePartie en minutes.
const REGLAGES_DEFAUT = {
  longueur: 30,
  gainAvancer: 2,
  attenteErreur: 3,
  dureeBlocage: 15,
  protection: 3,
  stockMax: 3,
  dureePartie: 12,
  tempsQuestion: 30,
  tempsQuestionLong: 60,
  delaiAction: 8,
  // true : quand l'équipe est bloquée, le tirage de solutions contient toujours celle qui débloque.
  // false : hasard total (plus difficile).
  solutionGarantie: true,
  // Fin d'un blocage : 'duree' (au bout de dureeBlocage, ou plus tôt en prenant la solution)
  // ou 'solution' (seulement en prenant la solution : pas de fin automatique).
  finBlocage: 'duree',
  // Série : toutes les « serie » bonnes réponses d'affilée d'un élève, son équipe gagne 1 case tout de suite (0 = désactivé).
  serie: 3,
  // Cases spéciales sur la piste (turbo, bouclier, coffre), les mêmes pour toutes les équipes.
  casesSpeciales: true,
  // Rattrapage : une équipe loin derrière la tête gagne 1 case de plus à chaque « Avancer » (aspiration).
  rattrapage: true,
};

// Bornes des réglages numériques : [min, max].
const BORNES_REGLAGES = {
  longueur: [5, 100],
  gainAvancer: [1, 10],
  attenteErreur: [0, 30],
  dureeBlocage: [1, 120],
  protection: [0, 30],
  stockMax: [1, 9],
  dureePartie: [1, 60],
  tempsQuestion: [5, 300],
  tempsQuestionLong: [5, 300],
  delaiAction: [3, 30],
  serie: [0, 10],
};

// Paires obstacle / solution. « un », « le » et « sa » servent à écrire les messages du fil d'actions.
// Thème « farces » (par défaut) : chaque obstacle a un effet visuel sur l'écran des élèves visés.
const PAIRES_FARCES = [
  { obstacle: { id: 'tarte', nom: 'tarte à la crème', un: 'une tarte à la crème', le: 'la tarte à la crème' },
    solution: { id: 'essuie-glace', nom: 'essuie-glace', un: 'un essuie-glace', le: "l'essuie-glace", sa: 'son essuie-glace' } },
  { obstacle: { id: 'slime', nom: 'slime', un: 'du slime', le: 'le slime' },
    solution: { id: 'aspirateur', nom: 'aspirateur', un: 'un aspirateur', le: "l'aspirateur", sa: 'son aspirateur' } },
  { obstacle: { id: 'banane', nom: 'peau de banane', un: 'une peau de banane', le: 'la peau de banane' },
    solution: { id: 'ventouses', nom: 'ventouses', un: 'des ventouses', le: 'les ventouses', sa: 'ses ventouses' } },
  { obstacle: { id: 'bug', nom: 'bug', un: 'un bug', le: 'le bug' },
    solution: { id: 'antivirus', nom: 'antivirus', un: 'un antivirus', le: "l'antivirus", sa: 'son antivirus' } },
];

// Thème « chantier » (version d'origine), proposé dans l'espace professeur.
const PAIRES_CHANTIER = [
  { obstacle: { id: 'trou', nom: 'trou', un: 'un trou', le: 'le trou' },
    solution: { id: 'pont', nom: 'pont', un: 'un pont', le: 'le pont', sa: 'son pont' } },
  { obstacle: { id: 'mur', nom: 'mur', un: 'un mur', le: 'le mur' },
    solution: { id: 'echelle', nom: 'échelle', un: 'une échelle', le: "l'échelle", sa: 'son échelle' } },
  { obstacle: { id: 'rocher', nom: 'rocher', un: 'un rocher', le: 'le rocher' },
    solution: { id: 'pelleteuse', nom: 'pelleteuse', un: 'une pelleteuse', le: 'la pelleteuse', sa: 'sa pelleteuse' } },
  { obstacle: { id: 'boue', nom: 'boue', un: 'de la boue', le: 'la boue' },
    solution: { id: 'chenilles', nom: 'chenilles', un: 'des chenilles', le: 'les chenilles', sa: 'ses chenilles' } },
];

// Ambiances de saison : un décor (fond, effets) et des obstacles / solutions à thème.
// Les images viennent de ChatGPT (public/assets/visuels/<id>/) ; sans image, un émoji les remplace.
const o = (id, nom, un, le) => ({ id, nom, un, le });
const s = (id, nom, un, le, sa) => ({ id, nom, un, le, sa });
const PAIRES_NOEL = [
  { obstacle: o('boule-neige', 'boule de neige', 'une boule de neige', 'la boule de neige'), solution: s('moufles', 'moufles', 'des moufles', 'les moufles', 'ses moufles') },
  { obstacle: o('cadeau-piege', 'cadeau piégé', 'un cadeau piégé', 'le cadeau piégé'), solution: s('ciseaux', 'ciseaux', 'des ciseaux', 'les ciseaux', 'ses ciseaux') },
  { obstacle: o('lutin', 'lutin farceur', 'un lutin farceur', 'le lutin farceur'), solution: s('cookie', 'cookie', 'un cookie', 'le cookie', 'son cookie') },
  { obstacle: o('renne', 'renne têtu', 'un renne têtu', 'le renne têtu'), solution: s('carotte', 'carotte', 'une carotte', 'la carotte', 'sa carotte') },
];
const PAIRES_HALLOWEEN = [
  { obstacle: o('toile', "toile d'araignée", "une toile d'araignée", "la toile d'araignée"), solution: s('balai', 'balai de sorcière', 'un balai de sorcière', 'le balai', 'son balai') },
  { obstacle: o('fantome', 'fantôme', 'un fantôme', 'le fantôme'), solution: s('lampe', 'lampe torche', 'une lampe torche', 'la lampe torche', 'sa lampe torche') },
  { obstacle: o('chauves-souris', 'chauves-souris', 'des chauves-souris', 'les chauves-souris'), solution: s('bonbons', 'bonbons', 'des bonbons', 'les bonbons', 'ses bonbons') },
  { obstacle: o('citrouille', 'citrouille géante', 'une citrouille géante', 'la citrouille géante'), solution: s('baguette', 'baguette magique', 'une baguette magique', 'la baguette magique', 'sa baguette magique') },
];
const PAIRES_PAQUES = [
  { obstacle: o('oeuf', 'œuf cassé', 'un œuf cassé', "l'œuf cassé"), solution: s('eponge', 'éponge', 'une éponge', "l'éponge", 'son éponge') },
  { obstacle: o('lapin', 'lapin farceur', 'un lapin farceur', 'le lapin farceur'), solution: s('carotte', 'carotte', 'une carotte', 'la carotte', 'sa carotte') },
  { obstacle: o('chocolat', 'chocolat fondu', 'du chocolat fondu', 'le chocolat fondu'), solution: s('essuie-tout', 'essuie-tout', 'un essuie-tout', "l'essuie-tout", 'son essuie-tout') },
  { obstacle: o('cloche', 'cloche', 'une cloche qui sonne', 'la cloche'), solution: s('casque', 'casque anti-bruit', 'un casque anti-bruit', 'le casque anti-bruit', 'son casque anti-bruit') },
];
const PAIRES_ETE = [
  { obstacle: o('bombe-eau', 'bombe à eau', 'une bombe à eau', 'la bombe à eau'), solution: s('parapluie', 'parapluie', 'un parapluie', 'le parapluie', 'son parapluie') },
  { obstacle: o('coup-soleil', 'coup de soleil', 'un coup de soleil', 'le coup de soleil'), solution: s('creme-solaire', 'crème solaire', 'une crème solaire', 'la crème solaire', 'sa crème solaire') },
  { obstacle: o('crabe', 'crabe', 'un crabe qui pince', 'le crabe'), solution: s('seau', 'seau', 'un seau', 'le seau', 'son seau') },
  { obstacle: o('glace', 'glace qui fond', 'une glace qui fond', 'la glace'), solution: s('glacons', 'glaçons', 'des glaçons', 'les glaçons', 'ses glaçons') },
];
const AMBIANCES = {
  classique: { nom: 'Classique', paires: PAIRES_FARCES },
  noel: { nom: 'Noël', paires: PAIRES_NOEL },
  halloween: { nom: 'Halloween', paires: PAIRES_HALLOWEEN },
  paques: { nom: 'Pâques', paires: PAIRES_PAQUES },
  ete: { nom: 'Été', paires: PAIRES_ETE },
};

// Pseudos signalés automatiquement au professeur (il décide de retirer ou non).
// Comparaison sans accents, chiffres « leet » remplacés (0→o, 1→i, 3→e, 4→a, 5→s, 7→t).
const MOTS_SIGNALES = [
  'merde', 'merd', 'putain', 'pute', 'connard', 'connasse', 'conne', 'con', 'salope', 'salaud', 'encule', 'enfoire',
  'bite', 'couille', 'chier', 'nique', 'niquer', 'ntm', 'fdp', 'pd', 'tg', 'batard', 'bouffon', 'debile',
  'cul', 'prout', 'caca', 'pipi', 'zizi', 'nazi', 'hitler', 'sexe', 'porn', 'fuck', 'shit', 'bitch',
];

// Libellés pour les messages d'erreur affichés au professeur.
const LIBELLES_REGLAGES = {
  longueur: 'Longueur de la piste',
  gainAvancer: 'Gain d\'un « Avancer »',
  attenteErreur: 'Attente après erreur',
  dureeBlocage: 'Durée de blocage',
  protection: 'Protection après blocage',
  stockMax: 'Stock maximum',
  dureePartie: 'Durée de la partie',
  tempsQuestion: 'Temps par question',
  tempsQuestionLong: 'Temps blocs / à compléter',
  delaiAction: 'Délai pour choisir l\'action',
  serie: 'Série pour un boost',
};

// Cases spéciales : effet quand une équipe passe dessus.
const CASES_SPECIALES = {
  turbo: { nom: 'turbo', gain: 2 },
  bouclier: { nom: 'bouclier', duree: 10 },
  coffre: { nom: 'coffre' },
};

// Types dont la durée par défaut est « tempsQuestionLong ».
const TYPES_LONGS = ['blocs', 'completer'];

const PAIRES_DEFAUT = PAIRES_FARCES;

module.exports = {
  AMBIANCES, PAIRES_NOEL, PAIRES_HALLOWEEN, PAIRES_PAQUES, PAIRES_ETE,
  ALPHABET_CODES, LONGUEUR_CODE, EQUIPES, REGLAGES_DEFAUT, BORNES_REGLAGES, LIBELLES_REGLAGES, PAIRES_DEFAUT, PAIRES_FARCES, PAIRES_CHANTIER, TYPES_LONGS, CASES_SPECIALES, MOTS_SIGNALES,
};
