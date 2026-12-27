#!/bin/bash
# Destroys this instance after 20 minutes with both GPUs idle and nothing marked busy. Armed at boot.
# Before it destroys, it deletes the keys, sign-in and work folders (/root/wipe.sh; rent.py puts wipe.sh in here).
# __WIPE__
cat > /root/idle_destroy.sh <<'EOF'
#!/bin/bash
set -a; . /etc/environment 2>/dev/null; set +a
# Some machines leave these two blank. Vast also writes them to files (2026-12-26: 12 machines stayed on for hours).
CONTAINER_ID=${CONTAINER_ID:-$(sed 's/^C\.//' /root/.vast_containerlabel 2>/dev/null)}
CONTAINER_API_KEY=${CONTAINER_API_KEY:-$(cat /root/.vast_api_key 2>/dev/null)}
mkdir -p /workspace; LAST=$(date +%s)
while true; do
  sleep 30
  NOW=$(date +%s)
  UTIL=$(nvidia-smi --query-gpu=utilization.gpu --format=csv,noheader,nounits | sort -n | tail -1)
  if [ "${UTIL:-0}" -gt 5 ]; then LAST=$NOW; fi
  # Setup work (downloads, installs) touches this file while it runs.
  if [ -f /workspace/busy ] && [ $((NOW - $(stat -c %Y /workspace/busy))) -lt 90 ]; then LAST=$NOW; fi
  if [ $((NOW - LAST)) -gt 1200 ]; then
    echo "$(date) idle 20 min, destroying $CONTAINER_ID"
    [ -f /root/wipe.sh ] && bash /root/wipe.sh
    curl -s -X DELETE -H "Authorization: Bearer $CONTAINER_API_KEY" https://console.vast.ai/api/v0/instances/$CONTAINER_ID/
    sleep 30
    curl -s -X PUT -H "Authorization: Bearer $CONTAINER_API_KEY" -H 'Content-Type: application/json' -d '{"state":"stopped"}' https://console.vast.ai/api/v0/instances/$CONTAINER_ID/
    sleep 60
  fi
done
EOF
nohup bash /root/idle_destroy.sh > /var/log/idle_destroy.log 2>&1 &
