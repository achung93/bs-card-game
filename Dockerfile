FROM node:20-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY src/types.ts ./src/types.ts
COPY src/gameLogic.ts ./src/gameLogic.ts
COPY server ./server
RUN npm install tsx
ENV PORT=8080
EXPOSE 8080
CMD ["npx", "tsx", "server/index.ts"]
