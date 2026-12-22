hangingCloth takes a group, X, a function returning line height at X, Z, width and drop in metres, two colours and a check pattern flag. Use npm run dev and /?start=drying.

Use `hangingShirt(color, seed)` for one shirt on a wire hanger.
Use `hangingLaundry(group, kind, seed, detail)` to replace the contents
of a dedicated group with washing, a clothespole or a bedcurtain.
The seed sets the dyes, patterns, lengths and hanger angles.

For new fabrics call `suspend(root, width, drop, pinned, breeze)` on the
cloth panels only. The origin is the support, Y points up and Z points
out of the cloth. All dimensions are metres. The shared update bends
nearby hems around the fixed top and dampens contact from walking actors.
This is an approximation. It does not solve folds against nearby furniture.
