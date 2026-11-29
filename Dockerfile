FROM golang:1.24 AS golang

FROM oven/bun:1.4

ENV DEBIAN_FRONTEND=noninteractive \
    HOME=/root \
    PATH="/usr/local/go/bin:/root/go/bin:${PATH}"

WORKDIR /app

# La imagen solo trae Go y las dependencias base. Cada herramienta se instala
# desde /configuración, pulsando en el módulo que se quiera instalar.
COPY --from=golang /usr/local/go /usr/local/go
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       build-essential ca-certificates git make python3 python3-pip python3-venv \
    && mkdir -p /app/data /root/go/bin /root/recon-tools \
    && rm -rf /var/lib/apt/lists/*

COPY package.json bun.lock /app/
RUN bun install --frozen-lockfile

COPY db /app/db
COPY src /app/src
COPY wordlist.txt logo.png logo-minimal.png success.mp3 /app/

EXPOSE 3000

CMD ["bun", "run", "start"]
