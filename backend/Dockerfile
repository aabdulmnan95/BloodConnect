FROM node:22-bookworm-slim

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./

RUN npm ci --omit=dev

COPY server.js ./server.js
COPY database ./database

ENV DATABASE_PATH=/var/data/bloodconnect.db
ENV NODE_ENV=production

EXPOSE 8080

CMD ["npm", "start"]
