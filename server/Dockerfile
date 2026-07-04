FROM node:20-alpine

WORKDIR /app

COPY package.json package-lock.json* ./
COPY server/package.json server/package.json
RUN npm ci --workspace=server --omit=dev

COPY shared ./shared
COPY server/src ./server/src

EXPOSE 8080
CMD ["npx", "tsx", "server/src/index.ts"]
