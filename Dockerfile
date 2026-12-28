FROM oven/bun:1.4.5-slim
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --production --frozen-lockfile --ignore-scripts
COPY server.ts quote.ts ./
# Use the Bun runtime directly, without the image's Node fallback shim.
ENV NODE_ENV=production PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
USER bun
EXPOSE 8080
CMD ["bun", "server.ts"]
