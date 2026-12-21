# Original lane run, 20 December 2026

Open `http://localhost:5174/?area=lane`. Work on the 26 m of Kwong Ming
Street between the two junctions. Match it to the reference photos before
expanding. Keep the north passage shut. The experimental north block,
temple and temple lanes are outside this run.

## Build the lane

- Trace the resident plan at 1:1 using the [fitted scale](map-block.md#scale-check).
  Keep its angles and curves. Check curved walls against photos. Use
  documented building heights where available and label estimates.
- Keep existing elements. Move or resize shops, stairs, rooms and Mei's
  home as needed. Align walls and doorways. Build solid upper floors and
  check for sky through gaps. Businesses can occupy upper floors.
- Build and place new features supported by photos. Use alley billboards
  only where pictured. Keep heavy decay inside the city and the exterior
  newer. Keep shop signs clear of billboard supports, balcony supports,
  cage balconies and folding shades, including on South Street and the road.
- Reproduce photographed brands with local Krea only. Publish the photos
  and crops selected for scoring with their game renders.
- Enlarge the noodle shop, roller and tables to match the photo. Keep
  the workspace cramped. Preserve the completed egg shelf in the back
  room and mosaic at the stairwell.
- Treat P32 as the rubbish-catching grate over the temple. Keep dead
  ends plausible with a closed gate or junk. Check signs point to a route
  the player can take.

## Let Mei narrate

Use documentary narration in this edition. Leave the mission story off.
Give every object, sign, poster and piece of rubbish a clickable set of
random lines. Ground Mei's remarks in research about life in the city.
Follow the [object trigger rule](scene-workflow.md#meis-narration) for traditions.
For signs and posters, read the lettering in English and frame it in the
close-up. Check the large red-arrow sign first: its reported view shows wall.

Play each walk-up line once. Where there are variations, use each once
and then fall silent. Use Mei's Fish Audio voice ID and the free model
while the Christmas 2026 offer is available. Check availability before use.

## Run and review the studies

Ignore lighting in every visual check for this run. Both the maker and
the separate scorer must exclude lighting from scores, pass decisions
and requests for another attempt. If the screenshot is dark and the
reference is bright, apply no penalty for that difference under any criterion.

- Keep four cutout workers on depth or colour studies while eligible work
  remains. Reserve all four slots for them during production. When a separate
  scorer needs a slot, hand one over, then resume cutouts. Queue browser
  checks through the [shared workflow](../ai_automation/WORKFLOW.md#when-to-check).
- Have a separate scorer grade every study's current in-game render. Show
  its score beside the maker's self score. Record the actual scoring model
  even when it matches the maker's. When the render changes, mark the
  previous grade stale until the new render is scored.
- Label each card with the maker and scoring model. Show the image model
  only when used. Store run defaults in `progress/editions.json` under
  `models` and study overrides in `maker` and `imageModel`. Save separate
  grades in `.local/reviews/<edition>/independent-scores.json`.
- Give each run its own Progress, Checklist and Scoring views. Keep shared
  Usage and References on the left. Update the checklist when work starts
  or stops. Refresh "Being worked on now" and scores live on each report.
- Commit and push regularly. Deploy tested milestones under the
  [release guide](releases.md). Check the changed progress page in preview
  and check edition files against the release allowlist before a long capture.
  Capture affected views and required release views. Reuse matching captures
  on retry and drop obsolete story views from the edition's capture list.
- Record deviations in `.local/reviews/lane-20261220/findings2.txt`.
  The first findings file is closed for review.
