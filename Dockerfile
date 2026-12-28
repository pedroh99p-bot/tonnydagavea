FROM node:24-alpine
RUN apk add --no-cache ffmpeg su-exec
WORKDIR /site
COPY . .
ENV NODE_ENV=production DADOS=/dados PORT=3000
VOLUME /dados
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:3000/saude || exit 1
# o volume nasce do root; acerta o dono e roda sem ser root
CMD ["sh","-c","chown -R node:node /dados && exec su-exec node node painel/server.mjs"]
