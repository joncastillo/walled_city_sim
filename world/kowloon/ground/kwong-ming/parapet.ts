import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { painted } from '../../../../materials/painted'

// The roof parapet over an added storey, in an edge's frame: x along the face, -z out, y from the first floor.
// height is the roof deck. The rendered wall itself (.42 high, z 0 to .14) belongs to the caller.
// The top of the rail stays at height + 1.12, z .06, where bedding is hung over it.

// Water that has found one way out: a dark tongue, rusty at the mouth and green where it stays damp.
let tongue: T.MeshStandardMaterial | undefined
function runs() {
  return tongue ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1, map: canvasMap(64, 256, c => {
    const r = random(661)
    const thread = (x: number, wide: number, long: number, colour: string, alpha: number) => {
      const g = c.createLinearGradient(0, 0, 0, long)
      g.addColorStop(0, 'rgba(' + colour + ',' + alpha + ')')
      g.addColorStop(.55, 'rgba(' + colour + ',' + alpha * .55 + ')')
      g.addColorStop(1, 'rgba(' + colour + ',0)')
      c.fillStyle = g
      c.fillRect(x - wide / 2, 0, wide, long)
    }
    // Threads crowd the middle, so the edges of the sheet never show.
    for (let i = 0; i < 46; i++)
      thread(32 + (r() + r() + r() - 1.5) * 34, 1 + r() * 4, 50 + r() * 200, i % 4 ? '40,33,22' : '96,58,30', .14 + r() * .24)
    for (let i = 0; i < 12; i++) thread(32 + (r() - .5) * 16, 2 + r() * 4, 30 + r() * 80, '52,68,32', .2 + r() * .2)
  }) })
}

function run(edge: T.Group, x: number, top: number, wide: number, long: number, out: number) {
  const stain = new T.Mesh(new T.PlaneGeometry(wide, long), runs())
  stain.position.set(x, top - long / 2, out)
  stain.rotation.y = Math.PI
  edge.add(tag(stain, 'lane-upper-wall'))
}

// Cement coping cast a length at a time: each has settled a little differently, and some have lost a corner.
// Its front stands .05 proud of the wall with a drip nib under it.
function coping(edge: T.Group, length: number, height: number, close: boolean, r: () => number) {
  const stone = painted('barecement', '#b4ac9a', .9), end = length + .01
  for (let x = -.01; x < end - .001;) {
    let wide = .8 + r() * .7
    if (end - x - wide < .4) wide = end - x
    // No two tops are level, which also keeps lengths that cross at a corner from flickering.
    const y = height + .455 + (r() - .5) * .012, joint = x + wide < end - .001 ? .008 : 0
    const bite = close && r() < .22 ? .07 + r() * .12 : 0, side = r() < .5 ? -1 : 1
    const mid = x + (wide - joint) / 2, long = wide - joint
    tag(box(edge, [mid, y, .079], [long, .075, .162], stone), 'lane-upper-wall')
    tag(box(edge, [mid - side * bite / 2, y, -.026], [long - bite, .075, .048], stone), 'lane-upper-wall')
    if (close) {
      tag(box(edge, [mid - side * bite / 2, y - .045, -.04], [long - bite, .016, .016], stone), 'lane-upper-wall')
      // Where the corner broke away the darker stony core shows.
      if (bite) tag(box(edge, [mid + side * (long - bite) / 2, y - .014, -.012], [bite, .046, .022],
        painted('barecement', '#6e665a', .35)), 'lane-upper-wall')
      // Water gets through the joint and marks the render under it.
      if (joint && r() < .7) run(edge, x + wide - joint / 2, height + .418, .09 + r() * .14, .18 + r() * .22, -.002)
    }
    x += wide
  }
}

// A stub of rusted pipe through the foot of the wall, mortared in, with what it has poured down the face.
function scupper(edge: T.Group, x: number, height: number, r: () => number) {
  const iron = aged('#5d4a3a'), mortar = painted('barecement', '#8c8474', .4)
  tag(box(edge, [x, height + .055, -.006], [.15, .12, .016], mortar), 'lane-upper-wall')
  tag(rod(edge, [x, height + .06, .02], [x, height + .025, -.19], .04, iron, 10), 'lane-upper-wall')
  tag(rod(edge, [x, height + .02956, -.1626], [x, height + .0245, -.193], .047, iron, 10), 'lane-upper-wall')
  // The dark of the bore, just proud of the lip.
  tag(rod(edge, [x, height + .0246, -.1924], [x, height + .0241, -.1954], .03, '#14100c', 10), 'lane-upper-wall')
  run(edge, x + (r() - .5) * .03, height - .06, .3 + r() * .16, 1.1 + r() * .45, -.004)
}

// A rail of old water pipe: posts set in mortar, never quite upright, with a socket where each rail passes.
function rail(edge: T.Group, length: number, height: number, r: () => number) {
  const iron = aged('#574436'), mortar = painted('barecement', '#8c8474', .4)
  const posts = Math.max(1, Math.round(length / 1.1))
  for (let k = 0; k <= posts; k++) {
    const x = .04 + (length - .08) * k / posts, lean = (r() - .5) * .03
    const at = (y: number) => x + lean * (y - .48) / .64
    tag(box(edge, [x, height + .496, .06], [.075, .024, .075], mortar), 'lane-upper-wall')
    tag(rod(edge, [x, height + .48, .06], [at(1.145), height + 1.145, .06], .019, iron, 8), 'lane-upper-wall')
    for (const y of [.82, 1.12])
      tag(rod(edge, [at(y) - .032, height + y, .06], [at(y) + .032, height + y, .06], .023, iron, 8), 'lane-upper-wall')
  }
  for (const y of [.82, 1.12]) tag(rod(edge, [.02, height + y, .06], [length - .02, height + y, .06], .014, iron, 8), 'lane-upper-wall')
}

// close: the face stands over the lane, so it gets the fine parts as well.
export function parapet(edge: T.Group, length: number, height: number, close: boolean, seed: number) {
  const r = random(660 + seed)
  r(); r()
  coping(edge, length, height, close, r)
  // The roof slab shows its edge under the parapet, with a shadow gap below it.
  tag(box(edge, [length / 2, height, -.014], [length, .08, .032], painted('barecement', '#8f8778', 1.1)), 'lane-upper-wall')
  tag(box(edge, [length / 2, height - .05, -.006], [length, .022, .012], '#3f3930'), 'lane-upper-wall')
  if (!close) return
  for (let x = .9; x < length - .3; x += 2.2 + r()) scupper(edge, x, height, r)
  rail(edge, length, height, r)
}
