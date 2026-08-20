# Builds one image containing both halves of the app: the Angular production
# bundle is baked into the Spring Boot jar's static resources, so the SPA and the
# API are served from a single origin on a single (free-tier) service.
#
# Build locally with:  docker build -t ecommerce .
# Run locally with:    docker run -p 8080:8080 --env-file .env ecommerce

# ---- Stage 1: build the Angular SPA -----------------------------------------
# Angular 14 supports Node 14/16/18; do not bump this without upgrading Angular.
FROM node:18-alpine AS frontend

WORKDIR /frontend

# Copy manifests first so the dependency layer is cached across source changes.
COPY 03-frontend/angular-ecommerce/package.json 03-frontend/angular-ecommerce/package-lock.json ./
RUN npm ci

COPY 03-frontend/angular-ecommerce/ ./
# The "production" configuration swaps in environment.prod.ts, whose apiUrl is
# the relative "/api" that same-origin serving depends on.
RUN npx ng build --configuration production


# ---- Stage 2: build the Spring Boot jar -------------------------------------
FROM maven:3.9-eclipse-temurin-21 AS backend

WORKDIR /backend

COPY backend/pom.xml ./
RUN mvn -B -e dependency:go-offline

COPY backend/src ./src
# Dropping the SPA here makes Spring Boot serve it; SpaWebConfig forwards
# client-side routes to index.html.
COPY --from=frontend /frontend/dist/angular-ecommerce/ ./src/main/resources/static/

RUN mvn -B -DskipTests package


# ---- Stage 3: runtime -------------------------------------------------------
FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

# Run unprivileged.
RUN addgroup -S spring && adduser -S -G spring spring

COPY --from=backend /backend/target/*.jar app.jar
RUN chown spring:spring app.jar
USER spring

# Documentation only -- the app binds to $PORT, which Render injects.
EXPOSE 8080

# MaxRAMPercentage keeps the JVM inside the free tier's small memory ceiling
# instead of sizing the heap against the host's total RAM.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75.0", "-jar", "/app/app.jar"]
