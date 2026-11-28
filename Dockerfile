FROM oven/bun:1.4

ENV DEBIAN_FRONTEND=noninteractive \
    HOME=/root \
    PATH="/usr/local/go/bin:/root/go/bin:${PATH}"

WORKDIR /app

# Instala Go y todas las herramientas antes de copiar el código de la app para
# aprovechar la caché de capas cuando solo cambia la aplicación.
COPY install/ubuntu.sh /app/install/ubuntu.sh
RUN chmod +x /app/install/ubuntu.sh && /app/install/ubuntu.sh

COPY package.json bun.lock /app/
RUN bun install --frozen-lockfile

COPY db /app/db
COPY src /app/src
COPY wordlist.txt logo.png success.mp3 /app/

RUN mkdir -p /app/data

EXPOSE 3000

CMD ["bun", "run", "start"]
