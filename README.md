<!-- suivi-maintenance:debut -->
## État du projet et améliorations documentées — 21 octobre 2026

- Blockly et ses médias sont chargés depuis Labo Blocs en ligne, sans copie locale. Les questions de programmation nécessitent Internet, y compris lorsque le serveur du jeu est lancé sur le réseau local.
- Les courses, questions, blocs de quiz et corrections côté serveur restent propres à Robot Rush.
- La collision des identifiants d’historiques créés au même instant a été corrigée pour éviter de confondre deux bilans lors de leur import.
- Les tests et le contrôle de sauvegarde/relecture des blocs ont été effectués lors de ces modifications.
- Le dépôt et le dossier source local sont synchronisés. Le redémarrage ou le redéploiement d’un serveur Robot Rush déjà lancé reste une opération distincte ; la synchronisation du code ne redémarre pas un service.

### Référence locale et maintenance

Dossier de travail de référence : **Documents/RobotRush**. Dépôt : [Anlito/robot-rush](https://github.com/Anlito/robot-rush). La branche principale est **main**. Les copies temporaires d’un chat ou les worktrees servent au travail intermédiaire ; elles ne remplacent pas ce dossier.

À chaque intervention :

1. Vérifier les modifications locales et la version publiée avant de commencer ; sauvegarder le travail non enregistré.
2. Décrire dans ce README les améliorations, les vérifications, les limites et les opérations restantes.
3. Publier les changements autorisés, puis synchroniser le dossier local de référence avec le même commit.
4. Contrôler le commit local, le commit distant et les fichiers restants avant d’annoncer que le projet est à jour. Signaler explicitement tout décalage ou travail conservé hors publication.

Cette règle permet de reprendre le projet dans un autre outil local sans perdre les dernières améliorations. Une publication du site ne met pas automatiquement à jour les dossiers du PC.

### Refonte visuelle « farces » — 3 décembre 2026

- **Nouveaux obstacles et solutions (thème par défaut)** : tarte à la crème → essuie-glace, slime → aspirateur, peau de banane → ventouses, bug → antivirus, avec leurs icônes. L'ancien thème (trou, mur, rocher, boue) reste disponible dans *Obstacles et solutions* (boutons « Thème »). Une installation restée sur les 4 paires d'origine passe une fois au thème farces au démarrage ; un retour au chantier est ensuite gardé.
- **Robots** : chaque équipe a son accessoire (crête, antennes, hélice, casquette, chapeau de magicien, casque audio, nœud, lunettes), des bras, des joues, un clignement d'yeux et une respiration ; bloqué, le robot a les yeux en croix, des étoiles et la trace du malus sur la tête.
- **Projecteur** : l'obstacle part en projectile de l'équipe qui attaque vers l'équipe visée, puis éclaboussure, cri (« SPLAT ! », « SPLOTCH ! », « OUPS ! », « BZZZT ! ») et secousse du couloir ; bouclier et « PARÉ ! » pour une parade ; nuages de poussière quand un robot avance ; robots dans les cartes de la salle d'attente ; pluie de confettis sur le podium.
- **Écran élève** : l'obstacle reçu arrive en plein écran avec son cri ; tant que l'équipe est bloquée, des traces restent sur les bords (crème, coulures de slime, peaux de banane qui glissent, messages d'erreur et bugs) sans cacher le bandeau ni le coin du bouton « Valider », et sans bloquer les clics ; un coup d'essuie-glace nettoie l'écran au déblocage. Confettis sur une bonne réponse, secousse sur une mauvaise.
- Les animations sont coupées si l'ordinateur demande moins d'animations (`prefers-reduced-motion`).
- Vérifications : `npm test` (91 tests), partie simulée à 4 et 8 équipes avec élèves factices, captures du projecteur et de l'écran élève.

### Déploiement sur Coolify — 3 décembre 2026

- Robot Rush reconnaît Coolify (`COOLIFY_URL` / `COOLIFY_FQDN`) : adresse publique affichée aux élèves, espace professeur fermé sans `ADMIN_PASSWORD`, bandeau si `DATA_DIR` n'est pas sur un volume.
- Contrôle de santé `/sante` ajouté au `Dockerfile`. Marche à suivre dans [DEPLOIEMENT.md](DEPLOIEMENT.md#coolify-serveur-personnel).
- Vérifications : `npm test` (93 tests), serveur lancé avec les variables de Coolify.
- En ligne : https://robotrush.212.80.192.167.sslip.io. Dans Coolify, le contrôle de santé doit viser l'hôte `127.0.0.1` (et non `localhost`, qui pointe vers IPv6 dans l'image alpine alors que le serveur écoute en IPv4).

### Visuels ChatGPT et choix des couleurs — 3 décembre 2026

- Les illustrations faites avec ChatGPT (planche de sprites et décor de salle de techno) sont découpées dans `public/assets/visuels/` (WebP) : 8 robots × 3 états (normal, succès, bloqué), les 4 obstacles et 4 solutions « farces », le robot vainqueur (logo du projecteur) et le fond de piste (accueil du projecteur, podium, connexion élève).
- `RR.robot()` affiche le robot illustré pour les 8 couleurs d'équipe ; le dessin SVG reste en secours (image absente ou couleur inconnue) via `RR.robotDessin()`. L'obstacle reçu se colle en petit sur le robot bloqué. `RR.icone()` fait de même pour les obstacles et solutions illustrés.
- Le professeur choisit les couleurs des équipes (espace professeur, « Couleurs des équipes ») : une équipe conservée garde son code et ses élèves ; les élèves d'une couleur retirée doivent rejoindre une autre équipe. Le choix est enregistré (`config.json`, champ `couleurs`).
- QR code : le grand QR de l'accueil du projecteur ne s'affichait jamais (règle CSS `display: none` jamais levée) et l'option était décochée par défaut. Il est maintenant affiché par défaut ; « Afficher le QR code » dans l'espace professeur le masque au besoin.
- Vérifications : `npm test` (95 tests), partie simulée avec élèves factices, captures du projecteur, de l'écran élève et de l'espace professeur, test du secours SVG avec les images bloquées.

### Ambiances de saison — 3 décembre 2026

- Espace professeur, « Ambiance de saison » : Classique, Noël, Halloween, Pâques, Été. Le choix applique les 4 obstacles / solutions du thème (`AMBIANCES` dans `server/constantes.js`, modifiables ensuite) et change le décor du projecteur et des écrans élèves : fond, piste des couloirs, bandeau, particules (neige, chauves-souris, fleurs, bulles), éclaboussures et icônes de malus.
- Images de saison facultatives dans `public/assets/visuels/<saison>/` : `fond.webp`, `piste.webp` (bande horizontale répétée), robots `robot-<couleur>-<état>.webp`, obstacles et solutions `<id>.webp`, `robot-vainqueur.webp`. Le serveur liste les images présentes ; ce qui manque garde le rendu par défaut (décor CSS, robots de base, émojis pour les obstacles).
- Prompts ChatGPT : dossier projet `robot-rush/prompts-saisons-chatgpt.md` ; découpe d'une planche : `robot-rush/outils/decoupe-planche.py`.
- Vérifications : `npm test` (96 tests), parties simulées dans les 4 saisons, captures projecteur et écran élève.

### Visuels des 4 saisons, cartes transparentes et nouvelle piste — 4 décembre 2026

- Les visuels ChatGPT des 4 saisons sont intégrés (`public/assets/visuels/noel|halloween|paques|ete/` : 8 robots déguisés × 3 états, 4 obstacles, 4 solutions, robot vainqueur, `fond.webp`, `piste.webp`).
- Découpe des planches : `outils-salle/decoupe-planche.py` (numpy, pillow, scipy). Chaque forme d'un seul tenant est rangée dans la case où tombe son centre, ce qui garde les roues qui débordent et écarte les morceaux des cases voisines.
- Projecteur : les cartes des équipes, du code et des meilleurs élèves sont semi-transparentes (flou léger) pour laisser voir le décor ; les particules de saison passent derrière les cartes ; voiles du fond allégés.
- Piste classique redessinée : asphalte, vibreurs rouges et blancs, ligne centrale pointillée. Les saisons gardent leur propre piste illustrée.
- Versions de cache : `commun.js?v=7`, `course.css?v=13`, `course.js?v=13`.
- Vérifications : `npm test`, parties simulées dans les 5 ambiances, captures accueil et course.

### Séries, cases spéciales et rattrapage — 4 décembre 2026

- **Série** : toutes les N bonnes réponses d'affilée d'un élève (réglage « Série pour un boost », 3 par défaut, 0 = désactivé), son équipe avance tout de suite d'une case. Une erreur remet la série à zéro ; boost perdu si l'équipe est bloquée. L'élève voit sa série (🔥) sur la question et après une bonne réponse.
- **Cases spéciales** (case à cocher, activée par défaut) : à chaque départ, jusqu'à 5 cases réparties sur la piste, les mêmes pour toutes les équipes. 🚀 turbo : +2 cases ; 🛡️ bouclier : aucune attaque pendant 10 s ; 🎁 coffre : une solution offerte dans le stock. Elles s'estompent dans le couloir d'une équipe qui les a franchies (`Partie.deplacer`, `caseSpeciale`, `CASES_SPECIALES`).
- **Rattrapage** (case à cocher, activé par défaut) : une équipe à au moins un cinquième de la piste de la tête (3 cases minimum) gagne 1 case de plus à chaque « Avancer » (aspiration, 💨 derrière son robot).
- Les anciens réglages enregistrés prennent les valeurs par défaut pour ces nouvelles options.
- Vérifications : `npm test` (102 tests, dont 6 nouveaux), parties simulées classique, Noël et Halloween.

### Nouveaux types de questions — 4 décembre 2026

- 5 types en plus : **vrai/faux** (`vraifaux`), **réponse courte** (`courte`, plusieurs écritures acceptées, sans tenir compte des majuscules, accents, ponctuation, traits d'union, articles ni du pluriel), **estimation** (`estimation`, juste à une marge près, curseur si minimum et maximum), **tri** (`tri`, ranger des éléments dans 2 à 4 catégories) et **image à cliquer** (`zone`, zones tracées à la souris sur l'image dans l'éditeur).
- Serveur : `server/types.js` (préparer, valider, textes, vérifier) et `server/banque.js` (nettoyage). Écran élève : `public/js/questions.js`, styles dans `jouer.css`. Éditeur : `public/js/admin-questions.js`.
- `outils-salle/MODELE-QUESTIONS-IA.md` décrit les 4 types qu'une IA peut créer (l'image à cliquer se fait dans l'espace professeur) ; le fichier exemple contient une question de chacun. `tools/eleves-factices.js` sait y répondre.
- Vérifications : `npm test` (108 tests), aperçu élève des 5 types, éditeur (tri, tracé de zones), partie simulée avec uniquement les nouveaux types.

### Version allégée pour le serveur Coolify — 4 décembre 2026

- Robot Rush tourne seulement sur Coolify : retrait du mode PC local (lanceurs `demarrer.*`, `Lancer Robot Rush.vbs`, `MODE-LOCAL.md`, dossier ZIP, fiche de mise en place, `config-serveur.json`, ouverture du navigateur, alerte « aucun réseau »), du Raspberry Pi (`outils-pi/`), de Railway, Render et Fly.io (fichiers de config, workflow Fly), et de la publication des questions sur GitHub (`reference.js`, boutons « Publier » / « Récupérer », `banque.json`).
- Réglages par variables d'environnement seulement (`PORT`, `ADMIN_PASSWORD`, `PUBLIC_URL`, `DATA_DIR`). Sauvegarde des questions : copies quotidiennes dans `/data/sauvegardes` et bouton Exporter JSON.
- Tout reste récupérable dans l'historique Git (commit précédant cette version).
- Vérifications : `npm test`, démarrage du serveur, espace professeur et projecteur.

### Brief pour faire créer un parcours par une IA — 4 décembre 2026

- `outils-salle/MODELE-QUESTIONS-IA.md` : ajout des règles de qualité à suivre par l'IA, d'un exemple de demande pour un parcours complet, et de l'option `ordre_aleatoire`.
- L'exemple complet du document montre maintenant tous les types que l'IA peut créer (vrai/faux, réponse courte, estimation, tri en plus) et un parcours qui les contient tous.
- Test : l'exemple complet doit couvrir tous les types (sauf l'image à cliquer) et son parcours doit s'importer.
- Vérifications : `npm test`.

### Onglet « Créer avec une IA » dans l'espace professeur — 9 décembre 2026

- Nouvel onglet qui rassemble tout pour faire créer questions et parcours par une IA : copier ou télécharger la consigne (`outils-salle/MODELE-QUESTIONS-IA.md`), télécharger le fichier exemple, deux demandes types à copier, bouton Importer JSON, consigne complète lisible sur place.
- Le serveur sert ces deux fichiers sur `/ia/MODELE-QUESTIONS-IA.md` et `/ia/exemple-questions-robot-rush.json` (aucun autre fichier du dossier `outils-salle`). Le modèle reste donc à jour à chaque mise en ligne.
- Vérifications : `npm test`, onglet testé dans le navigateur (copie, téléchargement, import, affichage téléphone).
- Correctif après la mise en ligne : le `Dockerfile` copie maintenant ces deux fichiers dans l'image (sans eux, `/ia/…` répondait 404 sur Coolify). Un test vérifie que le `Dockerfile` les contient.

### Catégories des questions — 9 décembre 2026

- Chaque question peut avoir une ou plusieurs catégories (6 au plus) : les matières du collège (Français, Mathématiques, Histoire-géographie, EMC, langues, SVT, Physique-chimie, Technologie, Éducation musicale, Arts plastiques, EPS…) et des thèmes (Programmation, Numérique et informatique, Internet et réseaux, Réseaux sociaux et médias, Culture générale, Développement durable, Santé et sécurité, Orientation et métiers). Liste de départ dans `server/categories.js`.
- Le professeur crée ses propres catégories en tapant un nouveau nom sous la question, ou dans « Gérer les catégories » (renommer, supprimer). Elles sont gardées dans `data/categories.json`. Les noms sont harmonisés (« maths » devient « Mathématiques »).
- Onglet Questions : menu « Catégorie » dans les filtres (avec « Sans catégorie »), étiquettes dans la liste, recherche qui tient compte des catégories. Onglet Parcours : même menu dans la banque, pour composer un parcours par matière.
- Compatibilité : les anciennes questions et les anciens fichiers JSON sans catégorie s'importent comme avant (« Sans catégorie »). Une catégorie inconnue venue d'un fichier est créée ; l'export emporte les catégories créées par le professeur.
- IA : `MODELE-QUESTIONS-IA.md` demande à l'IA de remplir `categories` avec les noms de la liste ; le fichier exemple et les questions de test (`seed/`) ont leurs catégories.
- Vérifications : `npm test` (nouveau `test/categories.test.js`), espace professeur testé dans le navigateur (ajout, création, filtre, gestion, banque du parcours).

### Grande course : plusieurs parcours mélangés — 17 décembre 2026

- Onglet Partie, sous « Parcours » : « Mélanger avec d'autres parcours » (cases à cocher). Les questions des parcours cochés s'ajoutent à celles du parcours choisi, sans doublon, et sont toujours posées mélangées entre elles (même si un parcours est réglé « dans l'ordre »).
- Le parcours choisi dans le menu reste le principal : sa durée et sa longueur de piste s'appliquent ; cocher ou décocher un autre parcours ne touche pas aux réglages. Le projecteur et l'historique affichent « Parcours A + Parcours B ». Le choix est gardé dans `config.parcoursIds`.
- Code : `Banque.composerParcours(ids)` (`server/banque.js`), événement `configurer` avec `parcoursIds` (l'ancien `parcoursId` marche toujours).
- Vérifications : `npm test` (2 nouveaux tests), espace professeur testé dans le navigateur (cocher, décocher, nom au projecteur).

### Renommer une équipe et pénalité du professeur — 17 décembre 2026

- Onglet Partie, carte de chaque équipe : bouton ✎ pour renommer l'équipe à tout moment (14 caractères maximum, deux équipes ne peuvent pas avoir le même nom, nom vide = retour au nom de la couleur). La couleur et le robot ne changent pas ; le nouveau nom s'affiche partout (projecteur, écrans élèves, historique). Pendant la course, le fil annonce le changement.
- Pendant la course (ou en pause) : boutons « Pénalité −1 / −2 / −3 cases » avec confirmation. L'équipe recule (jamais sous la case départ), le fil du projecteur l'annonce (⛔) et les écrans de l'équipe affichent « Pénalité ! ».
- Technique : chaque équipe garde `couleurNom` (sa couleur, fixe) à côté de `nom` (affiché, modifiable) ; le choix des couleurs et la sauvegarde de la configuration utilisent `couleurNom`.
- Vérifications : `npm test` (2 nouveaux tests dans `test/jeu.test.js`), partie simulée avec élèves factices et testée dans le navigateur (admin et projecteur).

### Alerte « victoire proche » sur les écrans élèves — 17 décembre 2026

- Quand une équipe entre dans la **zone finale**, tous les écrans élèves affichent pendant 3 s une alerte plein écran (bandes de chantier qui défilent, gyrophares, robot de l'équipe) qui ne bloque jamais les clics : « ALERTE ! L'équipe Bleue approche de l'arrivée : plus que 5 cases ! Répondez juste et attaquez-la ». L'équipe concernée voit « ZONE FINALE ! foncez » avec des confettis.
- Zone finale = un sixième de la piste (arrondi), au moins 3 cases et au moins « Avancer » + 1 : 5 cases sur la piste de 30 par défaut, soit 2 à 3 bonnes réponses. Second niveau « balle de match » quand l'équipe peut gagner à la prochaine bonne réponse (reste ≤ « Avancer ») : « DERNIÈRE CHANCE ! Bloquez-la vite ».
- L'alerte ne part qu'en montant de niveau : une équipe qui recule puis revient la redéclenche ; rien au chargement de la page. Mini-piste du bandeau : zone finale hachurée, nom qui clignote et étiquette « 🔥 n » (cases restantes).
- Tout se passe dans le navigateur de l'élève à partir de l'état public : aucun changement du serveur. Code : `public/js/alerte-victoire.js`, `public/css/alerte-victoire.css`.
- Vérifications : `npm test` (nouveau `test/alerte-victoire.test.js`), partie simulée avec élèves factices et page élève dans le navigateur.

### Correction plus souple des réponses courtes — 17 décembre 2026

- Réponse courte (`courte`) : la comparaison ignore maintenant les accents, majuscules, la ponctuation, les traits d'union et les espaces (« servo-moteur » = « servo moteur » = « servomoteur »), les articles et déterminants **où qu'ils soient** (le, la, les, l', un, une, des, du, de, d', au, aux : « l'énergie du mouvement » = « énergie de mouvement »), et le singulier/pluriel (s et x finals, -aux = -al : « les métaux » = « métal », « panneaux » = « panneau »).
- Les nombres décimaux restent distincts : « 1,5 V » = « 1.5 V » mais pas « 15 V ». Une réponse faite seulement d'un déterminant (« le ») reste comparée telle quelle.
- Non concerné : « Compléter » (choix dans une liste ou par étiquettes, une souplesse rendrait justes certains distracteurs au pluriel).
- Code : `normaliser` dans `server/types.js` ; aide de l'éditeur et consigne IA mises à jour.
- Vérifications : `npm test` (nouveau test dans `test/types.test.js`).

### Renommer un élève — 17 décembre 2026

- Onglet Partie, ligne de chaque élève : bouton ✎ pour changer son pseudo (16 caractères maximum, pas de doublon), avant ou pendant la course. L'élève garde son équipe, sa place et ses statistiques ; son écran affiche aussitôt le nouveau pseudo. L'ancien pseudo est aussi remplacé dans le fil du projecteur (utile pour un pseudo inapproprié), et le signalement ⚑ est levé.
- Correctif : après un clic sur un bouton d'une carte d'équipe (✎, ⚑, pénalité), les cartes se mettent bien à jour (le bouton gardait la main et bloquait l'affichage).
- Vérifications : `npm test` (nouveau test dans `test/jeu.test.js`), renommage testé dans le navigateur avec un élève connecté sur /jouer.

<!-- suivi-maintenance:fin -->

## Blockly centralisé

Les questions de blocs chargent Blockly depuis Labo Blocs en ligne, sans copie dans ce projet. Une connexion Internet est nécessaire pour ces questions, même si le serveur Robot Rush est lancé localement. Le moteur du jeu, les courses, les questions et la correction côté serveur restent propres à Robot Rush.

# Robot Rush

Jeu de course d'équipes en direct pour la classe de technologie (collège 5e–3e, SEGPA).
De 2 à 8 équipes répondent à des questions sur leur ordinateur ; chaque bonne réponse permet
d'**avancer**, de **prendre une solution** pour le stock de l'équipe ou d'**attaquer** une autre équipe
avec un obstacle. La course est projetée en classe.

| Page | Pour qui | Rôle |
|---|---|---|
| `/course` | vidéoprojecteur | piste de toutes les équipes, chrono, fil d'actions, codes avant la partie, podium |
| `/jouer` (ou `/`) | élèves | code d'équipe + pseudo, questions, choix d'action, bandeau d'état permanent, effets des malus reçus |
| `/admin` | professeur | parcours, équipes, réglages, codes, élèves, Démarrer / Pause / Arrêter |
| `/test` | professeur, depuis un poste élève | diagnostic du réseau : « Connexion réussie », temps réel, rapidité |

## Faire créer des questions par une IA

[outils-salle/MODELE-QUESTIONS-IA.md](outils-salle/MODELE-QUESTIONS-IA.md) (consigne et format) et
[outils-salle/exemple-questions-robot-rush.json](outils-salle/exemple-questions-robot-rush.json) (une question de chaque type,
importable) : à joindre à l'IA. Une copie de ces deux fichiers est proposée au téléchargement sur https://anlito.github.io
(dossier `fichiers/robot-rush/` du dépôt `Anlito/anlito.github.io`) : **la recopier quand ils changent**.


L’accès professeur se configure pour chaque installation. Aucune valeur de mot de passe n’est indiquée dans ce README.

## En ligne : Coolify

**Guide pas à pas : [DEPLOIEMENT.md](DEPLOIEMENT.md)** (mise en place dans Coolify depuis GitHub, mot de passe,
volume `/data` pour garder les questions, mise à jour).

Coolify construit l'image avec le `Dockerfile`. Le serveur reconnaît Coolify, affiche son adresse publique aux élèves
et garde l'espace professeur fermé tant que `ADMIN_PASSWORD` n'est pas défini. Les tests tournent sur GitHub à chaque envoi (`.github/workflows/tests.yml`).

## Lancer en ligne de commande

Il faut [Node.js](https://nodejs.org) 18 ou plus.

```bash
npm install
npm start
```

Le serveur écoute sur toutes les cartes réseau (`0.0.0.0`). La console affiche l'adresse à donner aux élèves
(l'adresse locale en 192.168.x.x ou 10.x.x.x est privilégiée, les cartes virtuelles sont écartées),
l'adresse du projecteur, de l'espace professeur et de la page de diagnostic.
Si le port est occupé, le serveur prend le suivant et l'affiche.

Réglages du serveur, par variables d'environnement (dans Coolify) :

| Variable | Rôle | Défaut |
|---|---|---|
| `PORT` | port d'écoute | 3000 |
| `ADMIN_PASSWORD` | mot de passe de l'espace professeur | `robot` en développement ; obligatoire sur Coolify |
| `PUBLIC_URL` | adresse affichée aux élèves | adresse donnée par Coolify, sinon celle du PC |
| `DATA_DIR` | dossier des données | `data/` (`/data` sur Coolify) |

Une route `/sante` renvoie l'état du serveur (utilisée par les hébergeurs et le test de charge).

## Tester sans classe

Avec le serveur lancé, dans un second terminal :

```bash
node tools/eleves-factices.js 12
```

12 élèves factices rejoignent les équipes, répondent (70 % de bonnes réponses) et jouent des actions au hasard.
Arguments : `nombre adresse taux` (ex. `node tools/eleves-factices.js 30 http://localhost:3000 0.5`).

Tests automatisés de la logique de jeu :

```bash
npm test
```

Test de charge : 60 élèves factices jouent une partie complète, plus vite qu'en classe, sur un serveur de test
lancé à part (vos données ne sont pas touchées). Rapport dans [docs/test-charge.md](docs/test-charge.md).

```bash
npm run test-charge
```

Options : `--eleves 80 --duree 120 --equipes 8`, ou `--adresse https://… --mdp …` pour tester un serveur en ligne.

## Règles (réglages par défaut, tous modifiables dans l'admin)

- Bonne réponse : 8 s pour choisir **Avancer** (+2 cases), **Solution** (2 solutions tirées parmi 4, ajoutée au stock
  partagé de l'équipe, 3 au plus par type) ou **Attaquer** (2 obstacles tirés parmi 4, puis l'équipe visée ;
  automatique avec 2 équipes). Sans choix : « Avancer ».
- Obstacle reçu : si l'équipe a la solution en stock, elle est consommée et l'obstacle annulé. Sinon le **robot de l'équipe**
  est bloqué 15 s, ou jusqu'à ce qu'un coéquipier prenne la bonne solution. Une équipe bloquée ne reçoit pas d'autre obstacle ;
  elle est protégée 3 s quand elle repart.
- Mauvaise réponse ou temps dépassé : 3 s d'attente.
- Fin : première équipe à 30 cases, ou fin des 12 minutes (l'équipe la plus avancée gagne).

Choix validés avec le professeur :

- Pendant un blocage, **Avancer est grisé** ; sans choix au bout des 8 s, une solution est prise à la place.
- Option de partie « **solution garantie** » (cochée par défaut) : pendant un blocage, le tirage contient toujours la
  solution qui débloque. Décochée : hasard total.
- **Égalité** de position en fin de partie : l'équipe qui a le plus de réponses justes passe devant ; égalité parfaite = ex æquo.
- **Série** : toutes les 3 bonnes réponses d'affilée d'un élève, son équipe avance d'une case (réglable, 0 = sans).
- **Cases spéciales** : 🚀 turbo (+2 cases), 🛡️ bouclier (10 s sans attaque), 🎁 coffre (une solution offerte).
- **Rattrapage** : une équipe loin derrière gagne 1 case de plus à chaque « Avancer ».
- Une solution déjà au plafond est exclue du tirage ; « Attaquer » est grisé si aucune équipe ne peut être visée
  (toutes bloquées ou protégées).

## Types de questions

Chaque question : `{ id, type, niveau, enonce, image, duree_s, explication, donnees }`.
Dans l'énoncé, un mot entre accents graves (`` `score` ``) s'affiche comme du code.
Le serveur garde la réponse ; l'élève ne reçoit que ce qu'il faut pour répondre (choix mélangés, étapes mélangées…).

| Type | `donnees` | Validation (côté serveur) |
|---|---|---|
| `qcm` | `choix` (2 à 4 textes), `bonne` (index) | choix affichés mélangés, correspondance gardée par le serveur |
| `ordre` | `elements` dans le bon ordre | comparaison des textes (deux étapes identiques sont interchangeables) |
| `calcul` | `reponse` (nombre), `unite` facultative | nombre exact ; virgule ou point acceptés |
| `vraifaux` | `reponse` (`true` ou `false`) | Vrai ou Faux |
| `courte` | `reponses` (1 à 6 écritures acceptées) | sans majuscules, accents, ponctuation, traits d'union, articles/déterminants ni pluriel |
| `estimation` | `reponse`, `tolerance`, `unite` ; `min`, `max`, `pas` pour un curseur | juste à la marge près |
| `tri` | `categories` (2 à 4), `elements` (`texte`, `categorie` = index) | éléments mélangés, chaque élément dans sa catégorie |
| `zone` | `zones` (`x`, `y`, `l`, `h` en % de l'image), `libelle` ; image obligatoire | clic de l'élève dans une des zones |
| `blocs` | `blocs` (blocs proposés), `sequences` (programmes acceptés) | programme Blockly relu par le serveur, comparé aux séquences acceptées |
| `completer` | `texte` avec `___` pour chaque trou, `trous` (`bonne`, `distracteurs`), `mode` (`liste` ou `glisser`) | chaque trou comparé à sa bonne réponse (majuscules ignorées) |

Durée par défaut : 30 s, 60 s pour `blocs` et `completer` (réglables), sauf si la question fixe `duree_s`.

### Blocs : ce qui vient du projet « distributeur de céréales »

| Repris tel quel | Adapté pour Robot Rush |
|---|---|
| Blockly chargé depuis Labo Blocs en ligne | chargé seulement à la première question de blocs |
| Libellés français, couleurs des familles, thème, rendu « zelos » (`public/js/blocs.js`) | broches au choix de la question (menus D2 à D13, servo D5 / D6) ; un seul chapeau « Programme » ; nouveau bloc « répéter ( ) fois » ; palette à plat (les blocs de la question) |
| Format simplifié des programmes et conversion Blockly ↔ programme (`server/blocs.js`) | lu côté serveur, étendu à « répéter » ; normalisation des écritures équivalentes |
| Repérage des blocs « hors du programme » (contour pointillé) | avertissement avant de valider |
| — | pas de simulateur ni de scénarios (version réduite) : comparaison avec les séquences acceptées |

Séquences acceptées, au format de l'atelier céréales (`"broche": "D3"` en plus si la question est « avec broches ») :

```json
[{ "bloc": "si_sinon", "condition": { "bloc": "bouton_etat" },
   "alors": [{ "bloc": "servo_angle", "angle": 90 }], "sinon": [{ "bloc": "servo_angle", "angle": 0 }] }]
```

Écritures équivalentes acceptées automatiquement : « si bouton », « si bouton = HAUT », « si HAUT = bouton »,
« si bouton ≠ BAS » ; « si bouton = BAS alors A sinon B » vaut « si bouton alors B sinon A ».
Pour une autre variante (ex. clignoter en commençant éteint), ajouter une séquence à la liste.

### Programme à compléter : version texte ou version blocs

- **Texte** : le programme est écrit avec `___` à la place de chaque trou (liste déroulante ou glisser-déposer).
- **Blocs** : le professeur assemble la solution dans Blockly, puis « Préparer les trous » : bloc remplacé par
  « ? bloc manquant », nombre remplacé par `?` (temps, angle, nombre de fois, valeur de CHOIX), menu sur `?`
  (broche, HAUT / BAS, = / ≠), condition retirée. L'élève reçoit ce programme verrouillé : seuls les trous se
  modifient ; un bloc posé juste au-dessus ou en dessous d'un « ? bloc manquant » prend sa place.
  La palette contient les blocs pour remplir les trous (et des pièges). Validation comme les blocs à assembler.
  Format : `"donnees": { "version": "blocs", "blocs": [...], "broches": true, "sequences": [[...]], "depart": [...] }`,
  avec `{ "bloc": "trou" }` pour un bloc manquant ou un nombre `?`, `"?"` pour un menu, `null` pour une condition vide.

## Espace professeur (`/admin`)

| Onglet | Contenu |
|---|---|
| **Partie** | parcours, nombre d'équipes, réglages, obstacles → solutions (« Modifier »), codes, équipes (renommer, pénalité de 1 à 3 cases pendant la course), élèves (renommer, déplacer, signaler, retirer), Démarrer / Pause / Arrêter, adresse et QR code |
| **Questions** | liste avec recherche et filtres (type, niveau, catégorie) ; catégories de chaque question (matières, thèmes, et celles créées par le professeur via « Gérer les catégories ») ; éditeur des 5 types ; image ; aperçu élève (la réponse est validée par le serveur, comme en partie) ; dupliquer, supprimer |
| **Parcours** | liste des parcours ; nom, ordre aléatoire ou fixe, durée et longueur de piste propres au parcours ; questions à ajouter depuis la banque (recherche et filtre par catégorie), à réordonner (poignée ⠿ ou flèches) ; « Choisir pour la partie » ; exporter ce parcours |

- **Sauvegarde automatique** : chaque modification est enregistrée dans `data/` dès que l'on arrête de taper.
  Une question incomplète est gardée, marquée « ! », et n'est pas posée aux élèves tant qu'elle n'est pas complète.
- **Export / import JSON** (barre du haut) : un seul fichier, images comprises, pour changer de PC ou partager avec un collègue.
  À l'import : « Ajouter à ma banque » (rien n'est écrasé, numéros renumérotés si besoin) ou « Remplacer ma banque ».
- **Questions blocs** : la bonne réponse s'assemble dans Blockly (« + Ajouter la bonne réponse »), plusieurs variantes possibles.
- **Obstacles et solutions** : nom et genre de chaque obstacle et de sa solution ; les phrases du fil d'actions en sont déduites
  (« envoie un trou », « franchit la boue avec ses chenilles »). Modifiables avant le départ de la course.
- Les questions modifiées pendant une course sont prises en compte à la partie suivante.

## Données

- `data/questions.json`, `data/parcours.json`, `data/config.json` : créés au premier lancement à partir de `seed/`
  (les 20 questions de test du brief et le parcours « Test »).
- `data/categories.json` : catégories de questions créées par le professeur (celles de départ sont dans `server/categories.js`).
- `data/images/` : images des questions ; `data/sauvegardes/` : une copie de sécurité par jour, gardée 30 jours.
- Un fichier abîmé (modifié à la main, coupure de courant) est mis de côté au démarrage au lieu de bloquer le jeu.
- Aucune donnée d'élève n'est écrite sur le disque : les pseudos restent en mémoire le temps de la partie.

## Organisation du code

```
server/
  index.js       serveur HTTP + Socket.IO, diffusion de l'état
  jeu.js         logique de partie (machine à états, règles, minuteries)
  types.js       5 types de questions : préparation (sans la réponse) et validation côté serveur
  blocs.js       programmes Blockly : lecture, normalisation, comparaison (repris du projet céréales)
  constantes.js  équipes, réglages par défaut, paires obstacle / solution
  banque.js      banque de questions et parcours : nettoyage, création, export / import
  categories.js  catégories des questions : liste de départ, catégories du professeur, harmonisation des noms
  paires.js      paires obstacle / solution (formes déduites du genre)
  images.js      images des questions (type vérifié sur le contenu)
  stockage.js    fichiers JSON, copies de sécurité
  reseau.js      configuration (variables d'environnement), détection de Coolify, port de secours
public/          pages /course, /jouer, /admin, /test, styles, scripts, SVG, polices embarquées
  js/questions.js  affichage des 5 types de questions (élève et aperçu)
  js/admin*.js     espace professeur : partie, questions, parcours, fichiers
  js/blocs.js      éditeur Blockly (blocs de l'atelier céréales)
  Blockly : module central de Labo Blocs en ligne
seed/            questions et parcours de départ
test/            tests de la logique de jeu (node --test)
tools/           élèves factices, test de charge
outils-salle/    modèle et fichier exemple pour l'IA, découpe des planches ChatGPT
Dockerfile                                     image construite par Coolify
design/          maquettes Claude Design (référence de l'interface)
docs/            brief et cahier des charges
```

Le serveur fait foi : tirages, validation, stocks, blocages, positions et chrono sont calculés côté serveur.
Les navigateurs ne reçoivent jamais la bonne réponse avant d'avoir répondu.

## Avancement

1. **Cœur du jeu** (fait) : serveur, salle d'attente avec codes, écran élève avec bandeau d'état, projecteur 2 à 8 équipes,
   règles complètes.
2. **Interface finale** (fait) : écrans fidèles aux maquettes, animations, polices embarquées ;
   **mode local** : scripts de lancement, adresse et QR code, page /test, fonctionnement hors ligne.
3. **Autres types de questions** (fait) : remise en ordre, calcul, blocs (Blockly du distributeur de céréales), programme à compléter.
4. **Admin complet** (fait) : éditeur de questions des 5 types avec aperçu, éditeur de parcours, obstacles modifiables,
   export / import JSON, sauvegarde automatique et copies de sécurité.
5. **Déploiement** (fait) : en ligne sur Coolify (serveur personnel), tests automatiques sur GitHub,
   test de charge à 60 élèves (voir docs/test-charge.md).
