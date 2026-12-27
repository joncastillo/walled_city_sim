#!/bin/bash
# Runs on the rented build machine (build.py puts it there). One build at a time.
#   build.sh REF     REF is a branch or a full commit id that origin has
# It checks out the commit in /workspace/build/game and runs, in order: tsc, check:modules, check:seams, npm run build
# (which bakes the light maps first) and the release's allowed-file test. It stops at the first that fails.
REF=$1; B=/workspace/build; mkdir -p $B/results
exec 9>$B/lock
flock -n 9 || { echo "another build is running; waiting for it"; flock 9; }
cd $B/game || { echo "RESULT fail setup"; exit 2; }
START=$(date +%s)
git fetch -q --depth 1 origin "$REF" || { echo "RESULT fail fetch (origin has no $REF: push it first)"; exit 1; }
printf '%s\n' '!/project/docs-project/research/photos/' | git sparse-checkout add --stdin || { echo 'RESULT fail sparse-checkout'; exit 1; }
git checkout -q -f FETCH_HEAD && git clean -fdq -e node_modules -e dist
SHA=$(git rev-parse --short=9 HEAD); LOG=$B/results/$SHA.log; : > $LOG
if [ "$(sha1sum < package-lock.json)" != "$(cat $B/lock.sum 2>/dev/null)" ]; then
  echo "installing packages"; npm ci --no-audit --no-fund >> $LOG 2>&1 && sha1sum < package-lock.json > $B/lock.sum
fi
export CHROMIUM_PATH=$B/chrome-gpu CI=true
step() {
  local name=$1 began=$(date +%s); shift
  echo "== $name" >> $LOG
  if "$@" >> $LOG 2>&1; then echo "STEP $name ok $(( $(date +%s) - began ))s"; return; fi
  echo "STEP $name FAILED $(( $(date +%s) - began ))s"
  sed -n "/^== $name/,\$p" $LOG | grep -E "Error|error TS|Overlapping|UNEXPECTED|is not isolated|reaches" | head -n 15
  tail -n 5 $LOG
  echo "RESULT fail $name $SHA"
  exit 1
}
step tsc npx tsc --noEmit
step modules npm run -s check:modules
step seams npm run -s check:seams
step build npm run -s build
if [ -f project/tools-project/rented-agents/allow_check.py ]; then
  step allowed python3 project/tools-project/rented-agents/allow_check.py
elif [ -f tools-project/rented-agents/allow_check.py ]; then
  step allowed python3 tools-project/rented-agents/allow_check.py
fi
echo "re-baked light files: $(git status --porcelain | grep -c surface-light)"
echo "RESULT ok $SHA $(( $(date +%s) - START ))s"
