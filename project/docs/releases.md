# Publish Kowloon

What each step of a build makes is in [how the game is built](build.md).

## Publish the website only

Run `npm run release:site` from the reviewed checkout with Wrangler signed in,
the local usage logs available, and the scene database login set. It builds the
welcome and development log pages into `project/.local/site-dist`, refreshes Usage and the
Daily Tracker, and deploys the `joncastillo-kowloon-site` Worker.

Scoring by date uses the same snapshot. A new public score appears after a
release refreshes it from the scene database. Reference photos and cutouts come
from approved public studies when neither image is private.

- To test the build and package it without uploading, run
  `npm run release:site:check`. This command passes the dry-run flag directly,
  including in Windows PowerShell.
- The website Worker serves the welcome page and `/development_log`. The old
  `/progress/` address redirects to the development log. Missing shared
  assets use the existing `joncastillo-kowloon` Worker. The website also
  serves account balances, token purchases, profile settings and helper stop requests. The game
  Worker serves `/play`, game links with query strings and the other API routes.
- This command writes the website files to `project/.local/site-dist`.
  After the first website deploy, run this command to publish changes to the
  welcome and Progress pages, even when a game release is going out too.
- Verify the welcome page, Developer Notes and a video after publishing. Check
  `/play` and a game start link to confirm both still reach the game Worker.
- This releases `kowloon.joncastillo.dev`. The project card on `joncastillo.dev`
  is deployed separately from the home website checkout.

### Check the New Map entrance

When a link needs a new starting point, publish the game first. The welcome
page and Developer Notes can reach players while the game is still building.
A successful HTTP response alone can still open an older street.

From the checkout root, run
`node project/tools/scene-checks/check-rooftop.mjs` after the phone pack
is built. An optional path selects a different game `dist` directory.
The check compares both links, selects WebGL and Low textures, climbs
down the ladder at Yi Hok, turns the phone view sideways and climbs back.
It checks that the game used the phone pack. Captures go to
`project/.local/rooftop/`.

After publishing both parts, run
`node project/tools/scene-checks/check-rooftop.mjs --live`.
Add `--desktop` to check the space bar in a desktop window.
Chrome's touch emulation checks the controls and layout. Measure memory
and frame time on a physical phone for a device performance review.

## Publish only the browser client

Run `npm run release:client:check` to stage and validate a client update.
Run `npm run release:client` on clean main to publish it. Keep the
published Phone, Mid and Ultra packs under `project/dist/ready/`
from the last full release. The client release checks that those manifests
match the live copies and reuses the exact files in a separate staging
directory. It skips Blender and the three scenery exports.

The command compares changes against the last full scenery release. Model,
texture, lightmap, pack format and other unclassified changes require the full
release. If the old release commit is missing or has diverged from main, do a
full release once to establish a new baseline.

## Deploy an existing browser build

If a full export finished but publication failed and only the client or
release tooling changed, run the following from clean main.

    cd project
    node tools/publish.mjs --now --from-export=FULL_COMMIT

Use the 40-character commit that built the local dist directory. This checks
the original browser version, pack dates, manifests and files, requires an
ancestor with only client-safe changes, then rebuilds the client in a new
staging directory. The normal seam, upload and live pack checks still run.
Use the regular client command for packs already live.

Run `npm run release:prepared` on clean main or choose **Browser game and
scenery packs** in Admin and click **Deploy**. Keep the browser output and all three scenery packs
together in `project/dist`. The release checks the browser version, entry
assets, pack manifests and referenced files. Missing or outdated output stops
the release without starting another build. A matching seam check can be
reused. The release refreshes the daily board, uploads and verifies the live
packs. Use **Build & Deploy** when a rebuild is needed.

## Publish the full game

1. Merge origin/main, then run `npm run build` on your feature branch. It rebakes every stale room. Commit the changed lightmaps and their JSON as their own commit. The release stops on a dirty tree.
2. Merge into a clean main checkout with Chrome, authenticated Wrangler and the local usage and release history. Keep account data and raw logs out of Git and `dist/`.
3. The release runs `npm run ready:all` with Chrome, one pack at a time. Allow at least 8 GB of free memory.
   It writes `phone.json`, `mid.json` and `high.json` under `project/dist/ready` and checks their files before upload.
   Use `CHROMIUM_PATH` to select a browser. See [the build guide](build.md).
4. Check `project/.local/last-release`. The local post-commit hook attempts publication on main after two first-parent commits since the last release. If your commit is still unpublished, run `npm run release` on main.
5. After upload, the release checks all three public `/ready/` manifests against the exports before recording
   the release. It makes the same HEAD request as Graphics setup, reads each manifest and checks a sample
   piece and texture where present. Run `npm run check:ready` to test the live server without building or publishing.
