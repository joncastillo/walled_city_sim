# Mahjong table

mahjongTable(stools) stands on the origin: a 0.8 m table, top at 0.72 m, laid for a game in progress, with stools
(components/props/stool, seat at 0.435 m) at the given [x, z] places. mahjongPlayers in players.ts sits four people
on them.

- index.ts: table, drawers, folding legs and where every tile lies
- tiles.ts: tile bodies and the painted face sheet
- felt.ts: worn baize
- things.ts: dice, counters, tea and ashtray

Sizes are estimated from the Grand Panorama section drawings (P61 to P66), which give no true scale. The drawing
supports a table, stools and four seated players; the laid tiles and small things are inferred.
Run npm run dev and open /?preview=mahjong.
