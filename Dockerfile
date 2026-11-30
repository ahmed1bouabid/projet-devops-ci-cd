# Dockerfile multi-stage de l'API Gestion des tâches
# La version de Node est un argument : le même fichier sert pour Node 22, 24 et 26
ARG NODE_VERSION=24

# ---------- Étape 1 : dépendances de production ----------
FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
COPY package*.json ./
# npm ci installe exactement les versions du package-lock.json
RUN npm ci --omit=dev

# ---------- Étape 2 : tests unitaires ----------
FROM node:${NODE_VERSION}-alpine AS test
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY src ./src
COPY public ./public
COPY tests ./tests
# Si un test échoue, la construction de l'image s'arrête ici
RUN npm test

# ---------- Étape 3 : image finale (légère) ----------
FROM node:${NODE_VERSION}-alpine AS runtime
ARG APP_VERSION=dev
ARG GIT_COMMIT=local
LABEL org.opencontainers.image.title="gestion-taches-api" \
      org.opencontainers.image.version="${APP_VERSION}" \
      org.opencontainers.image.revision="${GIT_COMMIT}"
ENV NODE_ENV=production \
    PORT=3000 \
    APP_VERSION=${APP_VERSION} \
    GIT_COMMIT=${GIT_COMMIT}
WORKDIR /app
# On copie seulement les dépendances de production et le code (pas les tests)
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY public ./public
# L'application ne tourne pas en root
USER node
EXPOSE 3000
# Docker vérifie lui même que l'application répond (wget existe dans alpine, pas curl)
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1
CMD ["node", "src/server.js"]
