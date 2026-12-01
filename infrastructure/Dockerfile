FROM node:24.22.1-alpine AS deps
# better-sqlite3 13 ships Node-API prebuilds including linuxmusl-x64, and that
# prebuilt file is what loads: npm 11 skips its `node-gyp rebuild` install
# script (it warns that the script isn't in allowScripts). The toolchain is a
# fallback for a later npm or lockfile that does run it.
RUN apk add --no-cache python3 make g++
WORKDIR /app
COPY package.json package-lock.json .npmrc tsconfig.base.json ./
COPY shared/package.json ./shared/
COPY server/package.json ./server/
COPY web/package.json ./web/
RUN npm ci -w @wicket/server --include-workspace-root

FROM deps AS builder
COPY shared ./shared
COPY server ./server
RUN npx tsc -b server

FROM node:24.22.1-alpine AS proddeps
RUN apk add --no-cache python3 make g++
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
COPY shared/package.json ./shared/
COPY server/package.json ./server/
COPY web/package.json ./web/
RUN npm ci --omit=dev -w @wicket/server --include-workspace-root \
 && mkdir -p shared/node_modules server/node_modules
# Drop native build intermediates and the prebuilds for operating systems this
# image can never be. A BLACKLIST of foreign platforms on purpose:
# better-sqlite3 ships prebuilds as FILES (`prebuilds/linuxmusl-x64.node`), and
# a whitelist of names would delete all of them.
RUN cd node_modules \
 && find . -name '*.o' -delete \
 && find . -type d -name obj.target -prune -exec rm -rf {} + \
 && rm -rf better-sqlite3/deps better-sqlite3/src \
 && find . -type d -name prebuilds -exec sh -c \
      'rm -f "$1"/darwin-*.node "$1"/win32-*.node "$1"/android-*.node' _ {} \;

FROM node:24.22.1-alpine AS prod
LABEL org.opencontainers.image.title="wicket" \
      org.opencontainers.image.description="Wicket API: one queue for every app's LLM calls"
WORKDIR /app
COPY --from=proddeps /app/node_modules ./node_modules
COPY --from=proddeps /app/shared/node_modules ./shared/node_modules
COPY --from=proddeps /app/server/node_modules ./server/node_modules
COPY package.json ./
COPY shared/package.json ./shared/
COPY --from=builder /app/shared/dist ./shared/dist
COPY server/package.json ./server/
COPY --from=builder /app/server/dist ./server/dist
COPY server/vendor ./server/vendor
RUN find ./server/dist ./shared/dist \( -name '*.test.js' -o -name '*.test.js.map' -o -name '*.test.d.ts' \) -delete \
 && rm -rf ./server/dist/testing
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8808 \
    WICKET_DB=/data/wicket.sqlite
VOLUME /data
EXPOSE 8808
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD wget -qO- "http://127.0.0.1:${PORT}/v1/health" || exit 1
CMD ["node", "server/dist/server.js"]
