FROM node:22-slim
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY apps/web-backend apps/web-backend
RUN pnpm install --filter @sharedots/web-backend... --frozen-lockfile=false
RUN pnpm --filter @sharedots/web-backend build
EXPOSE 8000
CMD ["node", "apps/web-backend/dist/index.js"]