6. Verify that `origin/main` and the release marker match the released commit.
   Try **Stream scenery** at Mid and Ultra. Open the [game](https://kowloon.joncastillo.dev/play) and [development log](https://kowloon.joncastillo.dev/development_log).

The build command already leaves seam checks to the release command. For a manual release,
use `npm run release -- --skip-seams` to reuse a passing check from the same checkout.
The check stores its input hash and pass time in `project/.local/seam-validation.json`. The hash
covers the scene, engine, assets, checks and configuration. Changes to the root README,
this release guide or the publish script do not invalidate it. Engine changes do.
A missing or changed hash runs the full check. Automatic releases always run the check.

## Everything in one line

On a clean main checkout, after contributor patches or other work in the alley, clinic, home, landing or salon:

    git pull && npm run bake:areas && git add -u && git commit -m "Re-bake areas after contributor patches" && git push && npm run release

- It takes the newest main, re-bakes the areas, commits and pushes what the bake changed, then releases.
  `npm run release` by itself runs the seam check, the report, the build (which re-bakes stale room lightmaps first)
  and the Cloudflare deploy. It does not run the area bakes, which is why they come first here.
- The chain stops at the first step that fails, so a failed bake or check is never published.
- `git add -u` commits only files Git already tracks. Add a new file from the bake by hand.
- When the bake changes nothing, `git commit` fails and the chain stops: run `git push && npm run release` then.
- The commit may start the release by itself (the post-commit hook, step 3 above). The `npm run release` at the end
  then releases a second time; it can be stopped.
- If the bake stops with "JavaScript heap out of memory", give Node more room first, in the same window:
  `set "NODE_OPTIONS=--max-old-space-size=12288"`. This happened on 2026-12-26 at the default 4 GB.
- `npm run bake:areas` shows a bar with the game's own loading stage while it starts, then the place it bakes.
- Written on 2026-12-26 and not yet run to the end as one line.

## Release from a worktree

`npm run release` does nothing, and prints nothing, unless the branch is main.
From a worktree:

1. Copy the local usage files from the main checkout into `.local/usage` and run `python tools/usage.py`.
2. Make a copy of the script without its branch check:
   `sed '/branch.*show-current/d' tools/publish.mjs > .local/publish-here.mjs`
3. Merge origin/main again, then run `node .local/publish-here.mjs --now`.

### The same from Command Prompt

Open Command Prompt in the worktree. Do steps 1 and 2 once per worktree.
This line does step 2 without `sed`:

    node -e "const fs=require('fs');fs.writeFileSync('.local/publish-here.mjs',fs.readFileSync('tools/publish.mjs','utf8').split('\n').filter(l=>!/branch.*show-current/.test(l)).join('\n'))"

Get the newest main:

    git fetch origin main
    git merge origin/main

Build only, to test:

    npm run build

Build, deploy and push in one go. It runs the checks, the light bakes and
the build itself:

    node .local\publish-here.mjs --now

If the release stops on changed files, the build has re-baked light maps.
Commit them and run the release line again:

    git add world
    git commit -m "Rebake surface light"

The game and the public progress page go to Cloudflare. Nothing is written
to the TX2 by a release.

The script deploys first and pushes second. If main moved in between, the
site is live but the push fails. Merge origin/main and release again.

A new asset folder or file type must be added to the allow list in
`tools/publish.mjs`, or the release stops at `Unexpected deploy file`.

## Get the rented workers' patches from the TX2 and merge them

The short guide for the owner, with the page, the loop and what to do when a
button seems dead, is [merge the helpers' patches](merge-patches.md).

Each rented machine sends its finished commits to the TX2 by itself, as a
Git bundle, within a minute of every commit. Nothing reaches main until
this PC fetches, checks and merges them. The full account is in the
[scene workflow](scene-workflow.md), under "Finished tasks go to the TX2 by
themselves".

Run these from the checkout that holds `.local/fable-fleet` (the fleet's
private state). Set the scene login first, as in the
[scene database guide](scene-database.md#connect-a-checkout); only the home
address serves patches.

1. See what the TX2 holds and fetch each machine's newest bundle. This
   merges nothing. Each machine becomes `refs/workers/ID`.

       python tools/rented-agents/from_tx2.py

2. Look before merging. Compare one machine's work with main:

       git log --oneline origin/main..refs/workers/ID
       git diff origin/main...refs/workers/ID --stat

3. Merge. All machines, or only the ones named:

       python tools/rented-agents/pull.py
       python tools/rented-agents/pull.py ID ID

   It makes a real merge for each machine and compiles. It reads a machine
   over SSH when it can and from the TX2 bundle when the machine is
   unreachable or gone. It never merges changes to Kwong Wing, research
   photos, `.claude` or `AGENTS.md`. A merge that conflicts or does not
   compile is refused and left for a hand merge.

4. Check and push. Run `npx tsc --noEmit`, look at the result in the game,
   then `git push origin HEAD:main`.

Steps 1 to 4 are for saving a machine's whole branch by hand. The daily way
is the review page, which works from single patches: see
[merge the helpers' patches](merge-patches.md).

Merging puts the work on main. Visitors see it only after a release.

## One releaser

When several sessions work at once, one session publishes for all (owner, 2026-12-24).

1. The other sessions run their checks, push to main and send the releaser one line:
   "release please, main at HASH".
2. Only the releaser runs the publish command and commits re-baked light maps
   (`surface-light.json`, `surface-light.webp`).
3. A session that is not the releaser puts re-baked light maps back with `git checkout`.
   In a merge conflict in those files it takes main's side.

## Scoring photos

Release copies only approved galleries in `progress/data/studies/`.
Review every image, label and checker grade before updating a manifest
SHA-256 in `tools/public-board.mjs`. Private reviews stay local.

## Recover from failure

Fix failed checks before retrying. Cloudflare deploys before the Git push, so a failed push can leave the site ahead of Git. Fetch and reconcile main, then retry from a clean checkout. Never force-push.

Use `npm run report` to preview the [progress report](progress/README.md#add-a-progress-view) locally without deploying.

Every release runs `python tools/daily_board.py --release` against the scene database.
It stages the Daily Tracker under `.local/release-daily` for the upload.
Set up scene database access on the release machine before publishing.

Run `python project/tools/live_scene_progress.py --watch` on the scene database network
with Cloudflare upload access to refresh the public scoring and task counts every
minute. The website displays the last successful refresh and uses the release
snapshot if the feed has never been published. The feed includes scores and task
counts. It carries no task descriptions, source photos or database credentials.

When the release machine lacks private usage logs, use
`npm run release -- --keep-public-report`. This preserves the public
summary and its original date. Missing history images stop the release.
