# DragonHost Website

A responsive black/orange DragonHost website with editable VPS, Minecraft and Discord Bot Hosting plans, About, Contact, FAQ and a protected admin dashboard.

## Install (Ubuntu 22.04/24.04)
```bash
unzip dragonhost_website.zip
cd dragonhost_website
sudo bash install.sh
```
Installer asks for admin email, a password (12+ characters), and port (default 3000).

## URLs
- Website: `http://SERVER-IP:3000`
- Admin: `http://SERVER-IP:3000/admin`

## Service commands
```bash
systemctl status dragonhost-website
systemctl restart dragonhost-website
systemctl stop dragonhost-website
journalctl -u dragonhost-website -f
```

## Cloudflare
Cloudflare Tunnel public hostname service:
- Type: HTTP
- URL: `http://localhost:3000` (or your selected port)

For a named tunnel, run `cloudflared tunnel create dragonhost`, configure the hostname and service URL in the tunnel config, then run the tunnel as a systemd service. Do not expose the admin page over plain public HTTP; use Cloudflare HTTPS and enable Cloudflare Access if available. The app is reverse-proxy aware (`TRUST_PROXY=1`).

## Admin customization
Open `/admin`, sign in, and edit the JSON settings. You can change:
- Brand, hero title, subtitle and badge
- Theme colors
- Discord invite and contact email
- About Us and mission text
- Homepage stats
- VPS, Minecraft and Bot Hosting plans, pricing, descriptions and specs
- FAQs and footer text

Changes are published immediately when saved. Back up `data/site.json` before major edits.

## Production session storage
By default sessions are stored in memory and will be cleared when Node restarts. For persistent sessions, set `MONGO_URL` in `.env` to a MongoDB connection string, then restart:
```bash
systemctl restart dragonhost-website
```
Never share `.env`, `data/admin.json`, or your admin password.
