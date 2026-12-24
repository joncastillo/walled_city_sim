# Publish Kowloon

1. Merge origin/main, then run `npm run build` on your feature branch. It rebakes every stale room. Commit the changed lightmaps and their JSON as their own commit. The release stops on a dirty tree.
2. Merge into a clean main checkout with Chrome, authenticated Wrangler and the local usage and release history. Keep account data and raw logs out of Git and `dist/`.
3. Check `.local/last-release`. The local post-commit hook attempts publication on main after two first-parent commits since the last release. If your commit is still unpublished, run `npm run release` on main.
4. Verify that `origin/main` and `.local/last-release` match the released commit. Open the [game](https://kowloon.joncastillo.dev/play) and [progress page](https://kowloon.joncastillo.dev/progress/).

## Release from a worktree

`npm run release` does nothing, and prints nothing, unless the branch is main.
From a worktree:

1. Copy the local usage files from the main checkout into `.local/usage` and run `python tools/usage.py`.
2. Make a copy of the script without its branch check:
   `sed '/branch.*show-current/d' tools-project/publish.mjs > .local/publish-here.mjs`
3. Merge origin/main again, then run `node .local/publish-here.mjs --now`.

The script deploys first and pushes second. If main moved in between, the
site is live but the push fails. Merge origin/main and release again.

A new asset folder or file type must be added to the allow list in
`tools-project/publish.mjs`, or the release stops at `Unexpected deploy file`.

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
