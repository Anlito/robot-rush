/* Affichage des types de questions côté élève (maquettes B2 à B6).
 * Chaque type fournit : html(q), monter(conteneur), touche(ev) (raccourcis clavier), detruire().
 * La réponse part au serveur par ctx.repondre(reponse) ; ctx.message(texte) affiche un avertissement.
 */
'use strict';

RR.questions = (() => {
  const { esc, el } = RR;
  const REPONSES = [
    { fond: '#2563EB', texte: '#fff', forme: 'M0 -8L8.5 7H-8.5Z', lettre: 'A' },
    { fond: '#F97316', texte: '#16161D', forme: 'M0 -9L9 0L0 9L-9 0Z', lettre: 'B' },
    { fond: '#7C3AED', texte: '#fff', forme: 'M0 -8A8 8 0 1 1 0 8A8 8 0 1 1 0 -8Z', lettre: 'C' },
    { fond: '#15803D', texte: '#fff', forme: 'M-7.5 -7.5H7.5V7.5H-7.5Z', lettre: 'D' },
  ];
  const POIGNEE = '<svg width="24" height="32" viewBox="0 0 24 32" aria-hidden="true"><path d="M7 6H9M15 6H17M7 16H9M15 16H17M7 26H9M15 26H17" stroke="#4A4A57" stroke-width="4" stroke-linecap="round"/></svg>';
  const MOTS_CLES = /\b(si|alors|sinon|répéter|fois|tant que|faire|pour|void|if|else|for|while|return|int|loop|setup)\b/g;

  /** Énoncé : `texte entre accents graves` affiché comme du code. */
  function enonce(t) {
    return esc(t).replace(/`([^`]+)`/g, '<code class="code-enonce">$1</code>');
  }

  const boutonValider = (texte = 'Valider') => `<button class="bouton-noir bouton-valider" data-valider type="button">${texte}</button>`;

  // ---------- B2 · QCM ----------
  function qcm(q, ctx) {
    let envoye = false;
    async function choisir(i, bouton) {
      if (envoye) return;
      envoye = true;
      document.querySelectorAll('.rep').forEach((b) => { b.disabled = true; });
      bouton.classList.add('choisie');
      const r = await ctx.repondre(i);
      if (!r.ok) {
        envoye = false;
        document.querySelectorAll('.rep').forEach((b) => { b.disabled = false; b.classList.remove('choisie'); });
      }
    }
    return {
      html: `<div class="grille-qcm">${q.choix.map((c, i) => {
        const r = REPONSES[i % 4];
        return `<button class="rep" data-rep="${i}" type="button" style="background:${r.fond};color:${r.texte}" aria-label="Réponse ${r.lettre} : ${esc(c)}">
          <svg width="56" height="56" viewBox="-10 -10 20 20" aria-hidden="true"><path d="${r.forme}" fill="${r.texte}"/></svg><span>${esc(c)}</span></button>`;
      }).join('')}</div>`,
      monter(z) { z.addEventListener('click', (ev) => { const b = ev.target.closest('[data-rep]'); if (b && !b.disabled) choisir(Number(b.dataset.rep), b); }); },
      touche(ev) {
        const n = Number(ev.key);
        const b = Number.isInteger(n) && document.querySelectorAll('.rep')[n - 1];
        if (b && !b.disabled) { b.click(); return true; }
        return false;
      },
    };
  }

  // ---------- B3 · Remise en ordre ----------
  function ordre(q, ctx) {
    let rang = q.elements.map((_, i) => i); // rang[k] = index affiché de l'étiquette en position k
    let glisse = null;
    let liste = null;

    function rendre(focusFleche) {
      liste.innerHTML = rang.map((i, k) => `
        <div class="etiquette-ordre ${glisse === i ? 'deplacee' : ''}" data-i="${i}">
          <span class="poignee" data-poignee="${i}" title="Glisser">${POIGNEE}</span>
          <span class="numero">${k + 1}</span>
          <span class="texte">${esc(q.elements[i])}</span>
          <span class="fleches">
            <button type="button" class="fleche" data-haut="${k}" ${k === 0 ? 'disabled' : ''} aria-label="Monter « ${esc(q.elements[i])} »">↑</button>
            <button type="button" class="fleche" data-bas="${k}" ${k === rang.length - 1 ? 'disabled' : ''} aria-label="Descendre « ${esc(q.elements[i])} »">↓</button>
          </span></div>`).join('');
      if (focusFleche) {
        const b = liste.querySelector(focusFleche);
        if (b && !b.disabled) b.focus();
      }
    }
    function deplacer(de, vers) {
      if (vers < 0 || vers >= rang.length) return;
      const [x] = rang.splice(de, 1);
      rang.splice(vers, 0, x);
    }
    return {
      html: `<div class="ordre"><div class="liste-ordre" id="liste-ordre"></div>
        <div class="cote"><p class="aide-q">Glisse les étiquettes par la poignée, ou utilise les flèches.</p>${boutonValider()}</div></div>`,
      monter(z) {
        liste = el('#liste-ordre', z);
        rendre();
        z.addEventListener('click', (ev) => {
          const h = ev.target.closest('[data-haut]');
          const b = ev.target.closest('[data-bas]');
          if (h) { const k = Number(h.dataset.haut); deplacer(k, k - 1); rendre(`[data-haut="${k - 1}"]`); }
          if (b) { const k = Number(b.dataset.bas); deplacer(k, k + 1); rendre(`[data-bas="${k + 1}"]`); }
          if (ev.target.closest('[data-valider]')) ctx.repondre(rang.slice());
        });
        // Glisser par la poignée (souris, stylet ou doigt).
        liste.addEventListener('pointerdown', (ev) => {
          const p = ev.target.closest('[data-poignee]');
          if (!p) return;
          ev.preventDefault();
          glisse = Number(p.dataset.poignee);
          rendre();
          const suivre = (e) => {
            const sous = document.elementFromPoint(e.clientX, e.clientY);
            const cible = sous && sous.closest('.etiquette-ordre');
            if (!cible) return;
            const vers = rang.indexOf(Number(cible.dataset.i));
            const de = rang.indexOf(glisse);
            if (vers !== de) { deplacer(de, vers); rendre(); }
          };
          const finir = () => {
            glisse = null;
            rendre();
            window.removeEventListener('pointermove', suivre);
            window.removeEventListener('pointerup', finir);
          };
          window.addEventListener('pointermove', suivre);
          window.addEventListener('pointerup', finir);
        });
      },
      touche(ev) {
        if (ev.key === 'Enter' && !ev.target.closest('button')) { ctx.repondre(rang.slice()); return true; }
        return false;
      },
    };
  }

  // ---------- B4 · Calcul ----------
  function calcul(q, ctx) {
    let champ = null;
    function valider() {
      const v = champ.value.trim();
      if (!v) { ctx.message('Tape un nombre avant de valider.'); champ.focus(); return; }
      ctx.repondre(v);
    }
    return {
      html: `<div class="calcul">
        <div class="calcul-ligne"><input class="champ-calcul" id="champ-calcul" inputmode="decimal" autocomplete="off" maxlength="12" aria-label="Ta réponse">
        ${q.unite ? `<span class="unite">${esc(q.unite)}</span>` : ''}
        ${boutonValider('Valider ↵')}</div>
        <p class="aide-q">Chiffres uniquement. Touche Entrée pour valider.</p></div>`,
      monter(z) {
        champ = el('#champ-calcul', z);
        champ.addEventListener('input', () => { champ.value = champ.value.replace(/[^0-9,.-]/g, ''); });
        champ.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); valider(); } });
        z.addEventListener('click', (ev) => { if (ev.target.closest('[data-valider]')) valider(); });
        setTimeout(() => champ.focus(), 0);
      },
      touche: () => false,
    };
  }

  // ---------- B5 · Blocs à assembler (Blockly), et programme de blocs à compléter ----------
  function blocs(q, ctx) {
    const aCompleter = q.version === 'blocs';
    let editeur = null;
    let detruit = false;
    let avertiHors = false;
    function valider() {
      if (!editeur) return;
      const hors = editeur.horsProgramme();
      if (hors && !avertiHors) {
        avertiHors = true;
        ctx.message(`${hors} bloc${hors > 1 ? 's ne sont' : ' n\'est'} pas accroché${hors > 1 ? 's' : ''} à « Programme » : il${hors > 1 ? 's' : ''} ne compte${hors > 1 ? 'nt' : ''} pas. Clique encore sur Valider pour confirmer.`);
        return;
      }
      ctx.repondre(editeur.sauvegarder());
    }
    return {
      html: `<div class="blocs">
        <div class="zone-blocs" id="zone-blocs"><p class="chargement-blocs">Chargement des blocs…</p></div>
        <div class="cote">${aCompleter
          ? `<p class="aide-q">Complète le programme : remplace chaque <b class="trou-aide">?</b>. Clique sur un <b>?</b> pour écrire un nombre ou choisir dans le menu.${q.blocs.length ? ' Glisse un bloc de la palette sur « ? bloc manquant » ou dans une case vide.' : ''}</p>`
          : '<p class="aide-q">Glisse les blocs de la palette sous « Programme ». Clique sur un nombre pour le modifier.</p>'}
          <button class="bouton-clair" data-effacer type="button">${aCompleter ? 'Recommencer' : 'Tout effacer'}</button>${boutonValider()}</div></div>`,
      monter(z) {
        const zone = el('#zone-blocs', z);
        RR.blocs.charger().then(() => {
          if (detruit) return;
          zone.innerHTML = '';
          editeur = RR.blocs.creer(zone, q.blocs, { broches: q.broches, trous: aCompleter, depart: aCompleter ? q.depart : null });
        }).catch(() => {
          zone.innerHTML = '<p class="chargement-blocs erreur">Les blocs n\'ont pas pu se charger. Actualise la page (F5).</p>';
        });
        z.addEventListener('click', (ev) => {
          if (ev.target.closest('[data-effacer]') && editeur) { editeur.effacer(); avertiHors = false; ctx.message(''); }
          if (ev.target.closest('[data-valider]')) valider();
        });
      },
      touche: () => false,
      detruire() { detruit = true; if (editeur) editeur.detruire(); },
    };
  }

  // ---------- B6 · Programme à compléter (version texte ; la version blocs est en B5) ----------
  function completer(q, ctx) {
    if (q.version === 'blocs') return blocs(q, ctx);
    const n = q.segments.length - 1;
    const valeurs = Array(n).fill(null);
    let trouChoisi = null;
    let z = null;

    function code() {
      const morceau = (t) => esc(t).replace(MOTS_CLES, '<span class="mot-cle">$1</span>');
      return q.segments.map((s, i) => {
        if (i === 0) return morceau(s);
        const t = i - 1;
        let trou;
        if (q.mode === 'liste') {
          trou = `<select class="trou-liste" data-liste="${t}" aria-label="Trou ${t + 1}"><option value="">choisir…</option>
            ${q.options[t].map((o) => `<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select>`;
        } else {
          trou = `<button type="button" class="trou ${valeurs[t] !== null ? 'rempli' : ''} ${trouChoisi === t ? 'choisi' : ''}" data-trou="${t}"
            aria-label="Trou ${t + 1}${valeurs[t] !== null ? ' : ' + esc(valeurs[t]) : ', vide'}">${valeurs[t] !== null ? esc(valeurs[t]) : 'dépose ici'}</button>`;
        }
        return trou + morceau(s);
      }).join('');
    }
    function etiquettes() {
      if (q.mode !== 'glisser') return '';
      return q.etiquettes.map((e, k) => {
        const utilisee = valeurs.includes(e);
        return `<button type="button" class="etiquette-trou" data-etiquette="${k}" ${utilisee ? 'disabled' : ''}>${esc(e)}</button>`;
      }).join('');
    }
    function rendre() {
      el('#code-trous', z).innerHTML = code();
      el('#etiquettes', z).innerHTML = etiquettes();
    }
    function poser(k, t) {
      const cible = t ?? (trouChoisi !== null && valeurs[trouChoisi] === null ? trouChoisi : valeurs.indexOf(null));
      if (cible < 0 || cible === null) { ctx.message('Tous les trous sont remplis : clique sur un trou pour le vider.'); return; }
      valeurs[cible] = q.etiquettes[k];
      trouChoisi = null;
      ctx.message('');
      rendre();
    }
    function valider() {
      const vides = valeurs.filter((v) => v === null || v === '').length;
      if (vides) { ctx.message(vides > 1 ? `Il reste ${vides} trous à remplir.` : 'Il reste un trou à remplir.'); return; }
      ctx.repondre(valeurs.slice());
    }
    return {
      html: `<pre class="code-trous" id="code-trous"></pre>
        <div class="ligne-etiquettes">${q.mode === 'glisser' ? '<span class="aide-q">Étiquettes :</span>' : '<span class="aide-q">Choisis la bonne valeur dans chaque liste.</span>'}
        <div class="etiquettes" id="etiquettes"></div>${boutonValider()}</div>`,
      monter(conteneur) {
        z = conteneur;
        rendre();
        z.addEventListener('click', (ev) => {
          const e = ev.target.closest('[data-etiquette]');
          const t = ev.target.closest('[data-trou]');
          if (e && !e.disabled) poser(Number(e.dataset.etiquette));
          if (t) {
            const i = Number(t.dataset.trou);
            if (valeurs[i] !== null) { valeurs[i] = null; trouChoisi = i; } else trouChoisi = trouChoisi === i ? null : i;
            rendre();
          }
          if (ev.target.closest('[data-valider]')) valider();
        });
        z.addEventListener('change', (ev) => {
          const s = ev.target.closest('[data-liste]');
          if (s) valeurs[Number(s.dataset.liste)] = s.value || null;
        });
        // Glisser-déposer au pointeur (souris, stylet ou doigt), en plus du simple clic.
        z.addEventListener('pointerdown', (ev) => {
          const e = ev.target.closest('[data-etiquette]');
          if (!e || e.disabled) return;
          const depart = { x: ev.clientX, y: ev.clientY };
          let fantome = null;
          let survol = null;
          const trouSous = (x, y) => {
            if (fantome) fantome.style.visibility = 'hidden';
            const sous = document.elementFromPoint(x, y);
            if (fantome) fantome.style.visibility = '';
            return sous && sous.closest('[data-trou]');
          };
          const suivre = (m) => {
            if (!fantome && Math.hypot(m.clientX - depart.x, m.clientY - depart.y) < 6) return;
            if (!fantome) {
              fantome = e.cloneNode(true);
              fantome.classList.add('fantome');
              document.body.appendChild(fantome);
            }
            fantome.style.left = `${m.clientX}px`;
            fantome.style.top = `${m.clientY}px`;
            const t = trouSous(m.clientX, m.clientY);
            if (survol && survol !== t) survol.classList.remove('survol');
            if (t) t.classList.add('survol');
            survol = t;
          };
          const finir = (f) => {
            window.removeEventListener('pointermove', suivre);
            window.removeEventListener('pointerup', finir);
            if (!fantome) return; // simple clic : géré par l'écouteur « click »
            const t = trouSous(f.clientX, f.clientY);
            fantome.remove();
            // Le « click » éventuel qui suit immédiatement un glisser ne doit pas reposer l'étiquette ailleurs.
            // Pas de minuteur ici : le navigateur les ralentit quand la fenêtre n'est pas au premier plan.
            const finGlisser = f.timeStamp;
            const ignorer = (c) => {
              z.removeEventListener('click', ignorer, true);
              if (c.timeStamp - finGlisser < 50 && c.target.closest('[data-etiquette], [data-trou]')) c.stopPropagation();
            };
            z.addEventListener('click', ignorer, true);
            if (t) poser(Number(e.dataset.etiquette), Number(t.dataset.trou));
            else rendre();
          };
          window.addEventListener('pointermove', suivre);
          window.addEventListener('pointerup', finir);
        });
      },
      touche(ev) {
        if (ev.key === 'Enter' && !ev.target.closest('button, select')) { valider(); return true; }
        return false;
      },
    };
  }

  // ---------- B7 · Relier les paires ----------
  // Clic sur un élément de gauche, puis sur son élément de droite : un trait et un numéro de couleur les relient.
  // Recliquer sur un élément relié le détache. Avec le clavier : chiffres pour la gauche, lettres pour la droite.
  const COULEURS_PAIRES = ['#2563EB', '#F97316', '#7C3AED', '#15803D', '#DB2777', '#0891B2'];
  function relier(q, ctx) {
    const n = q.gauche.length;
    const lien = Array(n).fill(null); // lien[i] = position à droite reliée à l'élément de gauche i
    let choisi = null; // élément de gauche en attente de sa paire
    let z = null;
    let observateur = null;
    const LETTRES = 'ABCDEF';

    function rendre() {
      z.querySelectorAll('[data-gauche]').forEach((b) => {
        const i = Number(b.dataset.gauche);
        const relie = lien[i] !== null;
        b.classList.toggle('choisi', choisi === i);
        b.classList.toggle('relie', relie);
        b.style.setProperty('--couleur', relie || choisi === i ? COULEURS_PAIRES[i] : 'var(--encre)');
        b.querySelector('.marque').textContent = i + 1;
      });
      z.querySelectorAll('[data-droite]').forEach((b) => {
        const k = Number(b.dataset.droite);
        const i = lien.indexOf(k);
        b.classList.toggle('relie', i >= 0);
        b.style.setProperty('--couleur', i >= 0 ? COULEURS_PAIRES[i] : 'var(--encre)');
        b.querySelector('.marque').textContent = i >= 0 ? i + 1 : LETTRES[k];
      });
      tracer();
    }

    // Traits entre les éléments reliés (recalculés si la fenêtre change de taille).
    function tracer() {
      const svg = z.querySelector('.traits-relier');
      const boite = svg.getBoundingClientRect();
      svg.innerHTML = lien.map((k, i) => {
        if (k === null) return '';
        const a = z.querySelector(`[data-gauche="${i}"]`).getBoundingClientRect();
        const b = z.querySelector(`[data-droite="${k}"]`).getBoundingClientRect();
        const x1 = a.right - boite.left; const y1 = a.top + a.height / 2 - boite.top;
        const x2 = b.left - boite.left; const y2 = b.top + b.height / 2 - boite.top;
        return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${COULEURS_PAIRES[i]}" stroke-width="6" stroke-linecap="round"/>`;
      }).join('');
    }

    function cliquerGauche(i) {
      ctx.message('');
      // Élément relié : on le détache et il redevient l'élément choisi.
      if (lien[i] !== null) lien[i] = null;
      choisi = i;
      rendre();
    }
    function cliquerDroite(k) {
      ctx.message('');
      const deja = lien.indexOf(k);
      if (choisi === null) {
        // Clic à droite d'abord : on détache la paire existante, ou on invite à commencer à gauche.
        if (deja >= 0) { lien[deja] = null; choisi = deja; rendre(); } else ctx.message('Clique d\'abord sur un élément de gauche.');
        return;
      }
      if (deja >= 0) lien[deja] = null;
      lien[choisi] = k;
      // Élément suivant à relier, pour enchaîner sans détour.
      const suivant = lien.findIndex((x, i) => x === null && i !== choisi);
      choisi = suivant >= 0 ? suivant : null;
      rendre();
    }
    function valider() {
      if (lien.some((x) => x === null)) { ctx.message('Relie tous les éléments avant de valider.'); return; }
      ctx.repondre(lien.slice());
    }

    return {
      html: `<div class="relier">
        <div class="colonnes-relier">
          <svg class="traits-relier" aria-hidden="true"></svg>
          <div class="colonne-relier">${q.gauche.map((t, i) => `<button type="button" class="element-relier" data-gauche="${i}"><span class="marque"></span><span class="texte">${enonce(t)}</span></button>`).join('')}</div>
          <div class="colonne-relier">${q.droite.map((t, k) => `<button type="button" class="element-relier" data-droite="${k}"><span class="marque"></span><span class="texte">${enonce(t)}</span></button>`).join('')}</div>
        </div>
        <div class="cote"><p class="aide-q">Clique sur un élément à gauche, puis sur son partenaire à droite. Clique sur un élément relié pour le détacher.</p>
          <button class="bouton-clair" data-effacer type="button">Tout effacer</button>${boutonValider()}</div></div>`,
      monter(conteneur) {
        z = conteneur;
        choisi = 0;
        z.addEventListener('click', (ev) => {
          const g = ev.target.closest('[data-gauche]');
          const d = ev.target.closest('[data-droite]');
          if (g) cliquerGauche(Number(g.dataset.gauche));
          else if (d) cliquerDroite(Number(d.dataset.droite));
          else if (ev.target.closest('[data-effacer]')) { lien.fill(null); choisi = 0; ctx.message(''); rendre(); }
          else if (ev.target.closest('[data-valider]')) valider();
        });
        observateur = new ResizeObserver(() => tracer());
        observateur.observe(z.querySelector('.colonnes-relier'));
        rendre();
      },
      touche(ev) {
        const chiffre = Number(ev.key);
        if (Number.isInteger(chiffre) && chiffre >= 1 && chiffre <= n) { cliquerGauche(chiffre - 1); return true; }
        const k = LETTRES.indexOf(ev.key.toUpperCase());
        if (ev.key.length === 1 && k >= 0 && k < n) { cliquerDroite(k); return true; }
        if (ev.key === 'Enter') { valider(); return true; }
        return false;
      },
      detruire() { if (observateur) observateur.disconnect(); },
    };
  }

  // ---------- Vrai ou faux ----------
  function vraifaux(q, ctx) {
    let envoye = false;
    async function choisir(v, bouton) {
      if (envoye) return;
      envoye = true;
      document.querySelectorAll('.rep-vf').forEach((b) => { b.disabled = true; });
      bouton.classList.add('choisie');
      const r = await ctx.repondre(v);
      if (!r.ok) {
        envoye = false;
        document.querySelectorAll('.rep-vf').forEach((b) => { b.disabled = false; b.classList.remove('choisie'); });
      }
    }
    return {
      html: `<div class="grille-vf">
        <button class="rep-vf vf-vrai" type="button" data-vf="vrai"><span class="signe" aria-hidden="true">✔</span><span>Vrai</span></button>
        <button class="rep-vf vf-faux" type="button" data-vf="faux"><span class="signe" aria-hidden="true">✘</span><span>Faux</span></button></div>`,
      monter(z) { z.addEventListener('click', (ev) => { const b = ev.target.closest('[data-vf]'); if (b && !b.disabled) choisir(b.dataset.vf, b); }); },
      touche(ev) {
        const k = ev.key.toLowerCase();
        const b = document.querySelector(k === '1' || k === 'v' ? '.vf-vrai' : k === '2' || k === 'f' ? '.vf-faux' : null);
        if (b && !b.disabled) { b.click(); return true; }
        return false;
      },
    };
  }

  // ---------- Réponse courte ----------
  function courte(q, ctx) {
    let champ = null;
    function valider() {
      const v = champ.value.trim();
      if (!v) { ctx.message('Écris ta réponse avant de valider.'); champ.focus(); return; }
      ctx.repondre(v);
    }
    return {
      html: `<div class="calcul courte">
        <div class="calcul-ligne"><input class="champ-courte" id="champ-courte" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="80" aria-label="Ta réponse" placeholder="Ta réponse">
        ${boutonValider('Valider ↵')}</div>
        <p class="aide-q">Un mot ou une expression courte. Majuscules et accents ne comptent pas.</p></div>`,
      monter(z) {
        champ = el('#champ-courte', z);
        champ.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); valider(); } });
        z.addEventListener('click', (ev) => { if (ev.target.closest('[data-valider]')) valider(); });
        setTimeout(() => champ.focus(), 0);
      },
      touche: () => false,
    };
  }

  // ---------- Estimation : curseur (si min et max) ou nombre à taper ----------
  function estimation(q, ctx) {
    if (q.min === null || q.max === null) {
      const c = calcul(q, ctx);
      return { ...c, html: c.html.replace('Chiffres uniquement.', 'Une estimation suffit : une marge est acceptée.') };
    }
    let curseur = null;
    const ecrire = (v) => String(v).replace('.', ',');
    const depart = q.min + Math.round((q.max - q.min) / 2 / q.pas) * q.pas;
    return {
      html: `<div class="estimation">
        <output class="valeur-estimation" id="valeur-estimation">${ecrire(depart)}${q.unite ? ` <small>${esc(q.unite)}</small>` : ''}</output>
        <input type="range" class="curseur-estimation" id="curseur-estimation" min="${q.min}" max="${q.max}" step="${q.pas}" value="${depart}" aria-label="Ton estimation">
        <div class="bornes-estimation"><span>${ecrire(q.min)}</span><span>${ecrire(q.max)}</span></div>
        ${boutonValider('Valider')}
        <p class="aide-q">Glisse le curseur (ou flèches ← →). Une marge est acceptée.</p></div>`,
      monter(z) {
        curseur = el('#curseur-estimation', z);
        const sortie = el('#valeur-estimation', z);
        curseur.addEventListener('input', () => {
          sortie.innerHTML = `${ecrire(curseur.value)}${q.unite ? ` <small>${esc(q.unite)}</small>` : ''}`;
        });
        z.addEventListener('click', (ev) => { if (ev.target.closest('[data-valider]')) ctx.repondre(curseur.value); });
        setTimeout(() => curseur.focus(), 0);
      },
      touche(ev) {
        if (ev.key === 'Enter' && curseur) { ctx.repondre(curseur.value); return true; }
        return false;
      },
    };
  }

  // ---------- Tri : chaque élément dans sa catégorie ----------
  const COULEURS_CATEGORIES = ['#2563EB', '#F97316', '#7C3AED', '#15803D'];
  function tri(q, ctx) {
    const choix = q.elements.map(() => null);
    function valider() {
      const manque = choix.filter((c) => c === null).length;
      if (manque) { ctx.message(`Range encore ${manque} élément${manque > 1 ? 's' : ''}.`); return; }
      ctx.repondre(choix);
    }
    return {
      html: `<div class="tri">
        <div class="legende-tri">${q.categories.map((c, k) => `<span class="pastille-cat" style="--cat:${COULEURS_CATEGORIES[k]}">${enonce(c)}</span>`).join('')}</div>
        <div class="lignes-tri">${q.elements.map((e, i) => `<div class="ligne-tri" data-ligne="${i}">
          <span class="element-tri">${enonce(e)}</span>
          <div class="choix-tri" role="radiogroup" aria-label="${esc(e)}">${q.categories.map((c, k) => `<button type="button" class="bouton-cat" role="radio" aria-checked="false"
            data-element="${i}" data-cat="${k}" style="--cat:${COULEURS_CATEGORIES[k]}">${enonce(c)}</button>`).join('')}</div></div>`).join('')}</div>
        <div class="pied-tri">${boutonValider('Valider')}</div></div>`,
      monter(z) {
        z.addEventListener('click', (ev) => {
          const b = ev.target.closest('[data-cat]');
          if (b) {
            const i = Number(b.dataset.element);
            choix[i] = Number(b.dataset.cat);
            z.querySelectorAll(`[data-element="${i}"]`).forEach((x) => {
              const actif = x === b;
              x.classList.toggle('actif', actif);
              x.setAttribute('aria-checked', String(actif));
            });
            z.querySelector(`[data-ligne="${i}"]`).classList.add('rangee');
          }
          if (ev.target.closest('[data-valider]')) valider();
        });
      },
      touche: () => false,
    };
  }

  // ---------- Image à cliquer ----------
  function zone(q, ctx) {
    let point = null;
    return {
      html: `<div class="zone-clic">
        <div class="cadre-zone" id="cadre-zone"><span class="porte-image"><img src="${esc(q.image || '')}" alt="Image de la question : clique au bon endroit" draggable="false">
          <span class="repere-zone" id="repere-zone" hidden></span></span></div>
        <div class="pied-zone"><p class="aide-q">Touche l'image au bon endroit, puis valide.</p>${boutonValider('Valider')}</div></div>`,
      monter(z) {
        const cadre = el('#cadre-zone', z);
        const repere = el('#repere-zone', z);
        cadre.addEventListener('click', (ev) => {
          const r = cadre.querySelector('img').getBoundingClientRect();
          const x = ((ev.clientX - r.left) / r.width) * 100;
          const y = ((ev.clientY - r.top) / r.height) * 100;
          if (x < 0 || x > 100 || y < 0 || y > 100) return;
          point = { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
          repere.hidden = false;
          repere.style.left = `${x}%`;
          repere.style.top = `${y}%`;
        });
        z.addEventListener('click', (ev) => {
          if (!ev.target.closest('[data-valider]')) return;
          if (!point) { ctx.message('Touche d\'abord l\'image.'); return; }
          ctx.repondre(point);
        });
      },
      touche: () => false,
    };
  }

  const FABRIQUES = { qcm, ordre, calcul, blocs, completer, relier, vraifaux, courte, estimation, tri, zone };

  /** Composant d'affichage d'une question, ou null si le type est inconnu. */
  function creer(q, ctx) {
    const f = FABRIQUES[q.type];
    if (!f) return null;
    const c = f(q, ctx);
    return { detruire() {}, ...c };
  }

  return { creer, enonce };
})();
