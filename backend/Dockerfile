FROM node:22-slim
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY scripts ./scripts
COPY database ./database
RUN mkdir -p /app/uploads

ENV NODE_ENV=production
EXPOSE 3001
CMD ["node", "src/server.js"]
