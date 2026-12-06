# Deploy no Easy Panel: a imagem é construída a partir deste Dockerfile (sem docker-compose).
FROM node:lts-alpine

WORKDIR /app

# Dependências primeiro (cache de layer). Inclui devDependencies: o Tailwind roda no build abaixo.
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .

# CSS gerado dentro da imagem: nunca depende de public/css/style.css commitado.
RUN npx tailwindcss -i src/input.css -o public/css/style.css --minify \
 && npm prune --omit=dev

ENV NODE_ENV=production
ENV TZ=America/Sao_Paulo
# O Easy Panel injeta PORT; o app usa process.env.PORT || 3000.
ENV PORT=3000
EXPOSE 3000

USER node
CMD ["node", "app.js"]
