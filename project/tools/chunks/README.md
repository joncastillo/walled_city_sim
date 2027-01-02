<!-- tool directory -->

# Scene exports

Export parts of the city, lights and characters for the Unreal viewer.

- [cast.mjs](cast.mjs) Writes animated characters and a list of their GLBs.
- [export.mjs](export.mjs) Writes the world out as chunks for the Unreal and web clients, from the game that host.mjs keeps open.
- [host.mjs](host.mjs) Builds the game once in a hidden Chrome and keeps it open, so that export.mjs can read the scene many times.
- [light.mjs](light.mjs) Makes a light copy of the exported alley for a phone.

[Browse the group and check its usage](../../../tools/index.html#folder=project/tools/chunks).
