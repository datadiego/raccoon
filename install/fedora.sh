sudo dnf install -y bind-utils whois

go install github.com/mmarting/resolvalid@latest

go install github.com/glebarez/cero@latest

go install -v github.com/projectdiscovery/shuffledns/cmd/shuffledns@latest

go install github.com/projectdiscovery/katana/cmd/katana@latest

go install github.com/lc/gau/v2/cmd/gau@latest

go install github.com/tomnomnom/unfurl@latest

go install github.com/projectdiscovery/alterx/cmd/alterx@latest

go install github.com/projectdiscovery/dnsx/cmd/dnsx@latest

go install github.com/projectdiscovery/httpx/cmd/httpx@latest

go install github.com/az7rb/crt.sh/v3@latest

git clone --depth 1 https://github.com/UnaPibaGeek/ctfr.git /tmp/ctfr && python3 -m pip install --user -r /tmp/ctfr/requirements.txt && install -m 755 /tmp/ctfr/ctfr.py ~/go/bin/ctfr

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

