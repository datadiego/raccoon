sudo dnf install -y bind-utils whois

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

git clone --depth 1 https://github.com/UnaPibaGeek/ctfr.git /tmp/ctfr && python3 -m pip install --user -r /tmp/ctfr/requirements.txt && install -m 755 /tmp/ctfr/ctfr.py ~/go/bin/ctfr

SUBLIST3R_DIR="$HOME/recon-tools/Sublist3r"
SUBLIST3R_VENV="$HOME/recon-tools/sublist3r-venv"
mkdir -p "$HOME/recon-tools"
if [ ! -d "$SUBLIST3R_DIR" ]; then
  git clone --depth 1 https://github.com/aboul3la/Sublist3r.git "$SUBLIST3R_DIR"
fi
python3 -m venv "$SUBLIST3R_VENV"
"$SUBLIST3R_VENV/bin/pip" install -r "$SUBLIST3R_DIR/requirements.txt"
cat > "$HOME/go/bin/sublist3r" <<EOF
#!/usr/bin/env bash
exec "$SUBLIST3R_VENV/bin/python" "$SUBLIST3R_DIR/sublist3r.py" "\$@"
EOF
chmod +x "$HOME/go/bin/sublist3r"

git clone --depth 1 https://github.com/blechschmidt/massdns.git /tmp/massdns && make -C /tmp/massdns && install -m 755 /tmp/massdns/bin/massdns ~/go/bin/massdns

mkdir -p ~/recon-tools
ANALYTICS_DIR="$HOME/recon-tools/AnalyticsRelationships"
if [ ! -d "$ANALYTICS_DIR" ]; then
  git clone --depth 1 https://github.com/Josue87/AnalyticsRelationships.git "$ANALYTICS_DIR"
fi
(cd "$ANALYTICS_DIR" && go build -ldflags "-s -w")
install -m 755 "$ANALYTICS_DIR/analyticsrelationships" ~/go/bin/analyticsrelationships

git clone --depth 1 https://github.com/six2dez/reconftw ~/reconftw
(cd ~/reconftw && ./install.sh --verbose)

