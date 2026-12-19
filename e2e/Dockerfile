FROM node:24-bookworm-slim
WORKDIR /game
ENV PLAYWRIGHT_BROWSERS_PATH=/opt/playwright
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN npm install --global "$(node -p 'require("./package.json").packageManager')" \
    && pnpm install --frozen-lockfile \
    && pnpm exec playwright install --with-deps --only-shell chromium \
    && mkdir test-results && chown node:node test-results
COPY playwright.config.ts ./
COPY e2e/ ./e2e/
COPY dist/ ./dist/
RUN chown node:node /game
USER node
CMD ["./node_modules/.bin/playwright", "test"]
