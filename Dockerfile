FROM oven/bun:1.4.5-slim
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile --ignore-scripts
COPY server.ts quote.ts ./
USER bun
EXPOSE 8080
CMD ["bun", "server.ts"]
