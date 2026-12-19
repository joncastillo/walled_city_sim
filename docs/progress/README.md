# Visual record

## 19 December 2026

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
The [cast check](../../tools/capture-cast.mjs) renders eight views per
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

Run npm run capture on a clean revision for fixed camera routes. Screenshots go in `.local/captures/` by Sydney date and short Git revision. Copy selected views here for the project history.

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

Each agent writes a short public note in
`progress/updates/YYYY-MM-DD-topic.md` with its change. Use a unique
topic for each task. Update the same note as review progresses.
Contributors working on one task give their results to its owner.
Keep drafts, run logs, private images and internal details in `.local/`.

Use a heading and one plain paragraph. Say what changed for the player,
what you checked and what remains open. Label studies and untested work.
For example:

    # Barber shop walls

    The tiles look sharper near the towel rail. Checked the same view
    in Chrome before and after the lighting change. Phone testing is open.

The page reads these files at build time, newest date first. No index
edit is needed. Check Recent updates at `/progress/` with `npm run dev`.
Run `npm run report` for the timeline and usage data. Do not edit generated
files in `public/progress/`. Only the requested release goes live.

## Add a progress view

Map changed files to cameras in `tools/capture-plan.mjs`. For a new view,
update `world/kowloon/starts.ts`, `tools/capture.mjs`, `tools/timeline.py`,
`progress/report.js` and the allowlist in `tools/publish.mjs`.
Describe the visible change in the commit subject. The timeline reads
first-parent commit subjects.
