FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --omit=dev

COPY server.js ./server.js
COPY database ./database

ENV DATABASE_PATH=/var/data/bloodconnect.db
ENV NODE_ENV=production

EXPOSE 8080

CMD ["npm", "start"]
