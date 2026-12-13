FROM node:24-bookworm-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
COPY package.json ./
ENV CYPRESS_INSTALL_BINARY=0
RUN npm install
COPY . .
RUN npm run build
ENV HOST=0.0.0.0
EXPOSE 4173
CMD ["node","server/main.ts"]
