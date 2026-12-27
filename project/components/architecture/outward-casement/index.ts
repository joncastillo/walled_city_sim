import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'

export type CasementLook = { paint: T.Material, glass: T.Material, putty: T.Material, iron: T.Material, patch: T.Material }

// Old timber casements hung in a barred opening and opening outward, seen from the room. The opening is `wide` by
// `high`, centred on x = 0 with its foot on y = 0; the room is on +z. One leaf stands open and one pane is boarded
// with card. Parts stop 2 mm short of the reveal.
export function outwardCasement(wide: number, high: number, look: CasementLook, seed: number) {
  const r = random(seed), g = new T.Group()
  const fit = wide - .004, top = high - .002, post = .044, transom = high - .33
  const leaves = Math.max(2, Math.round(fit / .42)), span = (fit - post * 2) / leaves
  // The frame: two jambs, then head, transom and foot between them.
  for (const s of [-1, 1]) box(g, [s * (fit - post) / 2, (top + .002) / 2, 0], [post, top - .002, .05], look.paint)
  for (const [y, deep] of [[.02, .052], [transom, .058], [top - .019, .048]]) box(g, [0, y, 0], [fit - post * 2, .036, deep], look.paint)

  // A leaf or a top light: stiles, rails, glazing bars and a pane in its putty between each pair.
  const sash = (holder: T.Object3D, x: number, w: number, y: number, h: number, bars: number, boarded: number) => {
    const rail = .032
    for (const s of [-1, 1]) box(holder, [x + s * (w - rail) / 2, y + h / 2, 0], [rail, h, .03], look.paint)
    for (const at of [y + rail / 2, y + h - rail / 2]) box(holder, [x, at, 0], [w - rail * 2, rail, .028], look.paint)
    const clear = (h - rail * 2 - bars * .018) / (bars + 1)
    for (let i = 0; i <= bars; i++) {
      const low = y + rail + i * (clear + .018)
      if (i) box(holder, [x, low - .009, 0], [w - rail * 2, .018, .022], look.paint)
      box(holder, [x, low + clear / 2, -.004], [w - rail * 2, clear, .004], i === boarded ? look.patch : look.glass)
      box(holder, [x, low + .005, .004], [w - rail * 2 - .004, .008, .006], look.putty)
    }
  }
  const open = Math.floor(r() * leaves), patched = (open + 1) % leaves
  for (let i = 0; i < leaves; i++) {
    const left = -fit / 2 + post + i * span, w = span - .006
    // Hung on the side nearer the jamb, so an open leaf swings clear of its neighbours.
    const side = i < leaves / 2 ? -1 : 1, pivot = new T.Group()
    pivot.position.set(left + span / 2 + side * w / 2, 0, -.012)
    if (i === open) pivot.rotation.y = -side * 1.2
    pivot.position.z += i === open ? -.006 : .012
    sash(pivot, -side * w / 2, w, .041, transom - .062, 2, i === patched ? 1 : -1)
    g.add(pivot)
    // The fastener sits on the meeting stile, and two butt hinges on the hung one.
    const catchAt = -side * (w - .016)
    rod(pivot, [catchAt, transom * .46, .014], [catchAt, transom * .46, .034], .007, look.iron, 8)
    box(pivot, [catchAt, transom * .46 - .022, .032], [.012, .056, .007], look.iron)
    for (const y of [.14, transom - .14]) rod(pivot, [0, y - .035, .017], [0, y + .035, .017], .006, look.iron, 8)
    // The top lights are fixed.
    sash(g, left + span / 2, w, transom + .02, top - transom - .059, 0, -1)
  }
  // Mullions between the top lights.
  for (let i = 1; i < leaves; i++) box(g, [-fit / 2 + post + i * span, (transom + top - .037) / 2, 0], [.004, top - transom - .06, .04], look.paint)
  return g
}
