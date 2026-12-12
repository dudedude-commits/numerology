# Продакшн-образ сайта «Зеркало» (Next.js 16 из web/ + движок из engine/).
# Собирается из КОРНЯ репозитория: docker build -t numerology-web .

FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# 1. Движок: зависимости -> исходники -> сборка (engine/dist)
COPY engine/package.json engine/package-lock.json engine/
RUN cd engine && npm ci
COPY engine engine
RUN cd engine && npm run build && npm prune --omit=dev

# 2. Сайт: зависимости (движок подключён как file:../engine) -> сборка
COPY web/package.json web/package-lock.json web/
RUN cd web && npm ci
COPY web web
# Переменные NEXT_PUBLIC_* Next вшивает при сборке, поэтому они передаются как build-args
ARG NEXT_PUBLIC_SITE_URL=https://zerkaloneba.com
ARG NEXT_PUBLIC_LIVE_LANGS=ru,kk,en
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL \
    NEXT_PUBLIC_LIVE_LANGS=$NEXT_PUBLIC_LIVE_LANGS
RUN cd web && npm run build && npm prune --omit=dev && rm -rf .next/cache .data


FROM node:22-alpine
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
WORKDIR /app/web

# Полные папки engine и web: node_modules/@numerology/engine — ссылка на ../engine,
# а движок читает свои данные (эфемериды, база городов) с диска во время работы.
COPY --from=build --chown=node:node /app/engine /app/engine
COPY --from=build --chown=node:node /app/web /app/web

# Заказы пишутся в web/.data/orders — сюда монтируется постоянный том
RUN mkdir -p /app/web/.data/orders && chown -R node:node /app/web/.data
VOLUME ["/app/web/.data"]

USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["npx", "next", "start"]
