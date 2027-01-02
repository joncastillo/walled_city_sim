<!-- tool directory -->

# Shared scene checks

Test seams, cloth and hair movement before accepting a scene.

Example from the checkout root

    npm run check:worn

- [check-worn.mjs](check-worn.mjs) Check that hair and clothing move without stretching or entering the body.
- [score-study.mjs](score-study.mjs) Read a legacy review manifest. Use the scene workflow for new scores.
- [check-scene-seams.mjs](check-scene-seams.mjs) Check a host scene for visible seams between components.

[Browse the group and check its usage](../index.html#folder=tools/scene-checks).
