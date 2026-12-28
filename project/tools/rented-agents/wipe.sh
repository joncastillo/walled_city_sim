#!/bin/bash
# Delete every key, sign-in and work folder on a rented machine. Run it before the machine is destroyed
# (owner, 2026-12-25: "before destroying, ensure all keys removed"). It prints counts only, never a key.
# Send it on standard input (ssh ... 'bash -s' < wipe.sh), or run the copy in /root/wipe.sh on the machine.
pkill tmux 2>/dev/null; pkill -f "claude" 2>/dev/null; pkill -f send-patches 2>/dev/null
pkill -x codex 2>/dev/null
for f in /workspace/fable/tx2.env /workspace/helper/*.env /root/.claude.json /root/.git-credentials /root/.bash_history /root/.netrc /workspace/codex/auth.json; do
  [ -f "$f" ] && { shred -u "$f" 2>/dev/null || rm -f "$f"; }
done
find /workspace/claude-fable /root/.claude /workspace/helper -type f 2>/dev/null | head -5000 | xargs -r -d '\n' shred -u 2>/dev/null
rm -rf /workspace/claude-fable /root/.claude /workspace/helper /workspace/fable /root/.kowloon-contribute /workspace/out /root/.gitconfig /root/.config/gh /root/.cache /tmp/claude* /tmp/*.md 2>/dev/null
rm -rf /workspace/codex /workspace/codex-cli || exit 1
# Any file that still holds a token string is deleted too.
found=$(timeout 100 grep -rIlE "sk-ant-[a-z0-9]+-[A-Za-z0-9_-]{30,}" /workspace /root /tmp 2>/dev/null | grep -v "^/root/wipe.sh$")
n=0; [ -n "$found" ] && { n=$(echo "$found" | wc -l); echo "$found" | xargs -r -d '\n' shred -u 2>/dev/null; }
echo "TOKENFILES deleted $n"; echo "LEFT $(ls /workspace 2>/dev/null | tr '\n' ' ')"; echo WIPED
