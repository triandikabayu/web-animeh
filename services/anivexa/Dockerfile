FROM node:20-bookworm-slim

WORKDIR /app

ENV PORT=4000

COPY package.json package-lock.json ./
RUN npm install --omit=dev

COPY . .

EXPOSE 4000

CMD ["node", "server.js"]
