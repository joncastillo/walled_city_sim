# The same city in Unreal, lit by ray tracing

The web game and the Unreal game show the same objects. An export step writes the web game's world out in pieces of
8 metres. A server hands them out, and Unreal fetches the ones near the player as she walks. Nothing was modelled again.
See [World in chunks](../../docs-project/unreal/chunks.md) for how it works and
[the Unreal notes](../../../unreal/Kowloon/README.md) to run it.

What changes is the light. The web game paints most of its bounced light onto the walls ahead of time. Unreal traces it
on the graphics card in every frame, so a lamp lights what it can reach and everything else falls dark.

## Side by side

Each pair is taken from the same spot, in the same direction, with the same width of view, at 2560x1440. The web
pictures come from the code on this branch at its highest settings, drawn on a development PC. The live site at
kowloon.joncastillo.dev can be a few changes older or newer.

### The alley at night

![The alley from the same spot in both games](../../docs-project/unreal/alley.webp)

In Unreal the tube over the door lights the wall, the door and the wires above. The web game keeps its wet, blue floor,
which Unreal does not have yet.

### The acupuncture clinic at night

![The clinic from the same spot in both games](../../docs-project/unreal/clinic.webp)

One ceiling lamp lights the room in Unreal, and the fan throws a real shadow on the wall.

### The street at night

![The street from the same spot in both games](../../docs-project/unreal/street.webp)

The web game is brighter and easier to read here. Unreal is the darker of the two.

### Looking up at the balconies

![The balconies from the same spot in both games](../../docs-project/unreal/facade.webp)

The caged balconies are there in both. In Unreal hardly any light reaches them at night.
