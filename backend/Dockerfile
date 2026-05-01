FROM node:22-alpine
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src/ ./src/

RUN mkdir -p template-store

EXPOSE 8000
CMD ["node", "src/index.js"]
