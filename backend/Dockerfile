FROM node:22-bookworm-slim

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --omit=dev

COPY server.js ./server.js
COPY database ./database

ENV NODE_ENV=production

EXPOSE 8080

CMD ["npm", "start"]
