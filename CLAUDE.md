# Robot Rush

> Contexte à lire si besoin (pas plus) : `../_claude/prof-techno.md`, `../_claude/regles-code.md`, `../_claude/serveur.md`, `../_claude/verification.md` (avant de finir). Le README est un long historique : n'en lire que la section utile.

Jeu de course d'équipes en direct pour la techno (5e à 3e, SEGPA) : 2 à 8 équipes répondent à des questions, avancent, prennent une solution ou attaquent. Course projetée en classe.

- Dépôt : Anlito/robot-rush (branche `main`). Serveur Node (express + socket.io), Node 20 ou plus.
- Pages : `/course` (vidéoprojecteur), `/jouer` (élèves), `/admin` (prof), `/test` (diagnostic réseau).
- Blockly vient de Labo Blocs en ligne (Internet nécessaire pour les questions de blocs) ; courses, questions et correction restent propres à Robot Rush.

## Commandes
- `npm start` : serveur (`server/index.js`) ; `npm test` : tests `node:test` (`test/`).
- `npm run test-charge`, `npm run eleves-factices` : essais à plusieurs élèves ; `npm run dossier-local` : version pour le réseau du collège.

## Où regarder
- `server/` jeu et règles ; `public/` pages ; `outils-salle/MODELE-QUESTIONS-IA.md` format des questions à faire créer par une IA.
- Déploiement : `DEPLOIEMENT.md` (Docker, fly, railway, render) ; usage sans Internet : `MODE-LOCAL.md`.
- Redémarrer un serveur déjà lancé est une opération à part : un push ne le redémarre pas.

## Destination
Serveur VPS Coolify, projet Coolify « Robot Rush » (Dockerfile) : https://robotrush.212.80.192.167.sslip.io/ Les anciennes options Railway / Render / Fly de `DEPLOIEMENT.md` sont des alternatives. Mot de passe admin uniquement en variable d'environnement.

## Usage en classe (Thomas, 10/12/2026)
- Utilisé surtout **juste avant les vacances** : une séance plus détendue mais éducative. Toujours **en ligne** (version serveur).
- Donc : fiabilité le jour J avant tout (tester l'adresse en ligne quelques jours avant chaque période de vacances), questions courtes et visuelles.
