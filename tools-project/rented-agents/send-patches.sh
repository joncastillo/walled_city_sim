#!/bin/bash
# Runs on a rented machine. Sends its work to the project's own server (the TX2) without help from the PC, so the
# work is safe when the PC that merges it is off or the machine is destroyed:
# - within a minute of every commit, a Git bundle of all its commits that are not on main yet. Workers commit once
#   per finished task, so every finished task arrives as a patch;
# - every five minutes, the edits that are not committed yet, as a zipped diff.
# The address and the upload key are in /workspace/fable/tx2.env (TX2_URL, TX2_KEY), readable by root alone. The key
# can add patch files and nothing else. The PC reads them with tools-project/rented-agents/from_tx2.py.
#   bash send-patches.sh MACHINE_ID
. /workspace/fable/tx2.env
echo $$ > /workspace/fable/send-patches.pid      # fleet.py stops the old loop by this before it starts a new one
id="$1"; sent_head=""; sent_edits=""; round=0
cd /workspace/fable/game || exit 1
say() { echo "$(date -u +%H:%M:%S) $*"; }

# put FILE NAME
put() {
  [ "$(stat -c %s "$1")" -lt 95000000 ] || { say "$2 is over 95 MB, not sent"; return 1; }
  curl -fsS -m 900 --retry 2 -X PUT -H "Authorization: Bearer $TX2_KEY" --data-binary @"$1" "$TX2_URL/worker-patches/$id/$2" > /dev/null
}

while true; do
  stamp="$(date -u +%Y%m%d-%H%M%S)"
  head="$(git rev-parse HEAD)"
  # Everything of this machine's own: what main and the base it started from already hold stays out of the bundle.
  known="origin/main $(git rev-parse -q --verify fable-base)"
  if [ "$head" != "$sent_head" ] && [ -n "$(git rev-list -n 1 HEAD --not $known 2>/dev/null)" ]; then
    if git bundle create -q /tmp/send.bundle HEAD --not $known 2>/tmp/send.err && put /tmp/send.bundle "$stamp.bundle"; then
      sent_head="$head"; say "sent $stamp.bundle $(stat -c %s /tmp/send.bundle) bytes, head $(git rev-parse --short HEAD)"
    else
      say "bundle not sent: $(tail -n 1 /tmp/send.err 2>/dev/null)"
    fi
  fi
  if [ $((round % 5)) -eq 0 ]; then
    # A private index, so the agent's own staging is not disturbed. New files count too.
    cp .git/index /tmp/send.index 2>/dev/null
    GIT_INDEX_FILE=/tmp/send.index git add -A -- . ':!node_modules' ':!.local' ':!dist' 2>/dev/null
    GIT_INDEX_FILE=/tmp/send.index git diff --cached --binary HEAD > /tmp/send.diff 2>/dev/null
    edits="$(sha1sum < /tmp/send.diff)"
    if [ -s /tmp/send.diff ] && [ "$edits" != "$sent_edits" ]; then
      gzip -nf /tmp/send.diff && put /tmp/send.diff.gz "$stamp.diff.gz" && { sent_edits="$edits"; say "sent $stamp.diff.gz"; }
    fi
  fi
  round=$((round + 1))
  sleep 60
done
