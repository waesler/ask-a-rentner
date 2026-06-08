# Multi-stage Dockerfile for Astro Node.js SSR Deployment
# Stage 1: Build dependencies and compile application
FROM node:20-alpine AS builder
WORKDIR /app

# Copy dependency configs first to optimize layer caching
COPY package.json package-lock.json ./
RUN npm ci

# Copy the rest of the application files
COPY . .

# Set build environment to production and compile
ENV NODE_ENV=production
RUN npm run build

# Stage 2: Runtime image with minimal overhead
FROM node:20-alpine AS runner
WORKDIR /app

# Copy package configurations and built artifacts
COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

# Configure server listener parameters for Docker/Coolify routing
ENV HOST=0.0.0.0
ENV PORT=3000
EXPOSE 3000

# Start Astro's server-side rendered application entry point
CMD ["node", "./dist/server/entry.mjs"]
