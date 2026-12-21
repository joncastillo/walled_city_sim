# Visual record

## 19 December 2026

### Wah Sing store labels

The sundry store's cartons, tins, bottles and hanging snacks now carry
painted artwork with readable invented brands. The snacks are puffed foil
bags instead of flat cards. Checked from the road and inside on desktop
High. No phone was tested.

### Talking to neighbours

Pause near the butcher, his helper, the bicycle mechanic, the salon
customer or Mum for a greeting. Click or press T to talk. The new
exchanges have 45 local synthetic takes across English, Cantonese and
Tagalog. Pronunciation still needs a fluent listening pass. A Chrome
check exercised seven greetings and replies, decoded all new clips and
checked speech gestures on all eight rigs. Three gestures were generated
offline with NVIDIA MotionBricks. Walking and hand contact use the game
rigs. English voices and subtitles off are the defaults for new players.

### Night streets and the salon

Removed Mei's constant glow and lowered the night sky fill and outdoor
exposure. The salon uses a filtered 2048 lightmap. Checked the wall
and tile close-ups in Chrome. High uses 2K plaster and a supersampled
mirror. The water cans have handwritten tape labels. Both butchers wear
vests and flip-flops. Physical phones remain untested.

### Portraits and running water

All eight High models now use 3072 px colour and 2048 px normals.
The [cast check](../../tools-project/capture-cast.mjs) renders eight views per
person per tier. These are controlled studio poses. Check real dialogue
in the shop as well. Colour no longer creates dents in skin. Each face
has separate crease, pore and roughness settings.

Both taps now disturb reflected light. The old three bright rings are
gone. Checked flow and shutoff at the basin and street tap in Chrome
on High and emulated Low. The splashes follow short arcs. The water
uses a surface shader rather than a fluid simulation.

### Earlier tests

Mum, Porter, Clerk and Elder now have front paintings made from their
fictional model guides. Checked neutral and smiling views of all eight
characters in Chrome on High, Mid and Low. Low was loading the desktop
cast when the phone textures needed no resizing. It now loads the phone
mesh with 1024 colour maps and 512 normals. No phone was connected.

A printed beans label rendered at 512 x 640 on High and 256 x 320
on Mid and Low. Front and angled samples matched at 4x and 8x
anisotropic filtering. Keep 4x for these labels.

Kimodo generated 14 seconds of movement for the shop handoff in one
unconstrained run (SOMA RP v1.2, seed 89, 50 steps). The hips rose from
0.58 m to 1.01 m. The right hand lowered from 1.19 m at 5.5 seconds to
0.48 m at 8.5 seconds. The final seated position missed the chair by
1.87 m horizontally. Test chair and hand targets before using this in
the game. There was no physical bottle or child in the test.

## Earlier views

17 December 2026. Chrome, 960 x 600, normal rain setting. These are game screenshots, not historical evidence.

| First playable alley | More varied frontages | Light and surface pass |
| --- | --- | --- |
| ![First alley](2026-12-17/01-first-alley.png) | ![Barber and basin](2026-12-17/02-frontages.png) | ![Weathered surfaces](2026-12-17/03-lighting.png) |

| View | Before | After |
| --- | --- | --- |
| Salon | [Blocked entrance](2026-12-17/15f9584/barber.jpg) | [Open gate and mirror](2026-12-17/86976ec/barber.jpg) |
| Workshop | [First pass](2026-12-17/15f9584/workshop.jpg) | [Roller press and stock](2026-12-17/86976ec/workshop.jpg) |

[Alley](2026-12-17/86976ec/alley.jpg) / [Stair](2026-12-17/86976ec/stair.jpg) / [Aircraft](2026-12-17/86976ec/flight.jpg)

Run `npm run capture` on a clean revision for fixed camera views. By default,
it writes to `docs-project/progress/<Sydney date>/<short commit>/`. Set
`KOWLOON_CAPTURE` to an ignored local folder for private or temporary captures.

## 19 December 2026

Keung's painted lips now meet the mouth opening. The neck fades into
the underlying skin and the old hair strips are gone. Compare his candle
warning with the bottle handoff. The voice clock drives the brows and
mouth, while the script sets the mood. Chrome captures covered High and
Low. A physical phone still needs checking.

The shop shelves lean and sag differently at each bracket. Tins follow
the slope. Both taps use a clear centre, brighter edges and moving spray.
The stream does not refract the room behind it.

In a private peeling paint trial, Krea at 0.25 kept the photographed
pattern. At 0.50 it invented sharper edges. A colour-matched scan kept
its own cracks. Check the source crop before spending time on a run.
The first crop showed branches. No trial images ship with the game.

