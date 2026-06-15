FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY tsconfig.json prisma.config.ts ./
COPY prisma ./prisma
COPY lib ./lib
COPY src ./src

EXPOSE 3000

CMD ["sh", "-c", "npm run prisma:generate && npm run db:push && npm run dev"]