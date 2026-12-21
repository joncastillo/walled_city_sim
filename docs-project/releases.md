# Publish Kowloon

1. Run `npm run build` on your feature branch. Commit any changed lightmap and its JSON.
2. Merge into a clean main checkout with Chrome, authenticated Wrangler and the local usage and release history. Keep account data and raw logs out of Git and `dist/`.
3. Check `.local/last-release`. The local post-commit hook attempts publication on main after two first-parent commits since the last release. If your commit is still unpublished, run `npm run release` on main.
4. Verify that `origin/main` and `.local/last-release` match the released commit. Open the [game](https://kowloon.joncastillo.dev/) and [progress page](https://kowloon.joncastillo.dev/progress/).

## Scoring photos

Release copies only approved galleries in `progress/data/studies/`.
Review every image, label and checker grade before updating a manifest
SHA-256 in `tools-project/public-board.mjs`. Private reviews stay local.

## Recover from failure

Fix failed checks before retrying. Cloudflare deploys before the Git push, so a failed push can leave the site ahead of Git. Fetch and reconcile main, then retry from a clean checkout. Never force-push.

Use `npm run report` to preview the [progress report](progress/README.md#add-a-progress-view) locally without deploying.

When the release machine lacks private usage logs, use
`npm run release -- --keep-public-report`. This preserves the public
summary and its original date. Missing history images stop the release.