## Update the progress page

Open [Progress](https://kowloon.joncastillo.dev/progress/) from the game
menu. The page is part of the base app and updates with each build.
Use the same ID across the Checklist, Scoring and milestone notes.

The root `progress/` folder holds the website and its data. This
`docs-project/progress/` folder holds the guide and historical captures.
For an edition, write milestone notes in `progress/editions/<id>/updates/`
and checklist rows in `progress/editions/<id>/checklist.json`. During a local
run, the page also reads status and study files in `.local/reviews/<id>/`.
Use the [scene scoring command](../scene-workflow.md#asset-review) to record a try.

### Checklist

Record every new or refined object and scene in the [ledger](../textures/pending.md).
Use one stable ID per artifact. Append a dated row when queued, when work
starts and when it changes status. In the public What field, name the
artifact and current action. Record blockers and the next check at handoff.
The Checklist shows the latest report per ID at build time. It includes archived scores from `history.md` and accepted reviews from `done.md`. Keep logs,
private inputs and evidence paths out of public fields.

### Reference coverage

Use the [coverage counts](../../ai_automation/subtasks/_workflow_reference-coverage.md)
in the Checklist. Give each photo a stable task ID. In the public What
field, show a safe subject label, counts, percentages and the next gap.
For example, "Gate P04. Inspected 15/20 (75%). Documented 8/10 (80%).
Built 3/6 (50%). Need a side view." Keep source details, private crops
and the counting record local. Update the same ID when counts change.

If adding a Reference Coverage tab, read these same rows. Keep coverage
separate from realism scores.

### Milestones

Only publish changes a player can see, hear or use, and important test
results. Combine related changes in one note. Keep routine edits, retries
and task handoffs in the ledger or local log. Move superseded notes to
`progress/updates/archive/`.

Use a `YYYY-MM-DD-topic.md` filename. For the earlier record, write it in
`progress/updates/`. End the note with a `Time: YYYY-MM-DD HH:MM (UTC+offset)` line in local time. Use a short heading, one
clear visual and at most 40 words. State the result and the most important
remaining limitation. Use a matched comparison, gameplay capture, labelled
diagram or score breakdown. Example from the current lane:

    # A clear path through Alley B
    ![Concrete walls and overhead cables along Alley B](/progress/textures/dec19-alley.webp)
    The unsupported stair and gallery are gone. A scripted walk passed in both directions. A phone walkthrough is still open.
    Score: WALK

Use a public WebP in `public/progress/textures/` with a lowercase name
and hyphens. Stage that file explicitly with `git add -f` after checking
rights and privacy. Never stage a whole capture folder.

### Scores

Use the ledger ID after `Score:`. In [scores.json](../../progress/scores.json),
record the criterion, scorer, actual score and maximum. Include individual
criteria where available. Use `null` for unscored work. Keep the evidence
in the ledger. Distinguish test counts, plan checks, image statistics,
preferences and independent visual scores. Refresh or remove stale scores
when the artifact changes. Never turn a vote into a realism score.

### Scoring and generations

1. Record the current result in [scores.json](../../progress/scores.json).
   Use `kind: "check"` for technical checks. Keep the scale explicit.
   A missing score stays null. A higher score never grants acceptance.
2. For a single image, add a public WebP to the milestone and use
   `Score: G75` with the correct ID. Separate shared IDs with commas.
3. For a sequence, follow G75 in [scoring.json](../../progress/scoring.json).
   Append each public image, short note and optional score to
   `generations` in order. This list replaces the milestone thumbnail.
   Label work that has not shipped. Keep review packets and photos local.
4. For older texture logs in `progress/objects/`, set `key` to the ledger
   ID as a string. This joins the passes to one record. Historical
   similarity scores do not count as current visual scores.
5. Only an accepted review in [done.md](../textures/done.md) marks a
   component Accepted. Keep completed technical checks separate. Use a
   new ID for a later revision of an accepted component.

Open `/progress/#scoring` locally with `npm run dev`. Search by ID and
open a thumbnail. Select the image again to toggle original resolution.
Check `/progress/` and `/progress/#checklist` when changing linked records.
Run `npm run report` for timeline and usage data. Keep generated files local.

## Add a progress view

Map changed files to cameras in `tools-project/capture-plan.mjs`. For a new view,
update `world/kowloon/starts.ts`, `tools-project/capture.mjs`, `tools-project/timeline.py`,
`progress/report.js` and the allowlist in `tools-project/publish.mjs`.
Describe the visible change in the commit subject. The timeline reads
first-parent commit subjects.
