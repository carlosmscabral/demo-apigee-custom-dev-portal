# Stage 1: Build
FROM node:18-alpine as builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Build with production mode
RUN npm run build

# Stage 2: Serve
FROM nginx:alpine
# Copy build artifacts
COPY --from=builder /app/dist /usr/share/nginx/html
# Copy custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf
# Cloud Run requires port 8080
EXPOSE 8080
CMD ["nginx", "-g", "daemon off;"]
