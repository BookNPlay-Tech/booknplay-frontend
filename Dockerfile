# Build the Vite app with the Node version required by the project.
FROM node:22-alpine AS build
WORKDIR /app

# Install from the lockfile before copying source to reuse this layer.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# Vite embeds public VITE_ variables into the browser bundle at build time.
ARG VITE_API_BASE_URL
ARG VITE_GOOGLE_CLIENT_ID
RUN npm run build

# Serve only the compiled assets with an unprivileged Nginx process.
FROM nginx:stable-alpine AS runtime
COPY nginx.conf /etc/nginx/nginx.conf
COPY --from=build /app/dist /usr/share/nginx/html
USER nginx
EXPOSE 8080
