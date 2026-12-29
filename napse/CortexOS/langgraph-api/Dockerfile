FROM node:24-slim AS deps

WORKDIR /app

COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

FROM node:24-slim AS build

WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY package.json tsconfig.json ./
COPY src ./src
COPY tests ./tests
COPY langgraph.json ./
RUN npm run build
RUN npm test

FROM node:24-slim AS runtime

ENV NODE_ENV=production

WORKDIR /app

COPY package.json package-lock.json* ./
RUN if [ -f package-lock.json ]; then npm ci --omit=dev; else npm install --omit=dev; fi
COPY langgraph.json ./
COPY --from=build /app/dist ./dist

EXPOSE 8000

CMD ["node", "dist/server.js"]
