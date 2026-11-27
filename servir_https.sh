#!/usr/bin/env bash
# HTTPS local no Ubuntu 24.04 para instalar a PWA no iPhone.
# CA em http://IP:8000/carga-certa-ca.crt e app em https://IP:8443/index.html
set -euo pipefail
cd "$(dirname "$0")"
if ! command -v mkcert >/dev/null; then
  sudo apt-get update
  sudo apt-get install -y mkcert libnss3-tools
fi
mkcert -install
IP="$(hostname -I | awk '{print $1}')"
mkdir -p .cert
mkcert -cert-file .cert/cert.pem -key-file .cert/key.pem "$IP" localhost 127.0.0.1
CAROOT="$(mkcert -CAROOT)"
cp "$CAROOT/rootCA.pem" app/carga-certa-ca.crt
if command -v ufw >/dev/null && sudo ufw status | grep -q 'Status: active'; then
  sudo ufw allow 8443/tcp
  sudo ufw allow 8000/tcp
fi
echo "CA:  http://${IP}:8000/carga-certa-ca.crt"
echo "App: https://${IP}:8443/index.html"
python3 servir_https.py "$IP"
