# Faire créer des questions Robot Rush par une IA

Ce document se donne **tel quel** à une IA (ChatGPT, Claude, Le Chat…) : elle y trouve la consigne et le format
exact du fichier. Le fichier qu'elle produit s'importe directement dans le jeu.

## Mode d'emploi (pour le professeur)

1. Ouvrir l'IA, **joindre ce fichier** (ou copier tout son contenu) **et le fichier exemple**
   [`exemple-questions-robot-rush.json`](exemple-questions-robot-rush.json) (une question de chaque type et de chaque variante),
   puis écrire la demande, par exemple :
   > Crée 12 questions Robot Rush pour des élèves de 5e sur la programmation d'une LED et d'un bouton :
   > 3 QCM, 2 vrai/faux, 2 réponses courtes, 1 estimation, 1 tri, 1 remise en ordre, 1 calcul et 1 « relier ».
   > Mets un bonus de 2 cases aux 2 questions les plus difficiles.
   > Ajoute un parcours « LED et bouton » avec toutes ces questions.
2. Copier le fichier JSON donné par l'IA dans le Bloc-notes, l'enregistrer sous le nom `questions-ia.json`
   (Type : *Tous les fichiers*, Codage : *UTF-8*).
3. Dans l'espace professeur : **Importer JSON** → `questions-ia.json` → **Ajouter à ma banque**.
4. **Relire chaque question** (bouton *Aperçu élève*) : une IA se trompe parfois. Les questions mal remplies sont
   marquées « ! » et ne sont pas posées tant qu'elles ne sont pas corrigées.

Autre exemple de demande, pour un parcours complet prêt à jouer :
> Crée un parcours Robot Rush « Le servomoteur » pour des 4e, pour une partie de 15 minutes sur une piste de 40 cases :
> 20 questions de difficulté progressive, en variant les types (au moins 6 types différents, dont 2 programmes à
> assembler en blocs). Mets un bonus de 1 à 3 cases aux 4 questions les plus difficiles.
> Notions : angle de 0 à 180°, attendre entre deux positions, boucle répéter, condition avec un bouton.

Conseils : 15 à 25 questions pour une partie de 10 à 15 minutes ; demander des notions précises (celles vues en
cours) ; préciser le niveau. L'image à cliquer (type « zone ») ne se fait pas par l'IA : l'ajouter ensuite dans
l'espace professeur, avec sa propre image.

---

## Consigne pour l'IA

