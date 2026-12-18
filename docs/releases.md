# Publish a release

Use a clean main checkout with the local usage and release history. A fresh clone lacks these records. Check the [build requirements](../README.md), Chrome and the authenticated Wrangler CLI.

1. Build the feature branch. Commit any changed lightmap and its JSON. Merge into main when ready to release.
2. Check the local post-commit hook and .local/last-release. On a configured checkout the hook attempts publication every two first-parent commits.
3. For a manual release run `npm run release`. It checks seams, captures affected views, updates the progress report, builds dist/ and checks its contents.
4. The script deploys to Cloudflare, then pushes that commit to origin/main. Verify the remote commit, .local/last-release, [game](https://kowloon.joncastillo.dev/) and [progress page](https://kowloon.joncastillo.dev/progress/).

A failed push can leave the site ahead of Git. Fetch main, reconcile changes and retry from a clean checkout. Never force-push.

Only dist/ is public. Keep private photos, account data and raw usage logs local. Run `npm run report` to refresh the public summary without deploying. Reload the game to see new code, geometry and generated textures.

## Add a progress view

Map changed files to cameras in `tools/capture-plan.mjs`. For a new view,
update `world/kowloon/starts.ts`, `tools/capture.mjs`, `tools/timeline.py`,
`progress/report.js` and the allowlist in `tools/publish.mjs`.
Describe the visible change in the commit subject. The timeline reads
first-parent commit subjects.
