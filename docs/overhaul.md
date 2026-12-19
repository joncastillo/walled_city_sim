# Reference overhaul

Brief from the owner, 2026-12-19: rebuild the Kwong Ming area to museum accuracy against the reference photos in public/references. Faces and clothing are in scope again by the owner's direct request. Shops may be added. New objects may be made to match photos. Deploy after each slice so progress can be checked on a phone.

## Requirements

1. Street access to the area.
2. A dark, narrow alley with pipes and cables as in city3, study-0, study-4, moma96 and blue5.
3. Window and door placements that match the photos.
4. Room sizes that match the photos.
5. Layout follows the 1985 map (map-1985.png, study-3.png). Sections outside the area are closed off.
6. Building heights match the skyline photos (blue0, blue1, study-12).
7. Patchwork upper floors: residents' own extensions in plain rough concrete and hollow blocks (blue2, study-13).
8. Stairs that join buildings: rough and dirty, as in mplus.jpg.
9. Pitted, uneven ground.
10. Sliding metal frames mounted sideways, with a cutout decoration along the top (study-4).
11. Fluorescent tubes hung above some shop doorways (city2, study-1).
12. People dressed as in the photos.
13. Mei's face redone.

14. Doors with real detail: frames, hinges, latches, locks, peeling paint, kick plates (owner note, 2026-12-19).
15. Dialogue is narration of the area and what people do there, not game talk (owner note). Handled with the audio and character work.
16. Small shop goods people actually buy: eggs, sweets, snacks, calendars (done in part: G13).
17. Iterate for about five hours, matching the photos, with the Sutro Baths reconstruction as the bar.

## Slices

Each slice ends in a deployed build and a row in docs/textures/pending.md.

| Slice | Scope | State |
|---|---|---|
| S0 | Audit current views against the references | Done: alley, steps, passage already dark with pipes; shops and people are the biggest gap |
| S1 | Alley: narrower, darker, denser cables and pipes, wet pitted floor | Floor pitting done; cables and width open |
| S2 | Shop doors: sideways sliding metal frames with cutout tops, hung tubes over doorways | First gate placed (O2); more doors and tubes open |
| S3 | Joined stairs and the patchwork concrete and hollow block extensions | Open |
| S4 | Building heights and the outside skyline | Open |
| S5 | Layout against the map, closing off other sections | Open |
| S6 | Clothing from the photos | Open |
| S7 | Mei's face | Open |

## Notes

- Museum accuracy means each choice names a photo. Record the photo beside the change.
- Do not copy photos into textures. Use them only as guides.
- The scorer in tools/realism covers statistics only. A slice is done when a side by side with its photo agrees.
