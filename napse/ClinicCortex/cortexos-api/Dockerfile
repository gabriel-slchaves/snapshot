# syntax=docker/dockerfile:1.6

FROM node:22-alpine AS dev
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
RUN node --input-type=module -e "import argon2 from 'argon2'; const hash = await argon2.hash('container-smoke', { type: argon2.argon2id }); if (!(await argon2.verify(hash, 'container-smoke'))) process.exit(1); console.log('argon2-alpine-ok');"
COPY cortexos-api ./cortexos-api
EXPOSE 3002
CMD ["node", "./node_modules/tsx/dist/cli.mjs", "--tsconfig", "cortexos-api/tsconfig.json", "cortexos-api/src/main.ts"]

FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
RUN node --input-type=module -e "import argon2 from 'argon2'; const hash = await argon2.hash('container-smoke', { type: argon2.argon2id }); if (!(await argon2.verify(hash, 'container-smoke'))) process.exit(1); console.log('argon2-build-ok');"
COPY cortexos-api ./cortexos-api
RUN pnpm cortexos:build

FROM node:22-alpine AS runtime
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --prod --frozen-lockfile
RUN node --input-type=module -e "import argon2 from 'argon2'; const hash = await argon2.hash('container-smoke', { type: argon2.argon2id }); if (!(await argon2.verify(hash, 'container-smoke'))) process.exit(1); console.log('argon2-runtime-ok');"
COPY --from=build /app/cortexos-api/dist ./cortexos-api/dist
COPY --from=build /app/cortexos-api/sql ./cortexos-api/sql
EXPOSE 3002
CMD ["pnpm", "cortexos:start"]
