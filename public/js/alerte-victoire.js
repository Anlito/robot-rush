/* Écran élève : alerte « victoire proche ».
 * Quand une équipe entre dans la zone finale de la piste, tous les écrans élèves affichent une alerte
 * (gyrophares, bande de chantier, nom de l'équipe) pour relancer le suspense et pousser à l'attaquer.
 *
 * Deux niveaux, calculés à partir de l'état public de la course (aucun changement côté serveur) :
 * - 1 « zone finale » : l'équipe est à `seuil` cases ou moins de l'arrivée.
 *   seuil = un sixième de la piste, arrondi, au moins 3 cases et au moins gainAvancer + 1
 *   (piste de 30 cases par défaut : 5 cases, soit 2 à 3 bonnes réponses).
 * - 2 « balle de match » : l'équipe peut gagner avec la prochaine bonne réponse (distance <= gainAvancer).
 * L'alerte ne se déclenche qu'en montant de niveau : une équipe qui recule (pénalité, etc.) puis revient
 * redéclenche l'alerte ; rien ne s'affiche à la connexion ou au rechargement de la page.
 * Le calque est « pointer-events: none » : il ne gêne jamais la réponse en cours.
 */
'use strict';

(function () {
  /** Nombre de cases de la zone finale pour une piste donnée. */
  function seuilZoneFinale(longueur, gainAvancer = 2) {
    return Math.min(longueur - 1, Math.max(3, gainAvancer + 1, Math.round(longueur / 6)));
  }

  /** 0 : rien, 1 : zone finale, 2 : balle de match. */
  function niveau(position, longueur, gainAvancer = 2) {
    const reste = longueur - position;
    if (reste <= 0) return 0; // arrivée : c'est la fin de course qui prend le relais
    if (reste <= gainAvancer) return 2;
    if (reste <= seuilZoneFinale(longueur, gainAvancer)) return 1;
    return 0;
  }

  /**
   * Compare deux états publics et renvoie les équipes qui viennent de monter de niveau,
   * de la plus avancée à la moins avancée : [{ equipe, niveau, reste }].
   */
  function montees(avant, apres) {
    if (!avant || !apres || apres.etat !== 'en_cours') return [];
    const L = apres.reglages.longueur;
    const g = apres.reglages.gainAvancer;
    return apres.equipes
      .map((e) => {
        const prec = avant.equipes.find((x) => x.id === e.id);
        const n = niveau(e.position, L, g);
        const n0 = prec && avant.etat !== 'lobby' ? niveau(prec.position, avant.reglages.longueur, avant.reglages.gainAvancer) : 0;
        return { equipe: e, niveau: n, reste: L - e.position, monte: n > n0 };
      })
      .filter((x) => x.monte)
      .sort((a, b) => a.reste - b.reste)
      .map(({ equipe, niveau: n, reste }) => ({ equipe, niveau: n, reste }));
  }

  const api = { seuilZoneFinale, niveau, montees };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  // ---------- Navigateur ---------- (RR : constante globale définie par commun.js)
  const DUREE = 3200;
  const calque = document.createElement('div');
  calque.id = 'calque-victoire';
  calque.setAttribute('role', 'status');
  calque.setAttribute('aria-live', 'assertive');
  document.body.appendChild(calque);
  let precedent = null;
  let minuterie = null;

  const cases = (n) => `${n} case${n > 1 ? 's' : ''}`;

  function textes(m, monEquipeId) {
    const e = m.equipe;
    const nous = e.id === monEquipeId;
    if (nous && m.niveau === 2) return { titre: 'BALLE DE MATCH !', texte: 'Encore une bonne réponse et vous gagnez !', sous: 'Attention, les autres équipes vont vous attaquer…' };
    if (nous) return { titre: 'ZONE FINALE !', texte: `Plus que ${cases(m.reste)} : foncez !`, sous: 'Gardez une solution en stock pour parer les attaques.' };
    if (m.niveau === 2) return { titre: 'DERNIÈRE CHANCE !', texte: `L'équipe ${e.nom} peut gagner à la prochaine bonne réponse !`, sous: 'Bloquez-la vite avec une attaque !' };
    return { titre: 'ALERTE !', texte: `L'équipe ${e.nom} approche de l'arrivée : plus que ${cases(m.reste)} !`, sous: 'Répondez juste et attaquez-la pour la ralentir !' };
  }

  function montrer(liste, monEquipeId) {
    const m = liste.find((x) => x.equipe.id === monEquipeId) || liste[0];
    const nous = m.equipe.id === monEquipeId;
    const autres = liste.filter((x) => x !== m && x.equipe.id !== monEquipeId).map((x) => x.equipe.nom);
    const t = textes(m, monEquipeId);
    const e = m.equipe;
    clearTimeout(minuterie);
    calque.innerHTML = `<div class="alerte-victoire ${nous ? 'nous' : 'eux'} niveau-${m.niveau}" style="--c:${e.couleur};--t:${e.texte}">
      <span class="gyro gauche"></span><span class="gyro droite"></span>
      <div class="bande-chantier"></div>
      <div class="carte-victoire">
        <span class="robot-victoire">${RR.robot({ couleur: e.couleur, symbole: e.symbole, etat: nous ? 'succes' : 'normal', taille: 96 })}</span>
        <div class="textes-victoire">
          <span class="titre-victoire">${nous ? '🏁 ' : '🚨 '}${RR.esc(t.titre)}</span>
          <span class="texte-victoire">${RR.esc(t.texte)}</span>
          <span class="sous-victoire">${RR.esc(t.sous)}${autres.length ? ` · Aussi tout près : ${RR.esc(autres.join(', '))}` : ''}</span>
        </div>
        <span class="drapeau-victoire" aria-hidden="true"></span>
      </div>
      <div class="bande-chantier bas"></div>
    </div>`;
    document.body.classList.remove('alerte-choc');
    void document.body.offsetWidth;
    if (!nous) document.body.classList.add('alerte-choc');
    else if (RR.gerbe) {
      const r = calque.getBoundingClientRect();
      RR.gerbe(calque, r.width / 2, r.height / 2, { nombre: 40, distance: 320, couleurs: ['#F2B705', '#16A34A', e.couleur, '#fff'] });
    }
    minuterie = setTimeout(() => {
      const a = calque.firstElementChild;
      if (a) a.classList.add('sortie');
      minuterie = setTimeout(() => { calque.innerHTML = ''; document.body.classList.remove('alerte-choc'); }, 400);
    }, DUREE);
  }

  /** À appeler à chaque nouvel état public reçu. */
  function maj(etat, monEquipeId) {
    const liste = monEquipeId === null || monEquipeId === undefined ? [] : montees(precedent, etat);
    precedent = etat;
    if (liste.length) montrer(liste, monEquipeId);
    if (etat.etat !== 'en_cours' && etat.etat !== 'pause' && calque.firstChild) { clearTimeout(minuterie); calque.innerHTML = ''; }
  }

  RR.victoireProche = { ...api, maj };
})();
