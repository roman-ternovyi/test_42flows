# Stage 1: Dependencies
FROM node:22-slim AS deps
WORKDIR /app
COPY package*.json ./
RUN npm config set fetch-retry-maxtimeout 600000 \
    && npm config set fetch-retry-mintimeout 10000 \
    && npm ci --only=production

# Stage 2: Build
FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm config set fetch-retry-maxtimeout 600000 \
    && npm config set fetch-retry-mintimeout 10000 \
    && npm ci
COPY tsconfig.json ./
COPY prisma ./prisma/
COPY src ./src/
RUN npm run db:generate
RUN npm run build

# Stage 3: Runtime
FROM node:22-slim AS runtime
WORKDIR /app

# Install OpenSSL for Prisma if needed (slim images usually have it, but good to ensure)
RUN apt-get update -y && apt-get install -y openssl ca-certificates && rm -rf /var/lib/apt/lists/*

# Install only production dependencies
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY prisma ./prisma/
COPY package*.json ./

# Give node user permissions
RUN chown -R node:node /app

# Create non-root user (Debian/slim has 'node' user by default with uid 1000)
USER node

ENV NODE_ENV=production
EXPOSE 3000

# Run migration deploy and start server
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
