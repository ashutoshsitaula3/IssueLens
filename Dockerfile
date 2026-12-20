FROM node:22-alpine
WORKDIR /app
COPY package.json server.js ./
COPY worker worker
COPY ml/*.json ml/
COPY web web
USER node
ENV HOST=0.0.0.0 PORT=3000
EXPOSE 3000
CMD ["node","server.js"]
