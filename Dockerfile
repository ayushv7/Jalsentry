# Multi-Stage Production Dockerfile for JalSentry Platform
# Stage 1: Build Frontend
FROM node:24-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: Build Server
FROM node:24-alpine AS server-builder
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci
COPY server/ ./
RUN npm run build

# Stage 3: Production Runtime
FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5000

# Install production dependencies for server
COPY server/package*.json ./
RUN npm ci --only=production

# Copy built server and client artifacts
COPY --from=server-builder /app/server/dist ./dist
COPY --from=client-builder /app/client/dist ../client/dist

# Expose port 5000
EXPOSE 5000

# Start JalSentry Unified Server
CMD ["node", "dist/index.js"]

