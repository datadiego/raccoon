go install github.com/mmarting/resolvalid@latest

go install github.com/glebarez/cero@latest

go install -v github.com/projectdiscovery/shuffledns/cmd/shuffledns@latest

git clone --depth 1 https://github.com/blechschmidt/massdns.git /tmp/massdns && make -C /tmp/massdns && install -m 755 /tmp/massdns/bin/massdns ~/go/bin/massdns

git clone https://github.com/Josue87/AnalyticsRelationships.git
cd AnalyticsRelationships/
go build -ldflags "-s -w"
install -m 755 analyticsrelationships ~/go/bin/analyticsrelationships
cd -

