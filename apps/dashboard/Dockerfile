FROM node:22-slim
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/protocol packages/protocol
COPY apps/dashboard apps/dashboard
RUN pnpm install --filter @sharedots/dashboard... --frozen-lockfile=false
RUN pnpm --filter @sharedots/protocol build && pnpm --filter @sharedots/dashboard build
EXPOSE 3000
CMD ["pnpm", "--filter", "@sharedots/dashboard", "start"]
