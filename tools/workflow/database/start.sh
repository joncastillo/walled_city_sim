#!/bin/sh
# Create or recreate the scene service on the host. Data stays in the folders below.
set -eu
cd "${SCENE_ROOT:-/mnt/sda/kowloon-db}"
backups="${SCENE_BACKUPS:-$HOME/kowloon-db-backups}"
umask 077
mkdir -p data vectors snapshots review "$backups"
user="$(id -u):$(id -g)"

# Qdrant joins an internal network only: no published port and no internet access.
docker network inspect kowloon-db >/dev/null 2>&1 || docker network create --internal kowloon-db >/dev/null
docker rm -f kowloon-db kowloon-qdrant kowloon-review kowloon-tunnel >/dev/null 2>&1 || true

docker run -d --name kowloon-qdrant --restart unless-stopped --user "$user" \
  --network kowloon-db --cap-drop ALL --security-opt no-new-privileges --memory 1g \
  --log-opt max-size=5m --log-opt max-file=2 \
  -e QDRANT__TELEMETRY_DISABLED=true -e QDRANT_INIT_FILE_PATH=/qdrant/storage/.initialized \
  -v "$PWD/vectors:/qdrant/storage" -v "$PWD/snapshots:/qdrant/snapshots" \
  qdrant/qdrant:v1.12.5

docker create --name kowloon-db --restart unless-stopped --user "$user" \
  --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges --memory 512m \
  --log-opt max-size=5m --log-opt max-file=2 \
  --env-file env -e SCENE_DB_BACKUPS=/backups -e SCENE_REVIEW=/review -e SCENE_PUBLIC_PORT=8788 \
  -v "$PWD/app:/app:ro" -v "$PWD/data:/data" -v "$backups:/backups" -v "$PWD/review:/review:ro" \
  -p 8787:8787 python:3.11-slim python /app/server.py
docker network connect kowloon-db kowloon-db
docker start kowloon-db

# Build the private review page from the records. The project supplies this folder.
if [ -f review-app/Dockerfile ]; then
  docker build -q -t kowloon-review review-app
  docker run -d --name kowloon-review --restart unless-stopped --user "$user" \
    --network kowloon-db --read-only --tmpfs /tmp --cap-drop ALL \
    --security-opt no-new-privileges --memory 1g --log-opt max-size=5m --log-opt max-file=2 \
    --env-file env -e SCENE_DB_URL=http://kowloon-db:8787 -e PYTHONDONTWRITEBYTECODE=1 \
    -v "$PWD/review:/repo/.local/board" kowloon-review
fi

# Publish the view-only page through a Cloudflare tunnel. See docs-project/scene-database.md.
# Port 8788 is not published, so only the tunnel reaches it.
if [ -f tunnel/config.yml ]; then
  docker create --name kowloon-tunnel --restart unless-stopped --user "$user" \
    --read-only --cap-drop ALL --security-opt no-new-privileges --memory 256m \
    --log-opt max-size=5m --log-opt max-file=2 -v "$PWD/tunnel:/etc/cloudflared:ro" \
    cloudflare/cloudflared:2026.12.2 tunnel --no-autoupdate --config /etc/cloudflared/config.yml run
  docker network connect kowloon-db kowloon-tunnel
  docker start kowloon-tunnel
fi
