# Image du serveur Robot Rush, construite par Coolify.
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

# Dépendances d'abord : couche mise en cache tant que package*.json ne change pas.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY server ./server
COPY public ./public
COPY seed ./seed
# Consigne et fichier exemple de l'onglet « Créer avec une IA » (servis sur /ia/…).
COPY outils-salle/MODELE-QUESTIONS-IA.md outils-salle/exemple-questions-robot-rush.json ./outils-salle/

EXPOSE 3000
# Contrôle de santé (utilisé par Coolify, hôte 127.0.0.1).
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:${PORT:-3000}/sante || exit 1
CMD ["node", "server/index.js"]
