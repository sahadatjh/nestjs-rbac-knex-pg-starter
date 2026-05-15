# Production Deployment Guide

This document outlines how to deploy the NestJS API in a production environment using Docker.

## Prerequisites
- Docker & Docker Compose installed on your host machine.

## Initial Setup

1. **Environment Variables**
   Copy the `.env.example` file to create your production `.env` file.
   ```bash
   cp .env.example .env
   ```
   **Important:** 
   - Change `JWT_SECRET` to a highly secure random string.
   - You can leave the Database credentials as-is if using the internal Docker network.

2. **Start the Application**
   Run the following command to build the multi-stage Docker image and start the PostgreSQL database alongside the app in detached mode:
   ```bash
   docker-compose up --build -d
   ```
   *Note: The `docker-compose.yml` maps internal container ports to different host ports to avoid conflicts with your local setup:*
   - App: `http://localhost:3001`
   - Postgres: `localhost:5433`

3. **Run Migrations & Seeds**
   Once the containers are up and running, execute the database migrations and seeders *inside* the app container:
   ```bash
   docker-compose exec app npm run migrate:latest
   docker-compose exec app npm run db:seed
   ```

## Checking Logs
To view the application logs, including the new request logging middleware:
```bash
docker-compose logs -f app
```

## Security Built-in
- **Helmet**: Secures HTTP headers.
- **Throttler**: Limits requests to 100 per minute per IP.
- **Zod Validation**: Ensures the application crashes immediately on startup if environment variables are missing or incorrectly formatted.
- **Graceful Shutdown**: Connections are drained properly when the Docker container receives a SIGTERM signal.
