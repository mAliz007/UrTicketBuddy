# syntax=docker/dockerfile:1
FROM node:22-alpine AS builder
RUN apk add --no-cache libc6-compat python3 make g++
RUN corepack enable && corepack prepare pnpm@12.21.0 --activate
WORKDIR /app
COPY pnpm-lock.yaml package.json pnpm-workspace.yaml turbo.json ./
COPY packages/ ./packages/
COPY apps/api/package.json ./apps/api/
COPY apps/realtime/package.json ./apps/realtime/
COPY apps/worker/package.json ./apps/worker/
COPY apps/tester/package.json ./apps/tester/
COPY apps/web/ ./apps/web/
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
  pnpm install --frozen-lockfile
ARG VITE_API_BASE_URL=/api/v1
ARG VITE_REALTIME_URL=
ARG VITE_PAYMENT_PROVIDER=fake
ARG VITE_GOOGLE_MAPS_KEY=
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_REALTIME_URL=${VITE_REALTIME_URL}
ENV VITE_PAYMENT_PROVIDER=${VITE_PAYMENT_PROVIDER}
ENV VITE_GOOGLE_MAPS_KEY=${VITE_GOOGLE_MAPS_KEY}
RUN pnpm --filter @urticketbuddy/web... build

FROM nginx:alpine AS runner
COPY --from=builder /app/apps/web/dist /usr/share/nginx/html
RUN printf '%s\n' \
  'server {' \
  '  listen 80;' \
  '  root /usr/share/nginx/html;' \
  '  index index.html;' \
  '  location /assets/ {' \
  '    add_header Cache-Control "public, max-age=31536000, immutable";' \
  '    try_files $uri =404;' \
  '  }' \
  '  location = /index.html {' \
  '    add_header Cache-Control "no-cache, no-store, must-revalidate";' \
  '  }' \
  '  location / {' \
  '    add_header Cache-Control "no-cache, no-store, must-revalidate";' \
  '    try_files $uri $uri/ /index.html;' \
  '  }' \
  '}' > /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
