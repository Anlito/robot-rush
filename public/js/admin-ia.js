/* Admin · onglet « Créer avec une IA » : copier ou télécharger la consigne (outils-salle/MODELE-QUESTIONS-IA.md)
 * et le fichier exemple, copier une demande type, importer le fichier rendu par l'IA.
 */
'use strict';

(() => {
  const { el } = RR;
  let consigne = null;

  async function chargerConsigne() {
    if (consigne === null) {
      const r = await fetch('/ia/MODELE-QUESTIONS-IA.md', { cache: 'no-cache' });
      if (!r.ok) throw new Error('consigne introuvable');
      consigne = await r.text();
      el('#texte-consigne-ia').textContent = consigne;
    }
    return consigne;
  }

  async function copier(texte, quoi) {
    try {
      await navigator.clipboard.writeText(texte);
      Admin.bandeau(`${quoi} copiée : collez-la dans l'IA (Ctrl+V).`);
    } catch {
      Admin.bandeau('Copie impossible dans ce navigateur : utilisez plutôt le bouton Télécharger.', true);
    }
  }

  el('#btn-copier-consigne').addEventListener('click', async () => {
    try { await copier(await chargerConsigne(), 'Consigne'); } catch { Admin.bandeau('Consigne introuvable sur le serveur.', true); }
  });
  document.querySelectorAll('[data-copier]').forEach((b) => b.addEventListener('click', () => copier(el(b.dataset.copier).textContent, 'Demande')));
  el('#btn-importer-ia').addEventListener('click', () => el('#fichier-import').click());
  window.addEventListener('onglet', (ev) => { if (ev.detail === 'ia') chargerConsigne().catch(() => { el('#texte-consigne-ia').textContent = 'Consigne introuvable sur le serveur.'; }); });
  if (location.hash === '#ia') chargerConsigne().catch(() => {});
})();
