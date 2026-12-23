#!/usr/bin/env bash
# Jalankan di VPS Ubuntu/Debian sebagai root, dari folder tiktok-uploader. Buat .env di folder ini LEBIH DULU (cp .env.example .env).
set -euo pipefail
[ -f .env ] || { echo "Buat .env dulu: cp .env.example .env lalu isi BUFFER_API_KEY dan SHEET_URL"; exit 1; }
apt-get update -y && apt-get install -y ffmpeg curl
command -v node >/dev/null || { curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt-get install -y nodejs; }
id tiktok >/dev/null 2>&1 || useradd -r -m -s /usr/sbin/nologin tiktok
mkdir -p /opt/tiktok-uploader && cp -r . /opt/tiktok-uploader/
chown -R tiktok:tiktok /opt/tiktok-uploader
chmod 600 /opt/tiktok-uploader/.env /opt/tiktok-uploader/tokens.json 2>/dev/null || true
cp deploy/tiktok-uploader.service /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now tiktok-uploader
echo "Selesai. Log: journalctl -u tiktok-uploader -f"
