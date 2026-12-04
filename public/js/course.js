/* Écran projecteur /course (maquettes A1 à A4) */
'use strict';

(() => {
  const { robot, pastille, carre, icone, esc, el, decompte } = RR;
  const scene = el('#scene');
  const OPACITES = [1, 1, 0.85, 0.7, 0.55, 0.4];
  let etat = null;
  let precedent = {};   // id d'équipe → { blocage, position } : sert à déclencher les animations
  let dernierFil = null;
  let gabarit = '';
  let echelle = 1;      // facteur d'agrandissement de la scène (pour placer les effets)
  const impacts = {};   // id d'équipe visée → instant où le projectile l'atteint (l'état « bloqué » s'affiche alors)
  const DUREE_VOL = 750;

  // Mise à l'échelle de la scène (1920 de large) dans la fenêtre. Écran plus haut que le 16:9
  // (projecteur ou écran 4:3, 5:4…) : la scène s'allonge au lieu de laisser des bandes noires.
  function ajuster() {
    const hauteur = Math.min(1600, Math.max(1080, Math.round(1920 * window.innerHeight / window.innerWidth)));
    scene.style.height = `${hauteur}px`;
    const k = Math.min(window.innerWidth / 1920, window.innerHeight / hauteur);
    echelle = k;
    scene.style.transform = `translate(${(window.innerWidth - 1920 * k) / 2}px, ${(window.innerHeight - hauteur * k) / 2}px) scale(${k})`;
  }
  window.addEventListener('resize', ajuster);
  ajuster();
  // Logo : le robot vainqueur illustré ; le dessin SVG revient si l'image manque.
  el('#logo').innerHTML = `<img class="logo-illustre" src="${RR.VISUELS}/robot-vainqueur.webp" alt="" height="64" onerror="this.parentNode.innerHTML=RR.robot({ couleur: '#E0362C', symbole: 'etoile', taille: 60, dessin: true })">`;

  // Calque des effets (projectiles, éclaboussures, confettis), au-dessus de toute la scène.
  const effets = document.createElement('div');
  effets.id = 'effets';
  scene.appendChild(effets);
  /** Centre d'un élément dans les coordonnées de la scène (1920 de large). */
  function centre(noeud) {
    const r = noeud.getBoundingClientRect();
    const s0 = scene.getBoundingClientRect();
    return { x: (r.left + r.width / 2 - s0.left) / echelle, y: (r.top + r.height / 2 - s0.top) / echelle };
  }

  // Noms d'équipe en gras dans les messages du fil.
  function texteFil(f) {
    let t = esc(f.texte);
    for (const e of etat.equipes) t = t.replace(new RegExp(`\\b${e.nom}\\b( !)?`, 'g'), (m) => `<b>${m}</b>`);
    return t;
  }
  // Cases spéciales, séries et aspiration : petits pictogrammes.
  const PICTOS = { turbo: '🚀', bouclier: '🛡️', coffre: '🎁', serie: '🔥', aspiration: '💨' };
  const picto = (cle, taille) => `<span class="picto" style="font-size:${Math.round(taille * 0.8)}px;width:${taille}px">${PICTOS[cle]}</span>`;
  function iconeFil(f, taille) {
    if (f.type === 'case' && f.case !== 'coffre') return picto(f.case, taille);
    if (f.type === 'serie' || f.type === 'aspiration') return picto(f.type, taille);
    const id = f.type === 'attaque' || f.type === 'repart' ? f.obstacle : f.solution;
    return id ? icone(id, taille) : `<span style="width:${taille}px"></span>`;
  }

  // ---------- A3 · Avant la partie ----------
  function afficherLobby() {
    const a = etat.adresse;
    el('#nb-connectes').textContent = etat.nbConnectes;
    el('#adresse-lobby').textContent = a.courte;
    el('#adresse-autres').textContent = a.sansReseau
      ? 'Aucun réseau détecté sur ce PC : branchez-le au réseau du collège.'
      : `${etat.afficherQr ? 'Ou scanne le QR code · a' : 'A'}dresse complète : ${a.complete}`;
    const n = etat.equipes.length;
    const colonnes = n <= 4 ? n : 4;
    const grille = el('#cartes-codes');
    grille.style.gridTemplateColumns = `repeat(${colonnes}, 1fr)`;
    grille.style.gridTemplateRows = `repeat(${Math.ceil(n / colonnes)}, 1fr)`;
    grille.innerHTML = etat.equipes.map((e) => `
      <div class="carte-code">
        <div class="bandeau" style="background:${e.couleur};color:${e.texte}">${robot({ couleur: e.couleur, symbole: e.symbole, taille: 64 })}<span>${esc(e.nom)}</span></div>
        <div class="corps"><div class="robot-lobby">${robot({ couleur: e.couleur, symbole: e.symbole, etat: e.nbConnectes ? 'succes' : 'normal', taille: n <= 4 ? 170 : 110 })}</div>
        <div class="code">${esc(e.code)}</div>
        <div class="eleves"><b>${e.nbConnectes} élève${e.nbConnectes > 1 ? 's' : ''}${e.eleves.length ? ' ·' : ''}</b> ${e.eleves.map(esc).join(', ')}
          ${e.partis.length ? `<span class="partis">· parti${e.partis.length > 1 ? 's' : ''} : ${e.partis.map(esc).join(', ')}</span>` : ''}</div></div>
      </div>`).join('');
  }

  // ---------- A1 / A2 · Course ----------
  function tailles() {
    const n = etat.equipes.length;
    if (n === 2) return { robot: 180, icone: 52, tuile: 92, decal: 90 };
    if (n === 3) return { robot: 120, icone: 36, tuile: 66, decal: 60 };
    if (n === 4) return { robot: 92, icone: 26, tuile: 50, decal: 50 };
    return { robot: 64, icone: 24, tuile: 42, decal: 36 };
  }

  function construireCouloirs() {
    const n = etat.equipes.length;
    const grand = n <= 3;
    const conteneur = el('#couloirs');
    conteneur.className = `couloirs ${grand ? 'grand' : ''} ${n === 3 ? 'trois' : ''}`;
    conteneur.innerHTML = etat.equipes.map((e) => `
      <div class="couloir" id="couloir-${e.id}">
        <div class="etiquette" style="background:${e.couleur};color:${e.texte}">
          ${pastille(e.symbole, grand ? 64 : 48)}
          <div class="textes"><span class="nom ${e.nom.length > 8 ? 'long' : ''}">${grand ? 'Équipe ' : ''}${esc(e.nom)}</span><span class="pos"></span></div>
        </div>
        <div class="piste"><div class="rail"><div class="depart"></div><div class="arrivee"></div><div class="cases-speciales"></div>
          <div class="coureur"><span class="vent" aria-hidden="true">💨</span><div class="col"><div class="halo"></div><div class="stock"></div></div><div class="blocage" hidden></div></div>
        </div></div>
        <div class="chantier-bas bandes" hidden></div>
      </div>`).join('');
    gabarit = `${n}`;
    precedent = {};
    clesCases = '';
  }

  // Rejoue une animation CSS puis retire la classe (pour qu'un nouvel élément ne la relance pas).
  function rejouer(noeud, classe) {
    noeud.classList.remove(classe);
    void noeud.offsetWidth;
    noeud.classList.add(classe);
    clearTimeout(noeud[`fin-${classe}`]);
    noeud[`fin-${classe}`] = setTimeout(() => noeud.classList.remove(classe), 700);
  }

  // Cases spéciales : les mêmes dans chaque couloir ; celles déjà franchies par l'équipe s'estompent.
  let clesCases = '';
  function majCasesSpeciales(t, L) {
    const cases = etat.cases || [];
    const cle = `${L}|${cases.map((c) => `${c.position}${c.type}`).join(',')}`;
    if (cle !== clesCases) {
      clesCases = cle;
      for (const e of etat.equipes) {
        el(`#couloir-${e.id} .cases-speciales`).innerHTML = cases.map((c) => `
          <div class="case-speciale case-${c.type}" data-position="${c.position}" style="left:${((c.position - 0.5) / L) * 100}%;width:${100 / L}%"
            title="${c.type}">${picto(c.type, Math.round(t.tuile * 0.8))}</div>`).join('');
      }
    }
    for (const e of etat.equipes) {
      el(`#couloir-${e.id} .cases-speciales`).querySelectorAll('.case-speciale')
        .forEach((d) => d.classList.toggle('prise', e.position >= Number(d.dataset.position)));
    }
  }

  function majCouloirs() {
    if (gabarit !== `${etat.equipes.length}` || !el('#couloir-0')) construireCouloirs();
    const t = tailles();
    const L = etat.reglages.longueur;
    majCasesSpeciales(t, L);
    const maintenant = performance.now();
    for (const e0 of etat.equipes) {
      // Projectile encore en vol : l'équipe visée ne s'affiche bloquée qu'à l'impact.
      const enVol = impacts[e0.id] > maintenant;
      const e = enVol ? { ...e0, blocage: null } : e0;
      const c = el(`#couloir-${e.id}`);
      const avant = precedent[e.id];
      c.querySelector('.rail').style.backgroundSize = `calc(100% / ${L}) 100%`;
      c.querySelector('.pos').textContent = `${e.position} / ${L}`;
      const coureur = c.querySelector('.coureur');
      coureur.style.left = `${(e.position / L) * 100}%`;
      coureur.style.transform = `translate(-${t.decal}px, -50%)`;
      coureur.classList.toggle('aspiration', Boolean(e.aspiration));

      const etatRobot = e.blocage ? 'bloque' : e.succesRestantMs > 0 ? 'succes' : 'normal';
      const cleRobot = `${etatRobot}|${e.blocage ? e.blocage.obstacle : ''}`;
      const halo = c.querySelector('.halo');
      if (halo.dataset.etat !== cleRobot) {
        halo.innerHTML = robot({ couleur: e.couleur, symbole: e.symbole, etat: etatRobot, taille: t.robot, malus: e.blocage && e.blocage.obstacle });
        halo.dataset.etat = cleRobot;
      }
      halo.classList.toggle('protege', e.protegeRestantMs > 0);
      if (e.protegeRestantMs > 0) setTimeout(() => halo.classList.remove('protege'), e.protegeRestantMs);
      if (e.succesRestantMs > 0) setTimeout(() => { if (etat && etat.etat !== 'lobby') majCouloirs(); }, e.succesRestantMs + 50);

      // Stock sous le robot : seulement les solutions présentes.
      const stock = Object.entries(e.stock).filter(([, q]) => q > 0)
        .map(([id, q]) => `<div class="puce">${icone(id, t.icone)}<span>${q}</span></div>`).join('');
      const s = c.querySelector('.stock');
      if (s.innerHTML !== stock) s.innerHTML = stock;

      // Blocage : tuile obstacle devant le robot + compte à rebours.
      const b = c.querySelector('.blocage');
      c.querySelector('.chantier-bas').hidden = !e.blocage;
      if (e.blocage) {
        b.hidden = false;
        // On ne reconstruit la tuile que si l'obstacle change (sinon l'animation de chute recommencerait).
        if (b.dataset.obstacle !== e.blocage.obstacle) {
          b.dataset.obstacle = e.blocage.obstacle;
          b.innerHTML = `<div class="tuile">${icone(e.blocage.obstacle, t.tuile)}</div>${e.blocage.restantMs === null
            ? `<span class="attend-solution" title="Bloquée jusqu'à la solution">${icone(e.blocage.solution, t.icone)}</span>`
            : decompte(e.blocage.restantMs, { suffixe: ' s', classe: 'compte' })}`;
        } else if (e.blocage.restantMs !== null) {
          b.querySelector('.compte').dataset.fin = RR.fin(e.blocage.restantMs);
        }
        if (!avant || !avant.blocage) { rejouer(coureur, 'tombe'); rejouer(coureur, 'secousse'); rejouer(c, 'tremble'); }
      } else if (!b.hidden) {
        b.hidden = true;
        b.innerHTML = '';
        delete b.dataset.obstacle;
        if (avant && avant.blocage) {
          rejouer(coureur, 'saute');
          const p = centre(c.querySelector('.halo'));
          RR.gerbe(effets, p.x, p.y, { couleurs: [e.couleur, '#FFD23F', '#FFFFFF'], nombre: 18, distance: 110 });
        }
      }
      if (avant && e.position > avant.position) {
        // Petits nuages de poussière derrière le robot qui démarre, puis rebond à l'arrivée.
        const depart = centre(c.querySelector('.halo'));
        poussiere(depart.x - t.robot * 0.35, depart.y + t.robot * 0.4, t.robot);
        setTimeout(() => rejouer(coureur, 'rebond'), 450);
      }
      if (enVol) { clearTimeout(c.attenteImpact); c.attenteImpact = setTimeout(() => { if (etat && etat.etat !== 'lobby') majCouloirs(); }, impacts[e.id] - maintenant + 10); }
      precedent[e.id] = { blocage: e.blocage, position: e.position };
    }
  }

  function poussiere(x, y, taille) {
    if (RR.mouvementReduit()) return;
    for (let i = 0; i < 4; i++) {
      const n = document.createElement('i');
      n.className = 'nuage';
      const d = taille * (0.25 + Math.random() * 0.2);
      Object.assign(n.style, { left: `${x}px`, top: `${y}px`, width: `${d}px`, height: `${d}px` });
      effets.appendChild(n);
      n.animate([
        { transform: 'translate(-50%, -50%) scale(.3)', opacity: 0.9 },
        { transform: `translate(calc(-50% - ${taille * (0.3 + i * 0.15)}px), calc(-50% - ${Math.random() * taille * 0.3}px)) scale(1.3)`, opacity: 0 },
      ], { duration: 650, delay: i * 60, easing: 'ease-out' }).onfinish = () => n.remove();
    }
  }

  /** Projectile lancé d'une équipe à l'autre : courbe, rotation, éclaboussure et cri à l'arrivée. */
  function lancer(f) {
    const source = el(`#couloir-${f.equipe} .halo`);
    const cible = el(`#couloir-${f.cible ?? f.equipe} .halo`);
    if (!source || !cible) return;
    const t = tailles();
    const a = centre(source);
    const b = centre(cible);
    const m = RR.malus(f.obstacle);
    const paree = f.type === 'parade';
    const vol = document.createElement('div');
    vol.className = 'projectile';
    vol.innerHTML = RR.icone(f.obstacle, Math.max(56, Math.round(t.tuile * 0.9)));
    Object.assign(vol.style, { left: `${a.x}px`, top: `${a.y}px` });
    effets.appendChild(vol);
    const hauteur = Math.min(260, 80 + Math.abs(b.y - a.y) * 0.5);
    const milieu = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - hauteur };
    const pas = [0, 0.25, 0.5, 0.75, 1].map((k) => {
      const x = (1 - k) ** 2 * a.x + 2 * (1 - k) * k * milieu.x + k ** 2 * b.x;
      const y = (1 - k) ** 2 * a.y + 2 * (1 - k) * k * milieu.y + k ** 2 * b.y;
      return { transform: `translate(calc(-50% + ${x - a.x}px), calc(-50% + ${y - a.y}px)) rotate(${k * 540}deg) scale(${1 + Math.sin(k * Math.PI) * 0.5})`, offset: k };
    });
    if (RR.mouvementReduit()) { vol.remove(); return; }
    vol.animate(pas, { duration: DUREE_VOL, easing: 'cubic-bezier(.35,.1,.6,1)' }).onfinish = () => {
      vol.remove();
      const g = Math.max(70, t.robot);
      if (paree) {
        // Parade : l'obstacle rebondit sur un bouclier.
        const bouclier = document.createElement('div');
        bouclier.className = 'bouclier';
        Object.assign(bouclier.style, { left: `${b.x}px`, top: `${b.y}px`, width: `${g * 1.6}px`, height: `${g * 1.6}px` });
        effets.appendChild(bouclier);
        setTimeout(() => bouclier.remove(), 800);
        RR.gerbe(effets, b.x, b.y, { couleurs: ['#16A34A', '#86EFAC', '#FFFFFF'], nombre: 16, distance: g * 1.3 });
        RR.onomatopee(effets, b.x, b.y - g * 0.7, 'PARÉ !', { taille: Math.max(44, g * 0.45), couleur: '#86EFAC' });
      } else {
        RR.gerbe(effets, b.x, b.y, { couleurs: [m.couleur, m.bord, m.couleur], nombre: 26, distance: g * 1.6, taille: Math.max(12, g / 7) });
        RR.onomatopee(effets, b.x, b.y - g * 0.7, m.cri, { taille: Math.max(48, g * 0.5), couleur: m.couleur === '#16161D' ? '#F2B705' : m.couleur });
      }
    };
  }

  // Solution qui sort du stock et se pose sur l'obstacle (parade ou déblocage).
  function animerSolutions(nouvelles) {
    const t = tailles();
    for (const f of nouvelles) {
      if (!['parade', 'debloque'].includes(f.type) || !f.solution) continue;
      const c = el(`#couloir-${f.equipe}`);
      if (!c) continue;
      const pop = document.createElement('div');
      pop.className = 'pop';
      pop.innerHTML = icone(f.solution, Math.round(t.robot * 0.6));
      c.querySelector('.col').appendChild(pop);
      setTimeout(() => pop.remove(), 600);
    }
  }

  function majClassement() {
    el('#carte-classement').hidden = etat.equipes.length <= 3;
    const tri = etat.equipes.slice().sort((a, b) => b.position - a.position);
    el('#classement').innerHTML = tri.map((e, i) => `
      <div class="ligne-classement"><span class="rang">${i + 1}</span>${carre(e, 32)}<b>${esc(e.nom)}</b><span class="pos">${e.position}</span></div>`).join('');
  }

  function majFil() {
    const grand = etat.equipes.length <= 3;
    const fil = etat.fil.filter((f) => f.type !== 'depart').slice(0, grand ? 5 : 6);
    const haut = etat.fil.length ? etat.fil[0].id : 0;
    if (haut === dernierFil && el('#fil').childElementCount) return; // rien de nouveau
    const nouvelles = dernierFil === null ? [] : fil.filter((f) => f.id > dernierFil);
    el('#fil').innerHTML = fil.map((f, i) => `<div class="ligne-fil ${f.id > (dernierFil ?? Infinity) ? 'nouveau' : ''}" style="opacity:${OPACITES[i]}">
      ${iconeFil(f, grand ? 52 : 40)}<span>${texteFil(f)}</span></div>`).join('');
    animerSolutions(nouvelles.filter((f) => f.type !== 'parade'));
    for (const f of nouvelles) {
      if (f.type === 'attaque' || f.type === 'parade') lancer(f);
      if (f.type === 'arrivee') {
        const h = el(`#couloir-${f.equipe} .halo`);
        if (h) { const p = centre(h); RR.gerbe(effets, p.x, p.y, { nombre: 40, distance: 220 }); }
      }
    }
    dernierFil = etat.fil.length ? etat.fil[0].id : 0;
  }

  // ---------- A4 · Fin ----------
  // Bouton du son (coin de l'écran) : activer ou couper la fanfare ; le clic autorise aussi le son.
  const boutonSon = el('#bouton-son');
  function majBoutonSon() {
    const actif = RR.son.actif();
    boutonSon.textContent = actif ? (RR.son.pret() ? 'Son activé' : 'Cliquer pour activer le son') : 'Son coupé';
    boutonSon.classList.toggle('coupe', !actif);
    boutonSon.classList.toggle('a-activer', actif && !RR.son.pret());
  }
  boutonSon.addEventListener('click', () => {
    // Premier clic : il active le son (le navigateur l'autorise grâce à ce clic), sans le couper aussitôt.
    if (!boutonSon.classList.contains('a-activer')) RR.son.basculer();
    setTimeout(majBoutonSon, 100);
  });
  window.addEventListener('pointerdown', () => setTimeout(majBoutonSon, 100));
  majBoutonSon();

  function afficherFin() {
    const r = etat.resultat;
    const L = etat.reglages.longueur;
    const eq = (id) => etat.equipes[id];
    const premiers = r.classement.filter((c) => c.rang === 1);
    el('#fin-sous').textContent = r.raison === 'arrivee' ? `Arrivée en ${RR.format(r.dureeMs)}` : r.raison === 'temps' ? 'Fin du temps' : `Course arrêtée après ${RR.format(r.dureeMs)}`;
    el('#fin-titre').textContent = premiers.length === 1 ? `L'équipe ${eq(premiers[0].equipe).nom} gagne !` : 'Égalité en tête !';
    const top3 = r.classement.slice(0, 3);
    const ordre = [[top3[1], 1], [top3[0], 0], [top3[2], 2]];
    const robots = [180, 140, 120];
    const hauteurs = [360, 260, 190];
    const delais = [900, 450, 0]; // les marches montent dans l'ordre 3e, 2e, 1re
    el('#podium').innerHTML = ordre.map(([c, place]) => {
      if (!c) return '<div></div>';
      const e = eq(c.equipe);
      const pos = c.position >= L ? 'arrivée' : `${c.position} / ${L}`;
      return `<div class="marche-bloc">${robot({ couleur: e.couleur, symbole: e.symbole, etat: 'succes', taille: robots[place] })}
        <span class="nom">${esc(e.nom)}</span>
        <div class="marche" style="height:${hauteurs[place]}px;background:${e.couleur};color:${e.texte};animation-delay:${delais[place]}ms">
        <span class="rang">${c.rang}</span><span class="pos">${pos}</span></div></div>`;
    }).join('');
    const suite = r.classement.slice(3);
    el('#suivants').hidden = suite.length === 0;
    el('#suivants').innerHTML = suite.map((c) => {
      const e = eq(c.equipe);
      return `<div><b>${c.rang}</b>${carre(e, 28)}<span>${esc(e.nom)} · ${c.position} / ${L}</span></div>`;
    }).join('');
    const libelles = { justes: 'Réponses justes', attaques: 'Attaques envoyées', solutions: 'Solutions fournies' };
    el('#meilleurs').innerHTML = Object.entries(libelles).map(([cle, libelle]) => {
      const m = r.meilleurs[cle];
      if (!m) {
        return `<div class="meilleur">${robot({ couleur: '#DDD6C8', symbole: 'etoile', taille: 80 })}
          <div class="infos"><span class="quoi">${libelle}</span><span class="pseudo">—</span></div><span class="score">0</span></div>`;
      }
      const e = eq(m.equipe);
      return `<div class="meilleur">${robot({ couleur: e.couleur, symbole: e.symbole, etat: 'succes', taille: 80 })}
        <div class="infos"><span class="quoi">${libelle}</span><span class="pseudo">${esc(m.pseudo)}</span><span class="equipe">équipe ${esc(e.nom)}</span></div>
        <span class="score">${m.score}</span></div>`;
    }).join('');
  }

  let derniereVue = '';
  function afficher() {
    const a = etat.adresse;
    el('#nom-parcours').textContent = etat.parcours || '';
    el('#adresse').textContent = a.complete.replace(/^https?:\/\//, '');
    const vue = etat.etat === 'lobby' ? 'lobby' : etat.etat === 'terminee' ? 'fin' : 'course';
    for (const v of ['lobby', 'course', 'fin']) el(`#vue-${v}`).hidden = v !== vue;
    el('#barre').className = `barre ${vue}`;
    RR.pause = etat.etat === 'pause';
    el('#voile-pause').hidden = etat.etat !== 'pause';
    const chrono = el('#chrono');
    chrono.classList.toggle('vide', vue !== 'course');
    if (vue === 'course') chrono.innerHTML = decompte(etat.tempsRestantMs, { format: 'mmss' });
    document.body.classList.toggle('sans-qr', !etat.afficherQr);
    // Le QR code suit l'adresse (changement de réseau) : on le recharge si elle change.
    if (afficher.adresseQr !== a.complete) {
      afficher.adresseQr = a.complete;
      for (const img of document.querySelectorAll('.qr-petit, .qr-grand')) img.src = `/qr.svg?${encodeURIComponent(a.complete)}`;
    }
    if (vue === 'lobby') afficherLobby();
    if (vue === 'course') {
      // Attaques arrivées depuis le dernier état : l'équipe visée sera bloquée à l'impact du projectile.
      if (dernierFil !== null && !RR.mouvementReduit()) {
        for (const f of etat.fil) if (f.id > dernierFil && f.type === 'attaque') impacts[f.cible] = performance.now() + DUREE_VOL;
      }
      majCouloirs(); majClassement(); majFil();
    }
    if (vue === 'fin' && derniereVue !== 'fin') {
      afficherFin();
      // Fanfare seulement si on a vu la course finir (pas en rouvrant la page sur un podium).
      if (derniereVue === 'course') RR.son.victoire();
      setTimeout(() => RR.pluieConfettis(effets, { nombre: 160, duree: 5000 }), 1200);
    }
    if (vue !== 'course') dernierFil = null;
    derniereVue = vue;
  }

  const socket = RR.connecter({ role: 'course' });
  socket.on('etat', (e) => {
    etat = e;
    RR.ambiance(e.ambiance, { parent: el('#scene') }); // particules derrière les cartes, devant le décor
    // Logo : robot vainqueur de la saison s'il a été déposé, sinon celui de base.
    const a = e.ambiance || {};
    const logo = el('#logo .logo-illustre');
    const src = (a.fichiers || []).includes('robot-vainqueur') ? `${RR.VISUELS}/${a.id}/robot-vainqueur.webp` : `${RR.VISUELS}/robot-vainqueur.webp`;
    if (logo && logo.getAttribute('src') !== src) logo.setAttribute('src', src);
    afficher();
  });
  socket.on('connect', () => { el('#hors-ligne').hidden = true; });
  socket.on('disconnect', () => { el('#hors-ligne').hidden = false; });
})();
