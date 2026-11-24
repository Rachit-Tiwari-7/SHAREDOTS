FROM node:22-slim
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/protocol packages/protocol
COPY apps/web-frontend apps/web-frontend
RUN pnpm install --filter @sharedots/web-frontend... --frozen-lockfile=false
RUN pnpm --filter @sharedots/protocol build && pnpm --filter @sharedots/web-frontend build
EXPOSE 3000
CMD ["pnpm", "--filter", "@sharedots/web-frontend", "start"]
