# syntax=docker/dockerfile:1
# Frontend Cronella — build Vite e Nginx servindo o estático + proxy reverso para a API.

FROM node:22-alpine AS build
WORKDIR /src
COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY apps/web/ ./
RUN npm run build

FROM nginx:1.27-alpine
COPY infra/nginx/templates/ /etc/nginx/cronella-templates/
COPY infra/nginx/cronella-app.conf infra/nginx/security-headers.conf /etc/nginx/snippets/
COPY infra/nginx/15-cronella-select-config.sh /docker-entrypoint.d/15-cronella-select-config.sh
RUN chmod +x /docker-entrypoint.d/15-cronella-select-config.sh \
    && rm -f /etc/nginx/conf.d/default.conf \
    && mkdir -p /var/www/certbot
COPY --from=build /src/dist /usr/share/nginx/html
ENV DOMAIN=localhost
EXPOSE 80 443
HEALTHCHECK --interval=15s --timeout=5s --start-period=20s --retries=5 \
    CMD wget -qO- http://127.0.0.1/healthz-local >/dev/null || exit 1
