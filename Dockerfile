FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
ENV NEXT_TELEMETRY_DISABLED=1 NODE_OPTIONS=--max-old-space-size=1536
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:20-bookworm-slim
ENV NODE_ENV=production PORT=3000 UPLOAD_DIR=/data/uploads BACKUP_DIR=/data/backups
WORKDIR /app
COPY --from=build /app ./
RUN mkdir -p /data/uploads /data/backups && chown -R node:node /data /app/.next
USER node
EXPOSE 3000
CMD ["npm", "start"]
