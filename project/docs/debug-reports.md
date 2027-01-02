# Debug reports

A phone ends a page that uses too much memory without any error. The game
keeps the last steps on the device so the owner can diagnose interrupted visits.

## Who sees the controls

Everyone gets the normal recovery message and retry options. Only the
signed-in `joncastillo` administrator sees the last visit's steps and
**Send debug info**. The button also appears for that account after a
load failure or graphics loss. [Debug controls](../apps/debug-controls.ts)
check the server session without delaying startup. A nickname is not proof
of identity. If the account check fails, both controls stay hidden.

Reports are sent only on a click. The button then shows a short report
name such as `7f3a9c21`.

## What a report holds

- The steps of this visit and the last steps of the two visits before it.
  Each loading step has the time, and rough sizes of the meshes and
  pictures the scene held just before it.
- In play, the newest position, frames per second and draw counts.
- Errors and warnings. The log keeps the first 10 and most recent 20,
  skipping immediate repeats.
- Each visit records the device, build, requested renderer and the backend
  that started. A WebGPU visit can also use a WebGL context to prepare
  assets, so the card name alone cannot identify the active renderer.
- On graphics loss the report includes the stage, the browser's reason
  when available and renderer resource counts. Picture and geometry
  estimates describe the scene. They do not measure free VRAM.

It holds no account, location or contact details.

## How it travels

1. [debug-trail.ts](../../engine/debug-trail.ts) writes each step to the
   browser's storage before the step starts.
2. [debug-send.ts](../../engine/debug-send.ts) posts the report to
   `/api/debug-report` on the game's server
   ([debug-report.js](../tools/debug-report.js)). Anyone may send.
   A report may be 200 KB and a day takes 300 reports.
3. The server keeps it in the `kowloon-contributions` bucket under
   `debug-reports/`. A phone cannot reach the scene database, so reports
   wait there.
4. `collect` moves each waiting report into the
   [scene database](scene-database.md): the report goes to the file store
   and a row goes to the `debug_reports` table. Then it removes the report
   from the server.

## Read the reports

Set the scene database login as for the other scene tools. `collect` also
needs the TX2's key for the game's server, the one the off-site backup
uses. Keep it in `.local/backup-key.txt` or pass `--key-file`.

    python tools/debug-reports.py collect
    python tools/debug-reports.py list
    python tools/debug-reports.py show 7f3a9c21

The last line of a stopped visit is the step that was running when the
page ended.

## Add a step

Call `loadStep('name')` just before a heavy step. A group that is built
outside the scene is counted once `countWhileBuilding(group)` names it.
Pass null when it joins the scene.

    loadStep('street: Kwong Wing')

## Collect on the TX2 by itself

The TX2 already holds the key in `~/kowloon-offsite/key`. To collect every
five minutes, copy `tools/debug-reports.py` and
`tools/workflow/service.py` there in the same folder layout, set the
scene database login for cron, and add one cron line that runs
`collect --key-file ~/kowloon-offsite/key`. This is not set up yet.
Until then an agent runs `collect` before reading.

## Retry mode

After a failed load the address carries `module-retry`, and the page loads
every game file under a fresh address. The launcher (the script in
`index.html`) is left out of that list in `vite.config.ts`, because game files
import from it and a second copy would start a second game. If a second copy
does load, it does nothing, and the notes are shared through one object on the
page. `node tools/performance/check-retry-start.mjs dist` opens a build in retry
mode and fails when the launcher loads twice or the load steps repeat.
