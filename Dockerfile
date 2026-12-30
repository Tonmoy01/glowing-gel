FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG PUBLIC_API_BASE_URL=https://api.glowinggel.tech
ARG PUBLIC_ORDER_URL=https://api.glowinggel.tech/api/orders
ARG PUBLIC_META_PIXEL_ID=
ARG PUBLIC_TIKTOK_PIXEL_ID=

ENV PUBLIC_API_BASE_URL=${PUBLIC_API_BASE_URL}
ENV PUBLIC_ORDER_URL=${PUBLIC_ORDER_URL}
ENV PUBLIC_META_PIXEL_ID=${PUBLIC_META_PIXEL_ID}
ENV PUBLIC_TIKTOK_PIXEL_ID=${PUBLIC_TIKTOK_PIXEL_ID}

RUN npm run build

FROM nginx:stable-alpine

COPY --from=build /app/dist/ /usr/share/nginx/html/
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1/_health || exit 1
