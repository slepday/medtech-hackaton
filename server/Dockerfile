FROM node:24-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev || npm install --omit=dev

COPY src ./src
COPY web ./web

ENV PORT=8787
EXPOSE 8787

CMD ["node", "src/index.mjs"]
