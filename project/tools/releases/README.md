<!-- tool directory -->

# Game and site releases

Prepare scenery, validate delivery files and publish reviewed builds.

Example from the checkout root

    npm run release:site:check

- [make-ready.mjs](../make-ready.mjs) Prebuild the scene packs for a selected detail tier.
- [publish-site.mjs](../publish-site.mjs) Build and deploy the welcome page, developer notes and progress board.
- [publish.mjs](../publish.mjs) Check the release source and publish the game and verified scenery.
- [check-ready.mjs](../check-ready.mjs) Check published scene files and compare them with a prepared export.

Review the command before use. This group can change hosted data or infrastructure.

[Browse the group and check its usage](../../../tools/index.html#folder=project/tools/releases).
