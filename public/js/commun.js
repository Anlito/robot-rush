/* Robot Rush : fonctions partagées par les trois pages. */
'use strict';

const RR = (() => {
  const SYMBOLES = {
    etoile: 'M0 -5L1.29 -1.78L4.76 -1.55L2.09 0.68L2.94 4.05L0 2.2L-2.94 4.05L-2.09 0.68L-4.76 -1.55L-1.29 -1.78Z',
    triangle: 'M0 -5L5 4.2L-5 4.2Z',
    cercle: 'M0 -4.6A4.6 4.6 0 1 1 0 4.6A4.6 4.6 0 1 1 0 -4.6Z',
    carre: 'M-4 -4H4V4H-4Z',
    losange: 'M0 -5.4L5 0L0 5.4L-5 0Z',
    eclair: 'M1.5 -5.5L-4 1H-0.5L-1.5 5.5L4 -1H0.5Z',
    coeur: 'M0 4.5C-6 0.5 -5.5 -4.5 -2.6 -4.5C-1.2 -4.5 -0.4 -3.6 0 -2.6C0.4 -3.6 1.2 -4.5 2.6 -4.5C5.5 -4.5 6 0.5 0 4.5Z',
    croix: 'M-1.6 -5H1.6V-1.6H5V1.6H1.6V5H-1.6V1.6H-5V-1.6H-1.6Z',
  };
  const ICONES = ['trou', 'mur', 'rocher', 'boue', 'pont', 'echelle', 'pelleteuse', 'chenilles',
    'tarte', 'slime', 'banane', 'bug', 'essuie-glace', 'aspirateur', 'ventouses', 'antivirus'];
  const INK = '#16161D';

  // Visuels illustrés (planche ChatGPT, public/assets/visuels/) : un robot par couleur d'équipe, en 3 états,
  // et les 8 obstacles et solutions du thème « farces ». Si une image ne se charge pas, le dessin SVG reprend la main.
  const VISUELS = '/assets/visuels';
  const ROBOTS_ILLUSTRES = {
    '#E0362C': 'rouge', '#2563EB': 'bleue', '#16A34A': 'verte', '#F2B705': 'jaune',
    '#7C3AED': 'violette', '#F97316': 'orange', '#DB2777': 'rose', '#0891B2': 'turquoise',
  };
  const ICONES_ILLUSTREES = ['tarte', 'slime', 'banane', 'bug', 'essuie-glace', 'aspirateur', 'ventouses', 'antivirus'];
  const ETATS = ['normal', 'succes', 'bloque'];

  // Ambiance de saison envoyée par le serveur : { id, nom, fichiers } (fichiers = images du thème déjà déposées).
  let ambianceCourante = { id: 'classique', fichiers: [] };
  const imageTheme = (nom) => (ambianceCourante.fichiers.includes(nom) ? `${VISUELS}/${ambianceCourante.id}/${nom}.webp` : null);
  // Émoji de secours des obstacles et solutions de saison, tant que l'image ChatGPT n'est pas déposée.
  const EMOJIS = {
    'boule-neige': '❄️', moufles: '🧤', 'cadeau-piege': '🎁', ciseaux: '✂️', lutin: '🧝', cookie: '🍪', renne: '🦌', carotte: '🥕',
    toile: '🕸️', balai: '🧹', fantome: '👻', lampe: '🔦', 'chauves-souris': '🦇', bonbons: '🍬', citrouille: '🎃', baguette: '🪄',
    oeuf: '🥚', eponge: '🧽', lapin: '🐇', chocolat: '🍫', 'essuie-tout': '🧻', cloche: '🔔', casque: '🎧',
    'bombe-eau': '💦', parapluie: '☂️', 'coup-soleil': '☀️', 'creme-solaire': '🧴', crabe: '🦀', seau: '🪣', glace: '🍦', glacons: '🧊',
  };
  // Particules du décor de chaque ambiance (projecteur et écran élève).
  const PARTICULES = {
    noel: { formes: ['flocon'], nombre: 26, sens: 'tombe' },
    halloween: { formes: ['🦇', '🎃', '👻', '🦇'], nombre: 10, sens: 'flotte' },
    paques: { formes: ['🌸', '🥚', '🐣', '🌼'], nombre: 12, sens: 'tombe' },
    ete: { formes: ['🫧', '🫧', '🐚', '⭐'], nombre: 12, sens: 'monte' },
  };

  /** Applique l'ambiance reçue du serveur : attribut sur <body> (couleurs, fond) et calque de particules. */
  function ambiance(a, { decor = true, parent = document.body } = {}) {
    if (!a || !a.id) return;
    const change = a.id !== ambianceCourante.id;
    ambianceCourante = { id: a.id, nom: a.nom, fichiers: a.fichiers || [] };
    if (!decor) return;
    document.body.dataset.ambiance = a.id;
    if (!change && document.getElementById('calque-ambiance')) return;
    let calque = document.getElementById('calque-ambiance');
    if (calque) calque.remove();
    const p = PARTICULES[a.id];
    if (!p || mouvementReduit()) return;
    calque = document.createElement('div');
    calque.id = 'calque-ambiance';
    calque.setAttribute('aria-hidden', 'true');
    calque.innerHTML = Array.from({ length: p.nombre }, (_, i) => {
      const forme = p.formes[i % p.formes.length];
      const t = forme === 'flocon' ? 6 + Math.random() * 10 : 22 + Math.random() * 22;
      const style = `left:${Math.random() * 100}%;--t:${t}px;animation-duration:${9 + Math.random() * 12}s;animation-delay:-${Math.random() * 20}s;--derive:${(Math.random() - 0.5) * 160}px`;
      return forme === 'flocon' ? `<i class="particule-amb flocon ${p.sens}" style="${style}"></i>` : `<i class="particule-amb ${p.sens}" style="${style}">${forme}</i>`;
    }).join('');
    parent.appendChild(calque);
  }

  // Accessoire propre à chaque équipe (repérée par son symbole) : chaque robot a sa personnalité.
  const ACCESSOIRES = {
    // Rouge : crête de punk
    etoile: (c) => `<path d="M20 11L22 1L27 8L32 -2L37 8L42 1L44 11Z" fill="#FFD23F" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
    // Bleue : deux antennes à ressort
    triangle: (c) => `<path d="M24 10Q20 6 23 3Q26 0 22 -3M40 10Q44 6 41 3Q38 0 42 -3" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <circle cx="22" cy="-4" r="3.2" fill="#FFD23F" stroke="${INK}" stroke-width="2"/><circle cx="42" cy="-4" r="3.2" fill="#FFD23F" stroke="${INK}" stroke-width="2"/>`,
    // Verte : casquette à hélice
    cercle: (c) => `<path d="M18 11Q18 2 32 2Q46 2 46 11Z" fill="#FFD23F" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M32 2V-2" stroke="${INK}" stroke-width="2"/><g class="r-helice"><path d="M22 -3Q32 -7 42 -3Q32 1 22 -3Z" fill="#E0362C" stroke="${INK}" stroke-width="1.8"/></g>`,
    // Jaune : casquette à l'envers
    carre: (c) => `<path d="M17 12Q17 3 32 3Q47 3 47 12Z" fill="#2563EB" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M17 11H4Q3 8 8 7.5L18 7" fill="#2563EB" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="32" cy="3" r="1.8" fill="${INK}"/>`,
    // Violette : chapeau de magicien
    losange: (c) => `<path d="M16 12L31 -14Q33 -16 34 -13L48 12Z" fill="#312E81" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M27 -1L28 1.5L30.5 1.5L28.6 3L29.3 5.5L27 4L24.7 5.5L25.4 3L23.5 1.5L26 1.5Z" fill="#FFD23F"/><circle cx="38" cy="5" r="1.4" fill="#FFD23F"/>`,
    // Orange : casque audio
    eclair: (c) => `<path d="M12 20Q12 2 32 2Q52 2 52 20" stroke="${INK}" stroke-width="3" fill="none"/>
      <rect x="8" y="15" width="8" height="13" rx="3" fill="#16161D"/><rect x="48" y="15" width="8" height="13" rx="3" fill="#16161D"/>`,
    // Rose : gros nœud
    coeur: (c) => `<path d="M32 6L22 0Q18 -1 19 4L20 10ZM32 6L42 0Q46 -1 45 4L44 10Z" fill="#FFD23F" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      <circle cx="32" cy="7" r="3.5" fill="#FFD23F" stroke="${INK}" stroke-width="2"/>`,
    // Turquoise : lunettes d'aviateur sur le front
    croix: (c) => `<path d="M14 13Q32 8 50 13" stroke="#8B5A2B" stroke-width="3" fill="none"/>
      <circle cx="25" cy="10" r="5" fill="#BAE6FD" stroke="${INK}" stroke-width="2"/><circle cx="39" cy="10" r="5" fill="#BAE6FD" stroke="${INK}" stroke-width="2"/>`,
  };

  // Trace du malus reçu, sur la tête du robot (projecteur et écran élève).
  const TACHES = {
    tarte: `<path d="M13 16Q12 9 20 9Q24 5 30 8Q36 4 42 8Q51 8 51 16Q53 22 49 22Q48 27 45 22Q41 25 39 21Q34 24 31 20Q26 25 24 20Q19 26 17 21Q12 22 13 16Z" fill="#FFFDF5" stroke="${INK}" stroke-width="1.8"/><circle cx="34" cy="7" r="3" fill="#E0362C" stroke="${INK}" stroke-width="1.5"/>`,
    slime: `<path d="M14 12Q14 8 20 9Q32 5 44 9Q50 8 50 12V17Q48 23 46 17Q44 26 41 18Q38 21 36 17Q33 27 30 18Q26 22 23 17Q20 24 18 17Q16 21 14 17Z" fill="#5FD35F" fill-opacity=".92" stroke="${INK}" stroke-width="1.8"/>`,
    banane: `<path d="M32 9L22 3Q17 2 20 8L27 11ZM32 9L42 2Q47 1 45 7L37 11Z" fill="#F7D33A" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/><path d="M32 10V3" stroke="${INK}" stroke-width="2.4"/>`,
    bug: `<rect x="14" y="13" width="36" height="3" fill="#8B5CF6" opacity=".85"/><rect x="18" y="22" width="30" height="2.5" fill="#22D3EE" opacity=".85"/><rect x="12" y="27" width="20" height="2" fill="#E0362C" opacity=".8"/>`,
    boue: `<path d="M14 14Q16 8 24 10Q30 6 36 10Q46 7 50 14Q50 19 46 18Q44 22 40 18Q34 21 30 17Q24 21 20 17Q15 19 14 14Z" fill="#8B5A2B" stroke="${INK}" stroke-width="1.8"/>`,
  };

  /**
   * Robot paramétrable (voir design/maquettes/Robot.dc.html) : etat = normal | bloque | succes.
   * malus : identifiant de l'obstacle reçu (trace sur la tête). anime : petits mouvements (respiration, clignement).
   */
  function robot(options = {}) {
    const { couleur = '#2563EB', etat = 'normal', taille = 64, malus = null, anime = true, dessin = false } = options;
    const equipe = ROBOTS_ILLUSTRES[String(couleur).toUpperCase()];
    if (equipe && !dessin) {
      const e = ETATS.includes(etat) ? etat : 'normal';
      const trace = malus ? `<span class="robot-trace">${icone(malus, Math.max(14, Math.round(taille * 0.34)))}</span>` : '';
      const opts = esc(JSON.stringify({ ...options, dessin: true }));
      return `<span class="robot robot-illustre ${anime ? 'anime' : ''} robot-${e}" style="width:${taille}px;height:${taille}px" data-secours="${opts}" aria-hidden="true">`
        + `<img src="${imageTheme(`robot-${equipe}-${e}`) || `${VISUELS}/robot-${equipe}-${e}.webp`}" alt="" width="${taille}" height="${taille}" draggable="false" onerror="RR.secoursRobot(this)">${trace}</span>`;
    }
    return robotDessin(options);
  }

  /** Image de robot introuvable : on remet le dessin SVG à la place. */
  function secoursRobot(img) {
    const boite = img.closest('.robot-illustre');
    if (!boite) return;
    try { boite.outerHTML = robotDessin(JSON.parse(boite.dataset.secours)); } catch { img.remove(); }
  }

  function robotDessin({ couleur = '#2563EB', symbole = 'triangle', etat = 'normal', taille = 64, malus = null, anime = true } = {}) {
    const c = couleur;
    let yeux;
    if (etat === 'bloque') {
      yeux = `<g class="r-yeux"><circle cx="25" cy="21" r="5.5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="39" cy="21" r="5.5" fill="#fff" stroke="${INK}" stroke-width="2"/>
        <path d="M22.5 18.5L27.5 23.5M27.5 18.5L22.5 23.5M36.5 18.5L41.5 23.5M41.5 18.5L36.5 23.5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/></g>
        <path d="M26 30Q29 27 32 30Q35 33 38 30" stroke="${INK}" stroke-width="2" stroke-linecap="round" fill="none"/>`;
    } else if (etat === 'succes') {
      yeux = `<path d="M20.5 22Q25 15 29.5 22M34.5 22Q39 15 43.5 22" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" fill="none"/>
        <path d="M25 25.5Q32 33.5 39 25.5Z" fill="#fff" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
        <ellipse cx="19" cy="26" rx="3" ry="1.8" fill="#FF7BA9" opacity=".75"/><ellipse cx="45" cy="26" rx="3" ry="1.8" fill="#FF7BA9" opacity=".75"/>`;
    } else {
      yeux = `<g class="r-yeux"><circle cx="25" cy="20" r="5.5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="39" cy="20" r="5.5" fill="#fff" stroke="${INK}" stroke-width="2"/>
        <circle cx="27" cy="20.5" r="2.6" fill="${INK}"/><circle cx="41" cy="20.5" r="2.6" fill="${INK}"/>
        <circle cx="28" cy="19.3" r=".9" fill="#fff"/><circle cx="42" cy="19.3" r=".9" fill="#fff"/></g>
        <path d="M27.5 27Q32 30.5 36.5 27" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <ellipse cx="19" cy="26" rx="2.6" ry="1.5" fill="#FF7BA9" opacity=".6"/><ellipse cx="45" cy="26" rx="2.6" ry="1.5" fill="#FF7BA9" opacity=".6"/>`;
    }
    // Bras : le long du corps, levés de joie, ou qui s'agitent quand le robot est bloqué.
    const bras = etat === 'succes'
      ? `<path d="M16 38L7 27M48 38L57 27" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="6.5" cy="26" r="3.2" fill="${c}" stroke="${INK}" stroke-width="2"/><circle cx="57.5" cy="26" r="3.2" fill="${c}" stroke="${INK}" stroke-width="2"/>`
      : etat === 'bloque'
        ? `<g class="r-bras-agite"><path d="M16 38L6 32M48 38L58 32" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="5.5" cy="31.5" r="3.2" fill="${c}" stroke="${INK}" stroke-width="2"/><circle cx="58.5" cy="31.5" r="3.2" fill="${c}" stroke="${INK}" stroke-width="2"/></g>`
        : `<path d="M16 38L9 46M48 38L55 46" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="8.5" cy="47" r="3.2" fill="${c}" stroke="${INK}" stroke-width="2"/><circle cx="55.5" cy="47" r="3.2" fill="${c}" stroke="${INK}" stroke-width="2"/>`;
    const accessoire = (ACCESSOIRES[symbole] || ACCESSOIRES.triangle)(c);
    const tache = malus ? (TACHES[malus] || `<path d="M14 14Q20 9 32 10Q44 9 50 14Q46 19 32 17Q18 19 14 14Z" fill="#9CA3AF" stroke="${INK}" stroke-width="1.8"/>`) : '';
    return `<svg class="robot ${anime ? 'anime' : ''} robot-${etat}" width="${taille}" height="${taille}" viewBox="0 0 64 64" style="overflow:visible" aria-hidden="true">
      ${etat === 'succes' ? `<path d="M-1 40H7M-4 47H5M0 54H8" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" fill="none"/>` : ''}
      <g class="r-corps">
      ${bras}
      <rect x="16" y="34" width="32" height="18" rx="5" fill="${c}" stroke="${INK}" stroke-width="2.5"/>
      <circle cx="32" cy="43" r="7" fill="#fff" stroke="${INK}" stroke-width="2"/>
      <path d="${SYMBOLES[symbole] || SYMBOLES.triangle}" fill="${INK}" transform="translate(32 43) scale(0.95)"/>
      <g class="r-tete">
      <rect x="13" y="9" width="38" height="24" rx="9" fill="${c}" stroke="${INK}" stroke-width="2.5"/>
      <path d="M18 13Q20 11 24 11" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".55" fill="none"/>
      ${yeux}
      ${accessoire}
      ${tache}
      </g></g>
      <g class="r-roues"><circle cx="22" cy="56" r="5.5" fill="${INK}"/><circle cx="42" cy="56" r="5.5" fill="${INK}"/>
      <path d="M20 56H24M22 54V58M40 56H44M42 54V58" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></g>
      ${etat === 'bloque' ? `<g class="r-etoiles"><path d="M6 6L7 9L10 9.5L7.5 11.5L8.5 14.5L6 12.8L3.5 14.5L4.5 11.5L2 9.5L5 9Z" fill="#FFD23F" stroke="${INK}" stroke-width="1.2"/>
        <path d="M58 2L59 5L62 5.5L59.5 7.5L60.5 10.5L58 8.8L55.5 10.5L56.5 7.5L54 5.5L57 5Z" fill="#FFD23F" stroke="${INK}" stroke-width="1.2"/></g>` : ''}
    </svg>`;
  }

  /** Pastille : cercle blanc + symbole encre (étiquettes d'équipe). */
  function pastille(symbole, taille = 32) {
    return `<svg class="pastille" width="${taille}" height="${taille}" viewBox="-12 -12 24 24" aria-hidden="true" style="flex:none">
      <circle r="11" fill="#fff" stroke="${INK}" stroke-width="1.5"/>
      <path d="${SYMBOLES[symbole] || ''}" fill="${INK}" transform="scale(1.25)"/></svg>`;
  }

  /** Carré couleur d'équipe + symbole (classement, podium). */
  function carre(e, taille = 32) {
    return `<svg width="${taille}" height="${taille}" viewBox="-12 -12 24 24" aria-hidden="true" style="flex:none">
      <rect x="-11" y="-11" width="22" height="22" rx="5" fill="${e.couleur}" stroke="${INK}" stroke-width="1.5"/>
      <path d="${SYMBOLES[e.symbole] || ''}" fill="${e.texte}" transform="scale(1.3)"/></svg>`;
  }

  /** Pion rond couleur d'équipe + symbole (mini-piste élève). */
  function pion(e, taille = 20, epais = false) {
    return `<svg width="${taille}" height="${taille}" viewBox="-12 -12 24 24" aria-hidden="true">
      <circle r="11" fill="${e.couleur}" stroke="${INK}" stroke-width="${epais ? 3 : 1.5}"/>
      <path d="${SYMBOLES[e.symbole] || ''}" fill="${e.texte}" transform="scale(1.2)"/></svg>`;
  }

  /** Coche verte dans un cercle. */
  function coche(taille = 30, fond = '#16A34A') {
    return `<svg width="${taille}" height="${taille}" viewBox="0 0 30 30" aria-hidden="true" style="flex:none"><circle cx="15" cy="15" r="13" fill="${fond}" stroke="${INK}" stroke-width="2"/>
      <path d="M9 15.5L13 19.5L21 11" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  const majuscule = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);

  /** Icône d'obstacle ou de solution ; icône générique pour une paire ajoutée par le professeur. */
  function icone(id, taille = 32) {
    const theme = imageTheme(id);
    if (theme) {
      return `<img class="icone icone-illustree" src="${theme}" width="${taille}" height="${taille}" alt="" draggable="false">`;
    }
    if (ICONES_ILLUSTREES.includes(id)) {
      return `<img class="icone icone-illustree" src="${VISUELS}/${id}.webp" width="${taille}" height="${taille}" alt="" draggable="false" onerror="this.onerror=null;this.classList.remove('icone-illustree');this.src='/assets/icones/${id}.svg'">`;
    }
    if (ICONES.includes(id)) return `<img class="icone" src="/assets/icones/${id}.svg" width="${taille}" height="${taille}" alt="">`;
    if (EMOJIS[id]) {
      return `<span class="icone icone-emoji" style="width:${taille}px;height:${taille}px;font-size:${Math.round(taille * 0.78)}px" aria-hidden="true">${EMOJIS[id]}</span>`;
    }
    return `<svg class="icone" width="${taille}" height="${taille}" viewBox="0 0 32 32" aria-hidden="true">
      <rect x="3" y="3" width="26" height="26" rx="6" fill="#fff" stroke="${INK}" stroke-width="2"/>
      <text x="16" y="22" text-anchor="middle" font-size="16" font-weight="700" fill="${INK}">?</text></svg>`;
  }

  const iconeConnue = (id) => Boolean(imageTheme(id) || ICONES_ILLUSTREES.includes(id) || ICONES.includes(id) || EMOJIS[id]);

  // ---------- Effets visuels (projecteur et écran élève) ----------
  // Cri et couleur de chaque obstacle connu ; une paire ajoutée par le professeur prend les valeurs par défaut.
  const MALUS = {
    tarte: { cri: 'SPLAT !', couleur: '#FFFDF5', bord: '#E9D8B4' },
    slime: { cri: 'SPLOTCH !', couleur: '#5FD35F', bord: '#2F9E44' },
    banane: { cri: 'OUPS !', couleur: '#F7D33A', bord: '#C9A100' },
    bug: { cri: 'BZZZT !', couleur: '#8B5CF6', bord: '#22D3EE' },
    boue: { cri: 'SPLASH !', couleur: '#8B5A2B', bord: '#5C3A1A' },
    trou: { cri: 'BOUM !', couleur: '#16161D', bord: '#4A4A57' },
    mur: { cri: 'BONK !', couleur: '#C2410C', bord: '#7C2D12' },
    rocher: { cri: 'BAM !', couleur: '#9CA3AF', bord: '#4A4A57' },
    // Noël
    'boule-neige': { cri: 'PAF !', couleur: '#FFFFFF', bord: '#BAE6FD' },
    'cadeau-piege': { cri: 'SURPRISE !', couleur: '#E0362C', bord: '#16A34A' },
    lutin: { cri: 'HI HI HI !', couleur: '#16A34A', bord: '#E0362C' },
    renne: { cri: 'MEUH ?!', couleur: '#A16207', bord: '#713F12' },
    // Halloween
    toile: { cri: 'SCROTCH !', couleur: '#E5E7EB', bord: '#6B7280' },
    fantome: { cri: 'BOUH !', couleur: '#F5F3FF', bord: '#7C3AED' },
    'chauves-souris': { cri: 'FLAP FLAP !', couleur: '#4C1D95', bord: '#16161D' },
    citrouille: { cri: 'BOUM !', couleur: '#F97316', bord: '#9A3412' },
    // Pâques
    oeuf: { cri: 'CRAC !', couleur: '#FEF3C7', bord: '#F59E0B' },
    lapin: { cri: 'BOING !', couleur: '#F9A8D4', bord: '#DB2777' },
    chocolat: { cri: 'SPLOUTCH !', couleur: '#7C4A1E', bord: '#4A2B10' },
    cloche: { cri: 'DING DONG !', couleur: '#FACC15', bord: '#A16207' },
    // Été
    'bombe-eau': { cri: 'SPLASH !', couleur: '#38BDF8', bord: '#0369A1' },
    'coup-soleil': { cri: 'AÏE !', couleur: '#F97316', bord: '#DC2626' },
    crabe: { cri: 'CLAC CLAC !', couleur: '#EF4444', bord: '#991B1B' },
    glace: { cri: 'FLOP !', couleur: '#F9A8D4', bord: '#FDE68A' },
  };
  const malus = (id) => MALUS[id] || { cri: 'BAM !', couleur: '#F2B705', bord: '#16161D' };
  const CONFETTIS = ['#E0362C', '#2563EB', '#16A34A', '#F2B705', '#7C3AED', '#F97316', '#DB2777', '#0891B2'];
  const mouvementReduit = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Gerbe de particules autour de (x, y) dans le conteneur (coordonnées du conteneur). */
  function gerbe(conteneur, x, y, { couleurs = CONFETTIS, nombre = 24, distance = 160, taille = 14, duree = 900, formes = ['rond', 'carre'] } = {}) {
    if (mouvementReduit()) return;
    for (let i = 0; i < nombre; i++) {
      const p = document.createElement('i');
      const forme = formes[i % formes.length];
      const t = taille * (0.6 + Math.random() * 0.8);
      p.className = 'particule';
      Object.assign(p.style, {
        left: `${x}px`, top: `${y}px`, width: `${t}px`, height: `${forme === 'ruban' ? t * 0.4 : t}px`,
        background: couleurs[i % couleurs.length], borderRadius: forme === 'rond' ? '50%' : '3px',
      });
      conteneur.appendChild(p);
      const angle = Math.random() * Math.PI * 2;
      const d = distance * (0.4 + Math.random() * 0.6);
      const dx = Math.cos(angle) * d;
      const dy = Math.sin(angle) * d;
      p.animate([
        { transform: 'translate(-50%, -50%) scale(.4) rotate(0)', opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(${Math.random() * 540}deg)`, opacity: 1, offset: 0.6 },
        { transform: `translate(calc(-50% + ${dx * 1.1}px), calc(-50% + ${dy + distance * 0.5}px)) scale(.8) rotate(${Math.random() * 720}deg)`, opacity: 0 },
      ], { duration: duree * (0.8 + Math.random() * 0.4), easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => p.remove();
    }
  }

  /** Pluie de confettis sur tout le conteneur (victoire). */
  function pluieConfettis(conteneur, { nombre = 120, duree = 4000 } = {}) {
    if (mouvementReduit()) return;
    const l = conteneur.clientWidth;
    for (let i = 0; i < nombre; i++) {
      const p = document.createElement('i');
      const t = 10 + Math.random() * 12;
      p.className = 'particule';
      Object.assign(p.style, { left: `${Math.random() * l}px`, top: '-30px', width: `${t}px`, height: `${t * 0.45}px`, background: CONFETTIS[i % CONFETTIS.length], borderRadius: '2px' });
      conteneur.appendChild(p);
      const h = conteneur.clientHeight + 60;
      const derive = (Math.random() - 0.5) * 240;
      p.animate([
        { transform: 'translateY(0) rotate(0)' },
        { transform: `translate(${derive}px, ${h}px) rotate(${720 + Math.random() * 720}deg)` },
      ], { duration: duree * (0.6 + Math.random() * 0.6), delay: Math.random() * duree * 0.5, easing: 'linear' }).onfinish = () => p.remove();
    }
  }

  /** Grand mot d'effet (« SPLAT ! ») qui surgit puis disparaît. */
  function onomatopee(conteneur, x, y, texte, { taille = 64, couleur = '#F2B705', duree = 900 } = {}) {
    const n = document.createElement('div');
    n.className = 'onomatopee';
    n.textContent = texte;
    Object.assign(n.style, { left: `${x}px`, top: `${y}px`, fontSize: `${taille}px`, color: couleur });
    conteneur.appendChild(n);
    const tourne = (Math.random() - 0.5) * 20;
    n.animate([
      { transform: `translate(-50%, -50%) scale(.2) rotate(${tourne}deg)`, opacity: 0 },
      { transform: `translate(-50%, -50%) scale(1.25) rotate(${tourne}deg)`, opacity: 1, offset: 0.25 },
      { transform: `translate(-50%, -50%) scale(1) rotate(${tourne}deg)`, opacity: 1, offset: 0.7 },
      { transform: `translate(-50%, -80%) scale(1) rotate(${tourne}deg)`, opacity: 0 },
    ], { duration: duree, easing: 'ease-out' }).onfinish = () => n.remove();
  }

  function esc(t) {
    return String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function el(selecteur, racine = document) { return racine.querySelector(selecteur); }

  // ---------- Comptes à rebours ----------
  // Le serveur envoie des durées restantes ; chaque élément [data-fin] affiche le temps restant.
  // En pause, on n'actualise plus : le chiffre reste figé.
  let enPause = false;
  function fin(restantMs) { return performance.now() + restantMs; }
  function secondes(finMs) { return Math.max(0, Math.ceil((finMs - performance.now()) / 1000)); }
  function format(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }
  function majDecomptes() {
    if (enPause) return;
    const maintenant = performance.now();
    document.querySelectorAll('[data-fin]').forEach((n) => {
      const restant = Number(n.dataset.fin) - maintenant;
      const texte = n.dataset.format === 'mmss' ? format(restant) : `${Math.max(0, Math.ceil(restant / 1000))}${n.dataset.suffixe ?? ''}`;
      if (n.textContent !== texte) n.textContent = texte;
      if (n.dataset.barre) {
        const total = Number(n.dataset.barre);
        const barre = document.getElementById(n.dataset.cible);
        if (barre) {
          barre.style.transform = `scaleX(${Math.max(0, restant / total)})`;
          barre.classList.toggle('urgent', restant < 5000);
        }
        n.classList.toggle('urgent', restant < 5000);
      }
    });
  }
  setInterval(majDecomptes, 200);

  function decompte(restantMs, { format: f, suffixe = '', classe = '' } = {}) {
    const texte = f === 'mmss' ? format(restantMs) : `${Math.ceil(restantMs / 1000)}${suffixe}`;
    return `<span class="${classe}" data-fin="${fin(restantMs)}" ${f ? `data-format="${f}"` : ''} data-suffixe="${esc(suffixe)}">${texte}</span>`;
  }

  function connecter(auth) {
    // eslint-disable-next-line no-undef
    return io({ auth, transports: ['websocket', 'polling'] });
  }

  return {
    robot, robotDessin, secoursRobot, VISUELS, ambiance, EMOJIS, iconeConnue, pastille, carre, pion, coche, majuscule, icone, esc, el, malus, gerbe, pluieConfettis, onomatopee, mouvementReduit, CONFETTIS, decompte, format, fin, secondes, connecter, majDecomptes,
    set pause(v) { enPause = v; }, get pause() { return enPause; },
  };
})();
