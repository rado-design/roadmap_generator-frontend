# Étape de construction
FROM node:22-alpine AS builder

WORKDIR /app

# Copier les fichiers de dépendances
COPY package*.json ./

# Installation des dépendances
RUN npm install

# Copier les autres fichiers nécessaires
COPY . .

# Vite fige les VITE_* dans le JS à la compilation. On compile donc avec un placeholder,
# remplacé au démarrage du conteneur par la vraie valeur (variable d'environnement du conteneur).
ENV VITE_API_BASE_URL=__VITE_API_BASE_URL__

# Construction de l'application
RUN npm run build

# Étape de production
FROM node:22-alpine

WORKDIR /app

RUN npm install -g serve

# Build intact (avec placeholder) : l'entrypoint en fait une copie `dist` à chaque démarrage.
COPY --from=builder /app/dist ./dist-src

COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN sed -i 's/\r$//' /docker-entrypoint.sh && chmod +x /docker-entrypoint.sh

# Port par défaut (surchargé par $PORT si la plateforme le fournit)
EXPOSE 3000

ENTRYPOINT ["/docker-entrypoint.sh"]
