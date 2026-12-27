#!/bin/sh
# Paint the labels, build the store (Cycles on the GPU), export the model into the game.  sh make.sh [samples]
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$HERE/../../.."; DATA="$ROOT/.local/wah-sing"
BL="${BLENDER:-/d/dev/tools/Blender 5.3/blender.exe}"
[ -f "$DATA/art/snack_prawn.png" ] || python "$HERE/krea.py" "$HERE/art.json" "$DATA/art"
python "$HERE/labels.py"
python "$HERE/wear.py"
"$BL" -b -P "$HERE/build.py" -- "$DATA/out" ${1:-256} 2>&1 | grep -E "saved|Error|Traceback|line " || true
"$BL" -b "$DATA/out/store.blend" -P "$HERE/export.py" -- "$DATA/out/sundry.glb" "road,pavement,bldg" 2>&1 | grep -E "draws|exported|Error|Trace"
cp "$DATA/out/sundry.glb" "$ROOT/world/kowloon/shops/shared/original/sundry.glb"
