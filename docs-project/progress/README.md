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
For active work use [the scene database](../../docs/DATABASE_how_to_manage.txt).
Record claims, blockers, evidence, checker grades and acceptance there.
Older Markdown ledgers, edition checklists and study JSON are historical.
Keep stable IDs across imports and public milestones.

Use the [daily template](../../docs/PROGRESS_how_to_report.txt) in
Progress. Link each task to its photos. The chart and columns update
from the scene database on refresh. Keep milestone prose for selected releases.

Open Scoring on the private loopback server with SCENE_PRIVATE=1.
Refresh after changes. Check the scene, workflow and status filters.
Use [the release guide](../releases.md#scoring-photos) for approved
public images. Keep private paths, setup replies and review notes local.
Run `npm run report` for timeline and usage data.

### Milestones

For an approved milestone, write `YYYY-MM-DD-topic.md` in
`progress/editions/<id>/updates/` or the original `progress/updates/`.
Use a short heading, one approved visual and up to 40 words on the result
and remaining limitation. End with `Time: YYYY-MM-DD HH:MM (UTC+offset)`.
Use a public WebP in `public/progress/textures/`. Stage only reviewed files.
Use `Score: ID` for an approved score. Keep private evidence in the scene database.

## Add a progress view

Map changed files to cameras in `tools-project/capture-plan.mjs`. For a new view,
update `world/kowloon/starts.ts`, `tools-project/capture.mjs`, `tools-project/timeline.py`,
`progress/report.js` and the allowlist in `tools-project/publish.mjs`.
Describe the visible change in the commit subject. The timeline reads
first-parent commit subjects.
