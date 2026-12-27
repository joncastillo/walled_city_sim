#!/bin/sh
# Update the scene service and its review page from this checkout.
# sh tools-project/visual-review/deploy.sh USER@HOST
set -eu
host="$1"
root="${2:-/mnt/sda/kowloon-db}"
cd "$(git rev-parse --show-toplevel)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/app" "$work/review-app"
cp tools/workflow/database/server.py "$work/app/"
tr -d '\r' < tools/workflow/database/start.sh > "$work/start.sh"
cp project/tools-project/visual-review/host.Dockerfile "$work/review-app/Dockerfile"
tar -cf - tools/workflow/service.py tools/workflow/d1.py tools/workflow/schema.sql \
  tools/visual-review/progress -C project progress/reconstruction/kwong-wing \
  public/references/study-3.png public/references/grand-panorama-1.jpg public/references/arranz.jpg \
  tools-project/visual-review/sync.py tools-project/visual-review/progress.py \
  tools-project/visual-review/shared.py tools-project/visual-review/wing_history.py \
  tools-project/visual-review/model.py \
  | tar -xf - -C "$work/review-app"
sh project/tools-project/visual-review/viewer.sh "$work/review-app/tools/visual-review/progress/review.viewer.js"
tar -C "$work" -cf - . | ssh "$host" "mkdir -p '$root' && cd '$root' && rm -rf review-app && tar --no-same-permissions -xf - && sh start.sh"
