# Raised letters

`raisedLetters(face, depth, layers)` takes a board mesh painted with red characters on a pale ground and returns
a group of thin layers that make the characters stand off it, as cut acrylic. Add the group to the face's parent.

`stackLetters(face, depth, layers, edge, front)` is the stacking step alone, for a caller with its own cut-out
mask and materials: the Kam Kee board raises its gilding this way (`world/kowloon/shops/roast-pork/kam-kee-gilt.ts`).

Used by the lane clinic's name board (`world/kowloon/shops/dentist/upper-room.ts`).
