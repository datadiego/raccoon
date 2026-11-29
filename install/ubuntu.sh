#!/usr/bin/env bash
set -euo pipefail

# En Docker se ejecuta como root; en una Ubuntu de escritorio se usa sudo.
run_sudo() {
  if [ "$(id -u)" -eq 0 ]; then
    "$@"
  else
    sudo "$@"
  fi
}

run_sudo apt-get update
run_sudo apt-get install -y build-essential curl dnsutils git make python3 python3-pip python3-venv whois

ARCH="$(dpkg --print-architecture)"
case "$ARCH" in
  amd64) GO_ARCH="amd64" ;;
  arm64) GO_ARCH="arm64" ;;
  i386) GO_ARCH="386" ;;
  *)
    echo "Arquitectura Ubuntu no soportada: $ARCH" >&2
    exit 1
    ;;
esac

GO_VERSION="$(curl -fsSL 'https://go.dev/VERSION?m=text' | head -n 1)"
GO_TARBALL="${GO_VERSION}.linux-${GO_ARCH}.tar.gz"
curl -fsSL "https://go.dev/dl/${GO_TARBALL}" -o "/tmp/${GO_TARBALL}"
run_sudo rm -rf /usr/local/go
run_sudo tar -C /usr/local -xzf "/tmp/${GO_TARBALL}"
rm -f "/tmp/${GO_TARBALL}"

export PATH="/usr/local/go/bin:${HOME}/go/bin:${PATH}"
mkdir -p "${HOME}/go/bin" "${HOME}/recon-tools"

PROFILE_LINE='export PATH="/usr/local/go/bin:$HOME/go/bin:$PATH"'
if ! grep -Fq "$PROFILE_LINE" "${HOME}/.profile" 2>/dev/null; then
  printf '\n%s\n' "$PROFILE_LINE" >> "${HOME}/.profile"
fi

echo "Go instalado: $(go version)"
echo "PATH actualizado en ~/.profile; abre una sesión nueva o ejecuta: source ~/.profile"

go install github.com/mmarting/resolvalid@latest

go install github.com/glebarez/cero@latest

go install -v github.com/projectdiscovery/shuffledns/cmd/shuffledns@latest

go install -v github.com/projectdiscovery/subfinder/v2/cmd/subfinder@latest

go install github.com/tomnomnom/assetfinder@latest

go install github.com/projectdiscovery/katana/cmd/katana@latest

go install github.com/lc/gau/v2/cmd/gau@latest

go install github.com/sensepost/gowitness@latest

go install github.com/tomnomnom/unfurl@latest

go install github.com/projectdiscovery/alterx/cmd/alterx@latest

go install github.com/projectdiscovery/dnsx/cmd/dnsx@latest

go install github.com/projectdiscovery/httpx/cmd/httpx@latest

go install github.com/az7rb/crt.sh/v3@latest

CTFR_DIR="${HOME}/recon-tools/ctfr"
CTFR_VENV="${HOME}/recon-tools/ctfr-venv"
if [ ! -d "$CTFR_DIR" ]; then
  git clone --depth 1 https://github.com/UnaPibaGeek/ctfr.git "$CTFR_DIR"
fi
python3 -m venv "$CTFR_VENV"
"$CTFR_VENV/bin/pip" install -r "$CTFR_DIR/requirements.txt"
cat > "${HOME}/go/bin/ctfr" <<EOF
#!/usr/bin/env bash
exec "$CTFR_VENV/bin/python" "$CTFR_DIR/ctfr.py" "\$@"
EOF
chmod +x "${HOME}/go/bin/ctfr"

SUBLIST3R_DIR="${HOME}/recon-tools/Sublist3r"
SUBLIST3R_VENV="${HOME}/recon-tools/sublist3r-venv"
if [ ! -d "$SUBLIST3R_DIR" ]; then
  git clone --depth 1 https://github.com/aboul3la/Sublist3r.git "$SUBLIST3R_DIR"
fi
python3 -m venv "$SUBLIST3R_VENV"
"$SUBLIST3R_VENV/bin/pip" install -r "$SUBLIST3R_DIR/requirements.txt"
cat > "${HOME}/go/bin/sublist3r" <<EOF
#!/usr/bin/env bash
exec "$SUBLIST3R_VENV/bin/python" "$SUBLIST3R_DIR/sublist3r.py" "\$@"
EOF
chmod +x "${HOME}/go/bin/sublist3r"

MASSDNS_DIR="${HOME}/recon-tools/massdns"
if [ ! -d "$MASSDNS_DIR" ]; then
  git clone --depth 1 https://github.com/blechschmidt/massdns.git "$MASSDNS_DIR"
fi
make -C "$MASSDNS_DIR"
install -m 755 "$MASSDNS_DIR/bin/massdns" "${HOME}/go/bin/massdns"

ANALYTICS_DIR="${HOME}/recon-tools/AnalyticsRelationships"
if [ ! -d "$ANALYTICS_DIR" ]; then
  git clone --depth 1 https://github.com/Josue87/AnalyticsRelationships.git "$ANALYTICS_DIR"
fi
(cd "$ANALYTICS_DIR" && go build -ldflags "-s -w")
install -m 755 "$ANALYTICS_DIR/analyticsrelationships" "${HOME}/go/bin/analyticsrelationships"

if [ ! -d "${HOME}/reconftw" ]; then
  git clone --depth 1 https://github.com/six2dez/reconftw "${HOME}/reconftw"
fi
(cd "${HOME}/reconftw" && ./install.sh --verbose)