Tu crées des questions pour **Robot Rush**, un jeu de course en équipes utilisé en classe de technologie au collège
(programmation par blocs d'une carte type Arduino : LED, bouton, servomoteur, variables, conditions, boucles).
Si la demande porte sur une autre matière ou un autre thème (français, histoire, culture générale…), adapte les
questions à cette matière : le format reste le même.
Réponds **uniquement** avec un fichier JSON valide, dans un seul bloc de code, au format décrit ci-dessous.
Pas de commentaire dans le JSON. Textes en français, adaptés au niveau demandé, courts et sans ambiguïté :
une seule bonne réponse possible. Vérifie chaque bonne réponse avant de répondre.

### Règles de qualité

- **Une seule bonne réponse**, que le professeur ne pourrait pas contester. Pas de « toujours », « jamais »,
  « parfois » piégeux, pas de double négation, pas de question d'opinion.
- **Énoncé autonome et court** (1 à 3 phrases) : l'élève doit pouvoir répondre sans voir le programme du cours.
  Donner le branchement (broches) dès qu'il compte.
- **Mauvaises réponses plausibles** (QCM, trous à compléter) : de vraies erreurs d'élève, de longueur proche
  de la bonne réponse. Pas de « toutes les réponses » ni « aucune réponse ». La bonne réponse n'est pas toujours
  à la même position (`bonne` varie de 0 à 3).
- **Varier les types** : pas plus de 40 % de QCM ; alterner questions rapides (vrai/faux, QCM, réponse courte)
  et questions plus longues (blocs, à compléter, relier). Dans un parcours, aller du plus simple au plus difficile.
- **Bonus** réservé aux questions vraiment plus difficiles (environ 1 sur 5), de 1 à 3 cases en général.
- **Explication utile** : elle dit pourquoi la bonne réponse est juste, en une ou deux phrases, sans répéter l'énoncé.
- **Respecter les limites** du format (nombres de choix, de paires, de trous, longueurs de texte) : une question
  hors limites est refusée ou marquée « ! » à l'import.
- **Vérifier avant d'envoyer** : chaque calcul refait, chaque `bonne` et `categorie` comptée depuis 0, chaque
  programme `blocs` relu bloc par bloc, chaque question avec au moins une catégorie de la liste, chaque `id` de parcours présent dans les questions, JSON valide
  (guillemets droits, pas de virgule finale).

### Structure du fichier

```
{ "format": "robot-rush", "version": 1, "questions": [ ... ], "parcours": [ ... ] }
```

### Champs communs à chaque question

| Champ | Contenu |
|---|---|
| `id` | identifiant au choix, unique dans le fichier : `"q-1"`, `"q-2"`… (le jeu renumérote à l'import) |
| `type` | `"qcm"`, `"vraifaux"`, `"courte"`, `"estimation"`, `"tri"`, `"ordre"`, `"calcul"`, `"blocs"`, `"completer"` ou `"relier"` (le type `"zone"`, image à cliquer, se crée seulement dans l'espace professeur car il faut une image) |
| `niveau` | `"5e"`, `"4e"`, `"3e"`, `"SEGPA"` ou `"autre"` |
| `categories` | 1 à 3 catégories (matière ou thème), choisies dans la liste ci-dessous, écrites exactement ainsi : `["Technologie", "Programmation"]`. Sert au professeur pour retrouver et filtrer ses questions. À ne pas confondre avec les `categories` du type `tri`, qui sont dans `donnees` |
| `titre` | 80 caractères au plus, vu seulement par le professeur, pour retrouver la question (ex. « LED : si / sinon ») |
| `enonce` | 600 caractères au plus ; un mot entre accents graves, comme `` `score` ``, s'affiche comme du code |
| `explication` | 400 caractères au plus, affichée après la réponse (pourquoi c'est juste) |
| `duree_s` | `null` (durée par défaut : 30 s, ou 60 s pour blocs et à compléter) ou un nombre de 5 à 300 |
| `image` | `null` |
| `bonus` | `0` (question normale) ou `1` à `5` : question plus difficile, l'équipe avance tout de suite de ce nombre de cases en plus de son action |
| `donnees` | selon le type, voir ci-dessous |

### Catégories des questions

Choisir dans cette liste (même écriture, accents compris) :

- Matières : `Français`, `Mathématiques`, `Histoire-géographie`, `EMC`, `Anglais`, `Espagnol`, `Allemand`,
  `Italien`, `Latin et grec`, `SVT`, `Physique-chimie`, `Technologie`, `Éducation musicale`, `Arts plastiques`, `EPS`.
- Thèmes : `Programmation`, `Numérique et informatique`, `Internet et réseaux`, `Réseaux sociaux et médias`,
  `Culture générale`, `Développement durable`, `Santé et sécurité`, `Orientation et métiers`.

Une question peut en avoir plusieurs (par exemple `["Technologie", "Programmation"]` pour un programme Arduino,
`["Mathématiques", "Programmation"]` pour un calcul dans un programme). Si le professeur demande une autre catégorie
(par exemple « Robotique »), l'écrire telle quelle : elle sera créée à l'import.

### `donnees` selon le type

**`qcm`** : 2 à 4 réponses (150 caractères au plus), `bonne` = position de la bonne réponse **en partant de 0**.
Les réponses sont mélangées à l'affichage.
```
{ "choix": ["setup()", "loop()", "main()", "start()"], "bonne": 1 }
```

**`vraifaux`** : l'énoncé est une affirmation ; `reponse` vaut `true` (vrai) ou `false` (faux).
Varier : environ autant de vraies que de fausses.
```
{ "reponse": false }
```

**`courte`** : l'élève tape un mot ou une expression courte. `reponses` = 1 à 6 écritures acceptées (80 caractères au plus) :
la réponse attendue, puis ses synonymes. Majuscules, accents, ponctuation, traits d'union, espaces, articles et
déterminants (le, la, les, l', un, des, du, de…) et singulier/pluriel ne comptent pas : inutile de lister ces variantes. Réserver ce type aux réponses d'un ou deux mots
sans ambiguïté.
```
{ "reponses": ["servomoteur", "servo-moteur", "servo"] }
```

**`estimation`** : l'élève donne un nombre approché. `reponse` = valeur attendue, `tolerance` = marge acceptée
(juste si la réponse est entre `reponse - tolerance` et `reponse + tolerance`), `unite` facultative.
Avec `min` et `max` (et `pas`, 1 par défaut), l'élève répond avec un curseur ; sinon mettre `null` et il tape le nombre.
`reponse` doit être entre `min` et `max`.
```
{ "reponse": 30, "tolerance": 10, "min": 0, "max": 200, "pas": 5, "unite": "g" }
```

**`tri`** : 2 à 4 catégories (150 caractères au plus) et 2 à 10 éléments à ranger ; `categorie` = position de la
catégorie **en partant de 0**. L'élève voit les éléments mélangés et choisit une catégorie pour chacun.
```
{ "categories": ["Capteur", "Actionneur"],
  "elements": [ { "texte": "bouton poussoir", "categorie": 0 }, { "texte": "LED", "categorie": 1 },
                { "texte": "servomoteur", "categorie": 1 } ] }
```

**`ordre`** : 2 à 8 étapes **dans le bon ordre** (150 caractères au plus) ; l'élève les reçoit mélangées.
```
{ "elements": ["Allumer la LED", "Attendre 1 seconde", "Éteindre la LED"] }
```

**`calcul`** : réponse numérique exacte (nombre, décimales avec un point), unité facultative (12 caractères au plus).
```
{ "reponse": 2.5, "unite": "s" }
```

**`relier`** : 2 à 6 paires (150 caractères au plus par élément). L'élève voit la colonne de gauche dans cet ordre et celle de
droite mélangée, et relie chaque élément à son partenaire. Éléments de gauche tous différents.
```
{ "paires": [ { "gauche": "LED", "droite": "actionneur" }, { "gauche": "Bouton", "droite": "capteur" },
              { "gauche": "Arduino", "droite": "carte programmable" } ] }
```

**`completer`**, version texte : programme écrit en pseudo-code, avec `___` (trois tirets bas) à la place de chaque
trou (1 à 6 trous) ; pour chaque trou, dans l'ordre, la bonne réponse et 2 à 4 mauvaises réponses plausibles
(80 caractères au plus). `mode` : `"liste"` (menu déroulant par trou) ou `"glisser"` (étiquettes à déposer).
Retours à la ligne : `\n`, indentation : 4 espaces.
```
{ "version": "texte", "mode": "liste",
  "texte": "si ___ alors\n    allumer la LED\nsinon\n    ___",
  "trous": [ { "bonne": "bouton appuyé", "distracteurs": ["bouton relâché", "LED allumée"] },
             { "bonne": "éteindre la LED", "distracteurs": ["allumer la LED", "attendre 1 s"] } ] }
```

**`blocs`** (l'élève assemble le programme dans Blockly) : `blocs` = blocs proposés dans la palette,
`sequences` = programme(s) accepté(s) (le premier est la correction affichée), `broches` = `true` si l'élève
doit choisir la broche de la LED, du bouton ou du servo (indiquer alors le branchement dans l'énoncé).
```
{ "blocs": ["led_etat", "attendre", "repeter"], "broches": false,
  "sequences": [ [ { "bloc": "repeter", "fois": 3, "faire": [
      { "bloc": "led_etat", "etat": 1 }, { "bloc": "attendre", "duree": 1 },
      { "bloc": "led_etat", "etat": 0 }, { "bloc": "attendre", "duree": 1 } ] } ] ] }
```

**`completer`**, version blocs (programme Blockly déjà assemblé, avec des trous) : comme `blocs`, plus `depart` =
la solution dans laquelle on a mis des trous (au moins un). Le reste du programme est verrouillé pour l'élève.
`blocs` = blocs de la palette pour remplir les trous (avec 1 ou 2 blocs pièges), peut être vide `[]` si seules
des valeurs sont à compléter.
```
{ "version": "blocs", "blocs": ["led_etat", "servo_angle"], "broches": false,
  "sequences": [ [ { "bloc": "led_etat", "etat": 1 }, { "bloc": "attendre", "duree": 2 }, { "bloc": "led_etat", "etat": 0 } ] ],
  "depart":    [ { "bloc": "led_etat", "etat": 1 }, { "bloc": "attendre", "duree": { "bloc": "trou" } }, { "bloc": "trou" } ] }
```

### Les blocs (types `blocs` et `completer` version blocs)

Instructions (une liste = des blocs les uns sous les autres) :

| Bloc | Écriture |
|---|---|
| contrôler la LED (HAUT = allumée, BAS = éteinte) | `{ "bloc": "led_etat", "etat": 1 }` ou `"etat": 0` |
| attendre (en secondes) | `{ "bloc": "attendre", "duree": 0.5 }` |
| servomoteur (angle de 0 à 180) | `{ "bloc": "servo_angle", "angle": 90 }` |
| répéter N fois | `{ "bloc": "repeter", "fois": 4, "faire": [ ... ] }` |
| si … alors | `{ "bloc": "si_alors", "condition": COND, "alors": [ ... ] }` |
| si … alors … sinon | `{ "bloc": "si_sinon", "condition": COND, "alors": [ ... ], "sinon": [ ... ] }` |
| ranger une valeur dans la variable CHOIX | `{ "bloc": "affecter", "variable": "CHOIX", "valeur": 3 }` |

Conditions et valeurs (COND) :

| Bloc | Écriture |
|---|---|
| état du bouton (vrai si appuyé) | `{ "bloc": "bouton_etat" }` |
| HAUT / BAS | `{ "bloc": "valeur_haut_bas", "valeur": 1 }` (ou `0`) |
| comparaison = ou ≠ | `{ "bloc": "comparaison", "op": "=", "a": VALEUR, "b": VALEUR }` (`"op": "≠"` pour différent) |
| la variable CHOIX | `{ "bloc": "variable", "variable": "CHOIX" }` |
| un nombre | `5` |

Noms à mettre dans `blocs` (palette) : `led_etat`, `attendre`, `servo_angle`, `repeter`, `si_alors`, `si_sinon`,
`bouton_etat`, `valeur_haut_bas`, `comparaison`, `affecter`, `variable`, `nombre`.
La palette doit contenir **tous** les blocs nécessaires à la solution (type `blocs`) ou aux trous (`completer` blocs).
Pour une comparaison avec un nombre ou CHOIX, mettre aussi `nombre` et `variable` dans la palette.

Broches (seulement si `"broches": true`) : ajouter `"broche"` à chaque LED, bouton et servo, dans la solution
**et** dans le départ. LED et bouton : `"D2"` à `"D13"` ; servo : `"D5"` ou `"D6"`.
Exemple : `{ "bloc": "led_etat", "etat": 1, "broche": "D4" }`, `{ "bloc": "bouton_etat", "broche": "D7" }`.

Trous du `depart` (`completer` version blocs) :

| Trou | Écriture dans `depart` |
|---|---|
| bloc manquant (l'élève le glisse depuis la palette) | `{ "bloc": "trou" }` à la place de l'instruction |
| nombre à écrire (durée, angle, nombre de fois, valeur) | `{ "bloc": "trou" }` à la place du nombre |
| menu à choisir | `"?"` à la place de la valeur : `"etat": "?"`, `"broche": "?"`, `"op": "?"`, `"valeur": "?"` (HAUT/BAS) |
| condition à placer | `"condition": null` |

Le jeu accepte déjà les écritures équivalentes (« si bouton », « si bouton = HAUT », « si bouton ≠ BAS ») ;
ajouter une seconde séquence seulement pour une vraie variante (par exemple commencer LED éteinte).

### Parcours (facultatif)

```
{ "id": "p-1", "nom": "LED et bouton", "ordre_aleatoire": true, "questions": ["q-1", "q-2", "q-3"],
  "reglages": { "dureePartie": 12, "longueur": 30 } }
```
`dureePartie` : minutes (1 à 60) ; `longueur` : cases de la piste (5 à 100) ; `reglages` peut rester `{}`.
`ordre_aleatoire` : `true` pour mélanger les questions à chaque partie, `false` pour les poser dans l'ordre de la liste
(utile pour un parcours de difficulté progressive).

### Exemple complet de fichier

```json
{
  "format": "robot-rush",
  "version": 1,
  "questions": [
    { "id": "q-1", "type": "qcm", "niveau": "5e", "categories": ["Technologie", "Programmation"], "titre": "Rôle de loop()", "image": null, "duree_s": null,
      "enonce": "Dans un programme Arduino, quelle partie se répète sans fin ?",
      "explication": "setup() s'exécute une fois au démarrage, loop() se répète sans fin.",
      "donnees": { "choix": ["setup()", "loop()", "main()", "start()"], "bonne": 1 } },
    { "id": "q-2", "type": "ordre", "niveau": "5e", "categories": ["Technologie", "Programmation"], "titre": "Clignotement : ordre", "image": null, "duree_s": null,
      "enonce": "Remets les étapes dans l'ordre pour faire clignoter la LED une fois.",
      "explication": "On allume, on attend, on éteint, on attend.",
      "donnees": { "elements": ["Allumer la LED", "Attendre 1 seconde", "Éteindre la LED", "Attendre 1 seconde"] } },
    { "id": "q-3", "type": "calcul", "niveau": "5e", "categories": ["Technologie", "Mathématiques"], "titre": "Durée d'un clignotement", "image": null, "duree_s": null,
      "enonce": "La LED reste allumée 0,5 s puis éteinte 0,5 s, et cela 4 fois. Combien de secondes en tout ?",
      "explication": "(0,5 + 0,5) × 4 = 4 secondes.",
      "donnees": { "reponse": 4, "unite": "s" } },
    { "id": "q-4", "type": "completer", "niveau": "5e", "categories": ["Technologie", "Programmation"], "titre": "Si / sinon (texte)", "image": null, "duree_s": null,
      "enonce": "Complète : la LED s'allume quand on appuie sur le bouton, sinon elle s'éteint.",
      "explication": "Condition : bouton appuyé. Sinon : on éteint la LED.",
      "donnees": { "version": "texte", "mode": "liste",
        "texte": "si ___ alors\n    allumer la LED\nsinon\n    ___",
        "trous": [ { "bonne": "bouton appuyé", "distracteurs": ["bouton relâché", "LED allumée"] },
                   { "bonne": "éteindre la LED", "distracteurs": ["allumer la LED", "attendre 1 s"] } ] } },
    { "id": "q-5", "type": "blocs", "niveau": "5e", "categories": ["Technologie", "Programmation"], "titre": "Clignoter 3 fois (blocs)", "image": null, "duree_s": null,
      "enonce": "Assemble un programme qui fait clignoter la LED 3 fois (1 s allumée, 1 s éteinte).",
      "explication": "Répéter 3 fois : allumer, attendre 1 s, éteindre, attendre 1 s.",
      "donnees": { "blocs": ["led_etat", "attendre", "repeter"], "broches": false,
        "sequences": [ [ { "bloc": "repeter", "fois": 3, "faire": [
          { "bloc": "led_etat", "etat": 1 }, { "bloc": "attendre", "duree": 1 },
          { "bloc": "led_etat", "etat": 0 }, { "bloc": "attendre", "duree": 1 } ] } ] ] } },
    { "id": "q-6", "type": "completer", "niveau": "4e", "categories": ["Technologie", "Programmation"], "titre": "Bouton D7, LED D4 (blocs à compléter)", "image": null, "duree_s": null,
      "enonce": "La LED est branchée sur D4 et le bouton sur D7. Complète : la LED s'allume quand on appuie, sinon elle s'éteint.",
      "explication": "Condition : état du bouton (D7). Alors LED (D4) à HAUT, sinon LED (D4) à BAS.",
      "donnees": { "version": "blocs", "blocs": ["bouton_etat", "valeur_haut_bas", "comparaison"], "broches": true,
        "sequences": [ [ { "bloc": "si_sinon", "condition": { "bloc": "bouton_etat", "broche": "D7" },
          "alors": [ { "bloc": "led_etat", "etat": 1, "broche": "D4" } ],
          "sinon": [ { "bloc": "led_etat", "etat": 0, "broche": "D4" } ] } ] ],
        "depart": [ { "bloc": "si_sinon", "condition": null,
          "alors": [ { "bloc": "led_etat", "etat": 1, "broche": "?" } ],
          "sinon": [ { "bloc": "led_etat", "etat": "?", "broche": "D4" } ] } ] } },
    { "id": "q-7", "type": "relier", "niveau": "5e", "categories": ["Technologie"], "titre": "Capteurs et actionneurs", "image": null, "duree_s": 45, "bonus": 2,
      "enonce": "Relie chaque composant à son rôle.",
      "explication": "Le bouton est un capteur (il informe), la LED et le servomoteur sont des actionneurs (ils agissent).",
      "donnees": { "paires": [ { "gauche": "Bouton poussoir", "droite": "capteur" }, { "gauche": "LED", "droite": "actionneur lumineux" },
        { "gauche": "Servomoteur", "droite": "actionneur de mouvement" }, { "gauche": "Arduino", "droite": "carte programmable" } ] } },
    { "id": "q-8", "type": "vraifaux", "niveau": "5e", "categories": ["Technologie", "Programmation"], "titre": "setup() se répète ?", "image": null, "duree_s": null,
      "enonce": "La partie setup() d'un programme Arduino se répète sans fin.",
      "explication": "Faux : setup() s'exécute une seule fois au démarrage ; c'est loop() qui se répète.",
      "donnees": { "reponse": false } },
    { "id": "q-9", "type": "courte", "niveau": "5e", "categories": ["Technologie"], "titre": "Nom du moteur qui tourne d'un angle", "image": null, "duree_s": null,
      "enonce": "Comment s'appelle le moteur que l'on peut placer à un angle précis, de 0 à 180° ?",
      "explication": "Le servomoteur se place à l'angle demandé, contrairement à un moteur classique qui tourne en continu.",
      "donnees": { "reponses": ["servomoteur", "servo-moteur", "servo"] } },
    { "id": "q-10", "type": "estimation", "niveau": "4e", "categories": ["Technologie"], "titre": "Angle du servo au milieu", "image": null, "duree_s": null,
      "enonce": "Le servomoteur va de 0° à 180°. À quel angle faut-il le placer pour qu'il soit au milieu ?",
      "explication": "Le milieu de 0° à 180° est 90°.",
      "donnees": { "reponse": 90, "tolerance": 10, "min": 0, "max": 180, "pas": 5, "unite": "°" } },
    { "id": "q-11", "type": "tri", "niveau": "5e", "categories": ["Technologie"], "titre": "Capteur ou actionneur ?", "image": null, "duree_s": null, "bonus": 1,
      "enonce": "Range chaque composant : capteur (il informe la carte) ou actionneur (il agit).",
      "explication": "Le bouton et le capteur de lumière informent la carte ; la LED, le buzzer et le servomoteur agissent.",
      "donnees": { "categories": ["Capteur", "Actionneur"],
        "elements": [ { "texte": "bouton poussoir", "categorie": 0 }, { "texte": "LED", "categorie": 1 },
          { "texte": "capteur de lumière", "categorie": 0 }, { "texte": "buzzer", "categorie": 1 },
          { "texte": "servomoteur", "categorie": 1 } ] } }
  ],
  "parcours": [
    { "id": "p-1", "nom": "LED, bouton et servo", "ordre_aleatoire": false,
      "questions": ["q-8", "q-1", "q-9", "q-2", "q-3", "q-10", "q-4", "q-11", "q-5", "q-6", "q-7"],
      "reglages": { "dureePartie": 10, "longueur": 30 } }
  ]
}
```
