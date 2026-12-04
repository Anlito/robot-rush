# Mettre Robot Rush en ligne

Robot Rush tourne sur le serveur personnel du professeur, géré avec Coolify, à l'adresse
`https://robotrush.212.80.192.167.sslip.io` : rien à lancer sur le PC du professeur, les élèves y vont depuis n'importe quel poste.
Le code est sur GitHub (`Anlito/robot-rush`) ; Coolify le construit avec le `Dockerfile` du dépôt.

## Coolify (serveur personnel)

Pour un serveur à soi géré avec [Coolify](https://coolify.io), comme `212.80.192.167.sslip.io`. Coolify construit l'image
avec le `Dockerfile` du dépôt ; Robot Rush reconnaît Coolify tout seul (adresse publique affichée aux élèves,
espace professeur fermé tant que `ADMIN_PASSWORD` n'est pas défini).

1. Dans Coolify : **Projects** → choisir un projet (ou en créer un « Robot Rush ») → **+ New** → **Public Repository**,
   adresse `https://github.com/Anlito/robot-rush`, branche `main`.
2. **Build Pack** : `Dockerfile`. **Ports Exposes** : `3000`.
3. **Domains** : `https://robotrush.212.80.192.167.sslip.io` (sslip.io renvoie n'importe quel sous-domaine vers l'IP du serveur ;
   Coolify obtient le certificat HTTPS tout seul).
4. **Environment Variables** : `ADMIN_PASSWORD` = votre mot de passe professeur, et `DATA_DIR` = `/data`.
5. **Persistent Storage** → **+ Add** → **Volume**, chemin de destination `/data` : les questions, parcours et réglages
   sont gardés d'un déploiement à l'autre.
6. **Healthcheck** : activer, chemin `/sante`, port `3000`.
7. **Deploy**. Vérifier : `https://robotrush.212.80.192.167.sslip.io/sante` → `{"ok":true,…}`, puis `/admin` et `/course`.

Mise à jour : bouton **Redeploy** après chaque fusion dans `main`, ou **Automatic deployment** (webhook GitHub) dans les
réglages de l'application. Le temps réel (Socket.IO) passe par le proxy de Coolify sans réglage supplémentaire.

## Mettre à jour le jeu

Après chaque fusion dans `main` : bouton **Redeploy** de l'application dans Coolify.
Un redéploiement interrompt la partie en cours : ne pas mettre à jour pendant un cours.

## Publier ses questions (banque de référence)

L'ordinateur du professeur est la référence : on y crée les questions, puis bouton **Publier mes questions**
(onglets Questions et Parcours). Le fichier `banque.json` est alors écrit dans le dépôt GitHub, et :

- un **autre ordinateur** la récupère avec **Publier mes questions → Récupérer…** (ou automatiquement à la première
  installation : une banque neuve part toujours de `banque.json`).

La première fois, il faut relier l'ordinateur à GitHub avec un **jeton** (la fenêtre explique les étapes) :
github.com → *Settings* → *Personal access tokens* → *Fine-grained tokens*, accès au seul dépôt du jeu, permission
**Contents : Read and write**. Le jeton reste dans le dossier des données de cet ordinateur (`data/github.json`),
jamais dans le dépôt ni dans le navigateur.

Sécurités :
- une installation dont les questions ont été modifiées depuis la dernière synchronisation n'est **jamais** remplacée
  automatiquement : un bandeau propose de récupérer la nouvelle banque ;
- publier par-dessus une banque publiée depuis un autre ordinateur demande confirmation ;
- avant chaque remplacement, la banque est copiée dans `sauvegardes/` (`questions-avant-recuperation-….json`).

Autre dépôt que `Anlito/robot-rush` : `"depotGithub": "compte/depot"` dans `config-serveur.json`, ou la variable `DEPOT_GITHUB`.

## Avant le premier cours

1. Depuis un **poste élève du collège**, ouvrir `https://<adresse>/test` : la page doit afficher « Connexion réussie ».
   Si l'adresse est bloquée par le filtrage du collège, demander son ouverture au référent numérique.
2. Facultatif, hors temps de cours : test de charge sur le serveur en ligne (il lance une vraie partie de 60 élèves factices) :

   ```bash
   node tools/test-charge.js --adresse https://<adresse> --mdp votre-mot-de-passe
   ```

## Données et sécurité

- Seuls les pseudos des élèves passent par le serveur ; ils restent en mémoire et disparaissent à la fin de la partie.
  Aucune donnée d'élève n'est écrite sur le disque ni dans les journaux.
- Le mot de passe professeur n'est jamais dans le dépôt GitHub : il est saisi dans les variables d'environnement de Coolify.
