FROM node:20-alpine

WORKDIR /app

COPY backend/package.json ./

RUN npm install --production

COPY backend/server.js .

EXPOSE 8080

CMD ["npm", "start"]
