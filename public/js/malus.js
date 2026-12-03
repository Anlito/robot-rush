/* Écran élève : effets visuels des malus reçus (tarte à la crème, slime, peau de banane, bug…).
 * - splash(alerte) : l'obstacle arrive en plein écran avec son cri (« SPLAT ! »), une seconde et demie.
 * - majBlocage(id) : tant que l'équipe est bloquée, l'écran garde des traces sur ses bords (jamais au centre :
 *   la question reste lisible et cliquable). À la fin du blocage, un coup d'essuie-glace nettoie l'écran.
 * - parade(), bravo(), rate() : bouclier, confettis de bonne réponse, secousse de mauvaise réponse.
 * Tout le calque est « pointer-events: none » : il ne gêne jamais les clics de l'élève.
 */
'use strict';

RR.ecranMalus = (() => {
  const INK = '#16161D';
  const calque = document.createElement('div');
  calque.id = 'calque-malus';
  calque.setAttribute('aria-hidden', 'true');
  document.body.appendChild(calque);
  const effets = document.createElement('div');
  effets.id = 'effets-eleve';
  document.body.appendChild(effets);

  let actuel = null; // obstacle affiché sur les bords de l'écran

  const hasard = (min, max) => min + Math.random() * (max - min);
  // Taches sur les bords de la zone de jeu (en % du calque). Le coin en bas à droite reste libre :
  // c'est souvent là que se trouve le bouton « Valider ».
  const PLACES = [[-10, -17, 220], [83, -19, 200], [-7, 38, 190], [-5, 78, 230], [30, 90, 150], [95, 34, 150]];

  /** Tache irrégulière (forme de flaque) en SVG. */
  function tache(couleur, bord, taille, { gouttes = 5, brillance = true } = {}) {
    const n = 12;
    const pts = Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const r = 40 * hasard(0.7, 1.05);
      return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r];
    });
    let d = '';
    for (let i = 0; i < n; i++) {
      const [x, y] = pts[i];
      const [x2, y2] = pts[(i + 1) % n];
      const mx = (x + x2) / 2;
      const my = (y + y2) / 2;
      d += i === 0 ? `M${mx} ${my}` : '';
      d += ` Q${x2} ${y2} ${(x2 + pts[(i + 2) % n][0]) / 2} ${(y2 + pts[(i + 2) % n][1]) / 2}`;
    }
    const petites = Array.from({ length: gouttes }, () => {
      const a = hasard(0, Math.PI * 2);
      const r = hasard(44, 56);
      return `<circle cx="${50 + Math.cos(a) * r}" cy="${50 + Math.sin(a) * r}" r="${hasard(2.5, 6)}" fill="${couleur}" stroke="${bord}" stroke-width="2"/>`;
    }).join('');
    return `<svg width="${taille}" height="${taille}" viewBox="-10 -10 120 120" style="overflow:visible">
      <path d="${d}Z" fill="${couleur}" stroke="${bord}" stroke-width="3"/>${petites}
      ${brillance ? `<ellipse cx="36" cy="34" rx="10" ry="5" fill="#fff" opacity=".55" transform="rotate(-30 36 34)"/>` : ''}</svg>`;
  }

  /** Coulures depuis le haut de l'écran (slime). */
  function coulures(couleur, bord) {
    const l = 1000;
    let d = `M0 0H${l}V40`;
    let x = l;
    while (x > 0) {
      const largeur = hasard(40, 110);
      const long = Math.random() < 0.35 ? hasard(90, 200) : hasard(30, 60);
      const x2 = Math.max(0, x - largeur);
      const milieu = (x + x2) / 2;
      d += ` Q${x - largeur * 0.15} 40 ${milieu + largeur * 0.2} ${long - 12} Q${milieu} ${long + 10} ${milieu - largeur * 0.2} ${long - 12} Q${x2 + largeur * 0.15} 40 ${x2} 40`;
      x = x2;
    }
    d += 'Z';
    return `<svg class="coulures" viewBox="0 0 ${l} 220" preserveAspectRatio="none"><path d="${d}" fill="${couleur}" stroke="${bord}" stroke-width="4" vector-effect="non-scaling-stroke"/></svg>`;
  }

  // Décor des bords de l'écran pour chaque obstacle connu ; un obstacle ajouté par le professeur a des bandes de chantier.
  const DECORS = {
    tarte() {
      const places = PLACES;
      return places.map(([x, y, t], i) => `<div class="morceau tombe-crème" style="left:${x}%;top:${y}%;animation-delay:${i * 70}ms">
        ${tache('#FFFDF5', '#E9D8B4', t)}${i % 2 ? '' : `<span class="cerise" style="left:${t * 0.45}px;top:${t * 0.35}px"></span>`}</div>`).join('');
    },
    slime() {
      return `${coulures('#5FD35F', '#2F9E44')}
        ${[[-6, 62, 240], [93, 22, 160], [30, 90, 150]].map(([x, y, t], i) => `<div class="morceau" style="left:${x}%;top:${y}%;animation-delay:${200 + i * 90}ms">${tache('#5FD35F', '#2F9E44', t)}</div>`).join('')}`;
    },
    banane() {
      return Array.from({ length: 4 }, (_, i) => `<div class="banane-glisse" style="animation-delay:${i * 1.3}s;bottom:${hasard(1, 12)}%">${RR.icone('banane', 110)}</div>`).join('')
        + [[-3, -6, 0], [90, -8, 140], [-4, 74, 200]].map(([x, y, r]) => `<div class="morceau" style="left:${x}%;top:${y}%;transform:rotate(${r}deg)">${RR.icone('banane', 150)}</div>`).join('');
    },
    bug() {
      const erreurs = ['ERREUR 404', 'SEGFAULT', 'NaN', 'undefined', '¯\\_(ツ)_/¯', 'ERR_ROBOT'];
      return `<div class="lignes-bug"></div>${erreurs.map((t, i) => `<span class="badge-bug" style="left:${[0.5, 87, 0.5, 30, 87, 58][i]}%;top:${[16, 12, 88, 95, 46, 95][i]}%;animation-delay:${i * 0.4}s">${t}</span>`).join('')}
        ${[[0, 30], [93, 20], [0, 62], [94, 62]].map(([x, y], i) => `<div class="bug-marche" style="left:${x}%;top:${y}%;animation-delay:${i * 0.5}s">${RR.icone('bug', 70)}</div>`).join('')}`;
    },
    boue() {
      const places = PLACES;
      return places.map(([x, y, t], i) => `<div class="morceau" style="left:${x}%;top:${y}%;animation-delay:${i * 70}ms">${tache('#8B5A2B', '#5C3A1A', t, { brillance: false })}</div>`).join('');
    },
    // Saisons : éclaboussures colorées pour la neige, le chocolat et la bombe à eau ; les autres obstacles se collent en icônes.
    'boule-neige'() { return taches('#FFFFFF', '#BAE6FD'); },
    chocolat() { return taches('#7C4A1E', '#4A2B10'); },
    'bombe-eau'() { return taches('#7DD3FC', '#0369A1'); },
    trou() { return '<div class="vignette-trou"></div>'; },
    mur() { return '<div class="briques haut"></div><div class="briques bas"></div>'; },
    rocher() {
      return [[-3, -6, 0], [88, -8, 90], [-4, 76, 270]].map(([x, y, r]) => `<div class="morceau" style="left:${x}%;top:${y}%;transform:rotate(${r}deg)">${RR.icone('rocher', 180)}</div>`).join('');
    },
  };
  const taches = (couleur, bord) => PLACES.map(([x, y, t], i) => `<div class="morceau" style="left:${x}%;top:${y}%;animation-delay:${i * 70}ms">${tache(couleur, bord, t)}</div>`).join('');
  // Obstacle sans décor dédié (saisons, paires du professeur) : son icône collée sur les bords de l'écran.
  const decorGenerique = (id) => (RR.iconeConnue(id)
    ? PLACES.map(([x, y, t], i) => `<div class="morceau" style="left:${x + 4}%;top:${y + (y < 0 ? 8 : 0)}%;transform:rotate(${(i % 2 ? 1 : -1) * (10 + i * 7)}deg);animation-delay:${i * 80}ms">${RR.icone(id, Math.round(t * 0.6))}</div>`).join('')
    : '<div class="ruban-chantier haut"></div><div class="ruban-chantier bas"></div>');

  /** Met à jour les traces sur les bords : id d'obstacle (équipe bloquée) ou null (libre). */
  function majBlocage(id) {
    if (id === actuel) return;
    if (actuel && !id) {
      // Fin du blocage : un coup d'essuie-glace balaie l'écran.
      const ancien = calque.firstElementChild;
      if (ancien) {
        ancien.classList.add('nettoie');
        const balai = document.createElement('div');
        balai.className = 'balai';
        calque.appendChild(balai);
        setTimeout(() => { ancien.remove(); balai.remove(); }, RR.mouvementReduit() ? 0 : 750);
        RR.gerbe(effets, window.innerWidth / 2, window.innerHeight / 2, { couleurs: ['#FFFFFF', '#BAE6FD', '#FFD23F'], nombre: 30, distance: 320, formes: ['rond'] });
      }
    } else {
      calque.innerHTML = '';
    }
    actuel = id;
    if (id) {
      // Le calque commence sous le bandeau : l'état de l'équipe (« Bloquée par… Prends… ») reste lisible.
      const bandeau = document.getElementById('bandeau');
      calque.style.top = bandeau ? `${Math.round(bandeau.getBoundingClientRect().bottom)}px` : '0';
      const d = document.createElement('div');
      d.className = `decor decor-${DECORS[id] ? id : 'generique'}`;
      d.innerHTML = DECORS[id] ? DECORS[id]() : decorGenerique(id);
      calque.appendChild(d);
    }
    document.body.classList.toggle('sous-malus', Boolean(id));
    document.body.dataset.malus = id || '';
  }

  /** Arrivée de l'obstacle en plein écran : icône géante, cri, phrase. */
  function splash({ obstacle, texte }) {
    const m = RR.malus(obstacle);
    const s = document.createElement('div');
    s.className = 'splash-malus';
    s.innerHTML = `<div class="splash-icone">${RR.icone(obstacle, 260)}</div>
      <div class="splash-cri" style="color:${m.couleur === '#16161D' ? '#F2B705' : m.couleur}">${RR.esc(m.cri)}</div>
      <div class="splash-texte">${RR.esc(texte || '')}</div>`;
    effets.appendChild(s);
    setTimeout(() => s.classList.add('sortie'), 1300);
    setTimeout(() => s.remove(), 1700);
    document.body.classList.remove('choc');
    void document.body.offsetWidth;
    document.body.classList.add('choc');
    setTimeout(() => document.body.classList.remove('choc'), 500);
    RR.gerbe(effets, window.innerWidth / 2, window.innerHeight / 2, { couleurs: [m.couleur, m.bord], nombre: 36, distance: Math.min(window.innerWidth, 900) * 0.6, taille: 22 });
  }

  /** Attaque parée par le stock de l'équipe. */
  function parade({ solution }) {
    const b = document.createElement('div');
    b.className = 'bouclier-ecran';
    b.innerHTML = `<div class="bouclier-icone">${RR.icone(solution, 180)}</div>`;
    effets.appendChild(b);
    setTimeout(() => b.remove(), 1400);
    RR.onomatopee(effets, window.innerWidth / 2, window.innerHeight * 0.3, 'PARÉ !', { taille: 110, couleur: '#86EFAC', duree: 1300 });
  }

  /** Bonne réponse : confettis depuis le robot. */
  function bravo(x = window.innerWidth / 2, y = window.innerHeight * 0.35) {
    RR.gerbe(effets, x, y, { nombre: 40, distance: 380, formes: ['rond', 'carre', 'ruban'] });
  }

  /** Mauvaise réponse : la zone tremble. */
  function rate(noeud) {
    if (!noeud || RR.mouvementReduit()) return;
    noeud.classList.remove('rate');
    void noeud.offsetWidth;
    noeud.classList.add('rate');
    setTimeout(() => noeud.classList.remove('rate'), 500);
  }

  return { majBlocage, splash, parade, bravo, rate };
})();
