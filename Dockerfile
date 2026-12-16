# Frontend Angular servido por nginx. nginx además reenvía /api/** y /gateway/**
# al API Manager (biblioteca-gateway), así el front y la API comparten origen.
FROM node:22-alpine AS build
WORKDIR /app
# Sin preguntas interactivas de la CLI (analytics) y build no interactivo.
ENV NG_CLI_ANALYTICS=false CI=true
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build:prod

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/biblioteca/browser /usr/share/nginx/html
EXPOSE 80
