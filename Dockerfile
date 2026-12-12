# Loop & Logic: one small image, no build step (Node 22.18+ runs the TypeScript directly).
# docker build -t loop-logic . && docker run --env-file .env -p 8787:8787 loop-logic
FROM node:22.18-alpine AS base
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8787
# No runtime dependencies; copy only what the server reads.
COPY package.json package-lock.json ./
COPY src ./src
COPY web ./web
COPY content-kit ./content-kit
COPY pilot/tests ./pilot/tests
COPY server.cjs ./
# Optional: data/embeddings/sections.json and data/bkt-params.json, when built (git-ignored).
COPY data ./data
USER node
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:8787/api/health >/dev/null || exit 1
CMD ["node", "src/server/index.ts"]
