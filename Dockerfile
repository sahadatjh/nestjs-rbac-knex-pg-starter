# Production multi-stage Dockerfile
# Stage 1: Build
FROM node:22-alpine AS builder

WORKDIR /usr/src/app

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Stage 2: Production
FROM node:22-alpine

WORKDIR /usr/src/app

ENV NODE_ENV=production

# Copy only production dependencies and built files
COPY package*.json ./
RUN npm ci --only=production

COPY --from=builder /usr/src/app/dist ./dist

# We expose the default port inside the container
EXPOSE 3000

# Start the application
CMD ["node", "dist/main"]
