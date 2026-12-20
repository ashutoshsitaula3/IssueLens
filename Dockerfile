FROM node:22-alpine
WORKDIR /app
COPY package.json server.js database.js ./
COPY worker worker
COPY drizzle drizzle
RUN mkdir -p /data && chown node:node /data
ENV DATABASE_PATH=/data/reviews.sqlite
COPY ml/*.json ml/
COPY web web
USER node
ENV HOST=0.0.0.0 PORT=3000
EXPOSE 3000
CMD ["node","server.js"]
