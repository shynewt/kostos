FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# no git in the image, so the version shown in the app comes from this build arg
ARG PUBLIC_APP_VERSION
ENV PUBLIC_APP_VERSION=$PUBLIC_APP_VERSION
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=builder /app/build ./build
COPY --from=builder /app/scripts/serve.js ./scripts/serve.js
COPY --from=builder /app/scripts/cache-control.js ./scripts/cache-control.js
COPY --from=builder /app/scripts/relay.js ./scripts/relay.js
COPY --from=builder /app/src/lib/sync/relay-protocol.js ./src/lib/sync/relay-protocol.js
COPY --from=builder /app/src/lib/sync/room-access.js ./src/lib/sync/room-access.js
ENV KOSTOS_DATA_DIR=/data
VOLUME /data
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
	CMD wget -qO- http://127.0.0.1:${PORT:-8080}/healthz || exit 1
CMD ["node", "scripts/serve.js"]
