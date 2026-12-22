#!/bin/sh
# Bundle the 3D viewer into one file for the review page.
# sh tools-project/visual-review/viewer.sh .local/board/review.viewer.js
set -eu
node -e 'require("esbuild").buildSync({ entryPoints: ["tools/visual-review/progress/viewer.js"],
  bundle: true, minify: true, format: "esm", outfile: process.argv[1] })' "$1"
