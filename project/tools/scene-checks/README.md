<!-- tool directory -->

# Building and street checks

Verify entrances, stairs, floor geometry, runoff and continuity across the street.

Example from the checkout root

    npm run check:modules

- [seam-validation.mjs](../seam-validation.mjs) Run structural, lighting and browser checks before a release.
- [check-areas.mjs](check-areas.mjs) Load every registered place with the phone settings and report failures.
- [check-building.mjs](check-building.mjs) Walk Mei's building and its apartments without starting the browser.
- [check-modules.mjs](check-modules.mjs) Fast checks for the playable map.

[Browse the group and check its usage](../../../tools/index.html#folder=project/tools/scene-checks).
