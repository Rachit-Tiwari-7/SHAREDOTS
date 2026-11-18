FROM node:22-slim
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-workspace.yaml tsconfig.base.json ./
COPY packages/protocol packages/protocol
COPY apps/coordinator apps/coordinator
RUN pnpm install --filter @sharedots/coordinator... --frozen-lockfile=false
RUN pnpm --filter @sharedots/protocol build && pnpm --filter @sharedots/coordinator build
EXPOSE 4000
CMD ["node", "apps/coordinator/dist/index.js"]
