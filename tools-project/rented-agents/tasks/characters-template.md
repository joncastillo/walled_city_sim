# Task: character faces are on hold for rented workers

Characters are now made as MetaHumans (owner, 2026-12-26). Read docs-project/textures/metahuman.md.

The MetaHuman steps run in Unreal on the owner's PC with the owner's sign-in. They cannot run on a rented machine.
The worker part of the route (a light game head from the exported files, wired into the game) is not proven yet: it
waits until the barber's MetaHuman head is in the game. This brief will be rewritten then.

## What to do

For each person below, append one line to /workspace/fable/out/status.txt:

    <key> | 0 | waiting for the MetaHuman route | nothing changed

Then exit. Do not reshape or repaint any head with the older tools in tools-project/faces. Do not install Unreal.
Do not change the game.

## People

__OBJECTS__
