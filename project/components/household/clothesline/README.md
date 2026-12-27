hangingCloth takes a group, X, a function returning line height at X, Z, width and drop in metres, two colours and a check pattern flag. Use npm run dev and /?start=drying.

Use `hangingShirt(color, seed)` for one shirt on a wire hanger.
Use `hangingLaundry(group, kind, seed, detail)` to replace the contents
of a dedicated group with washing, a clothespole or a bedcurtain.
The seed sets the dyes, patterns, lengths and hanger angles.

For new fabrics call `suspend(root, width, drop, pinned, breeze)` from
[engine/cloth.ts](../../../../engine/cloth.ts) on the cloth meshes only, or
`drape(prop, isCloth)` on a whole prop. The top edge stays fixed; frames and
widths are read from the meshes. Characters push nearby cloth aside, and a
broad wall or cupboard beside it limits the swing. This is an approximation:
folds do not collide with each other, and a body is treated as a cylinder.
`node tools-project/check-fabric.mjs` checks it.

For open roof or court lines full of washing use `washing(parent, line, items)` from
[washing/pegged.ts](../washing/pegged.ts). The line gives its ends, sag and whether it is a
cord or a pole. Each item gives its cut (sheet, shirt, trousers, bag and so on), place, size and
cloth. It draws the line, the cloth and the pegs, and lets the cloth sway.
