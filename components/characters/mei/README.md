# Mei

Fictional childhood stand-in, approximately 1.31 m tall, facing local -Z. The satchel, long hair and clothing are invented. No claim of period accuracy. Run `npm run dev`, open `/?preview=mei` and orbit to inspect the gait. Call `mei()` and pass elapsed seconds, frame seconds and metres per second to `animate`.

gait.ts holds each planted shoe on a point in the world and lets the hips travel over it, so feet do not
slide at any speed or on turns. Move and turn the model first, then call animate. The measured movement sets
the stride; the speed argument only drives walking on the spot, as in the preview. A jump of more than 0.6 m
resets the feet. Slopes are read from the model's own height, so stairs are treated as a ramp: foot placement
does not sample individual treads.

hands.ts poses her fingers each frame: a loose curl that opens on the back swing, loose fists in a run and a small
drift at rest. It also holds the shapes for the arm that touches taps, knobs, water cans and towels
(apps-project/surroundings.ts). tools-project/motion/mei-stage.html shows her hands close up.
