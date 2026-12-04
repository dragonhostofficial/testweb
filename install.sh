#!/usr/bin/env bash
set -euo pipefail
APP_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SERVICE="dragonhost-website"
echo "======================================"
echo "       DRAGONHOST WEBSITE INSTALLER"
echo "======================================"
if [[ $EUID -ne 0 ]]; then echo "Run as root: sudo bash install.sh"; exit 1; fi
apt-get update
apt-get install -y curl ca-certificates gnupg
if ! command -v node >/dev/null || ! node -e "process.exit(Number(process.versions.node.split('.')[0] < 20))"; then
  install -d -m 0755 /etc/apt/keyrings
  curl -fsSL https://deb.nodesource.com/gpgkey/nodesource-repo.gpg.key | gpg --dearmor -o /etc/apt/keyrings/nodesource.gpg
  echo "deb [signed-by=/etc/apt/keyrings/nodesource.gpg] https://deb.nodesource.com/node_20.x nodistro main" > /etc/apt/sources.list.d/nodesource.list
  apt-get update
  apt-get install -y nodejs
fi
echo
read -r -p "Admin email: " ADMIN_EMAIL
while [[ ! "$ADMIN_EMAIL" =~ ^[^@]+@[^@]+\.[^@]+$ ]]; do echo "Enter a valid email."; read -r -p "Admin email: " ADMIN_EMAIL; done
while true; do
  read -r -s -p "Admin password (minimum 12 characters): " ADMIN_PASSWORD; echo
  [[ ${#ADMIN_PASSWORD} -ge 12 ]] && break
  echo "Password must be at least 12 characters."
done
read -r -p "Website port [3000]: " PORT; PORT="${PORT:-3000}"
if ! [[ "$PORT" =~ ^[0-9]+$ ]] || ((PORT<1 || PORT>65535)); then echo "Invalid port."; exit 1; fi
mkdir -p "$APP_DIR/data"
[[ -f "$APP_DIR/data/site.json" ]] || cp "$APP_DIR/data/site.example.json" "$APP_DIR/data/site.json"
cd "$APP_DIR"
npm install --omit=dev
HASH="$(node -e "require('bcryptjs').hash(process.argv[1],12).then(x=>process.stdout.write(x))" "$ADMIN_PASSWORD")"
printf '{"email":%s,"passwordHash":%s}\n' "$(node -p 'JSON.stringify(process.argv[1])' "$ADMIN_EMAIL")" "$(node -p 'JSON.stringify(process.argv[1])' "$HASH")" > "$APP_DIR/data/admin.json"
SECRET="$(openssl rand -hex 48)"
cat > "$APP_DIR/.env" <<EOF
PORT=$PORT
HOST=0.0.0.0
SESSION_SECRET=$SECRET
TRUST_PROXY=1
NODE_ENV=production
MONGO_URL=
EOF
chmod 600 "$APP_DIR/.env" "$APP_DIR/data/admin.json"
cat > /etc/systemd/system/$SERVICE.service <<EOF
[Unit]
Description=DragonHost Website
After=network.target
[Service]
Type=simple
WorkingDirectory=$APP_DIR
EnvironmentFile=$APP_DIR/.env
ExecStart=/usr/bin/node $APP_DIR/server.js
Restart=always
RestartSec=5
User=root
NoNewPrivileges=true
[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now "$SERVICE"
echo
echo "DragonHost installed!"
echo "Website: http://SERVER-IP:$PORT"
echo "Admin:   http://SERVER-IP:$PORT/admin"
echo "Service: systemctl status $SERVICE"
echo "Logs:    journalctl -u $SERVICE -f"
echo "Cloudflare Tunnel: point your tunnel hostname to http://localhost:$PORT"
echo "NOTE: For persistent admin sessions after restarts, configure MONGO_URL in $APP_DIR/.env."
