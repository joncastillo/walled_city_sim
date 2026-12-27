// What the shell (brothel-finish.ts) leaves off the 2/F brothel's south wall and the two toilets standing in it:
// timber casings round the windows, the toilet light switches on their tin conduit, and the wear that belongs there.
// No photo or note shows this wall, so all of it is inferred.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { weather } from '../../../../components/architecture/b1-parts/weather'
import { rod } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { floorY, inner, toiletDoor, toilets } from './plan'
import { wholeFloor } from './rooms/whole-floor'

const floor = floorY(2)
// The shell stands its wall skins this far into the room.
const lift = .004
const west = toilets[0].west, east = toilets[1].east, front = toilets[0].north
const windows = wholeFloor.windows.filter(w => w.side === 'south')
  .map(w => ({ from: inner.west + w.from, to: inner.west + w.to, sill: w.sill, head: w.head }))

const f = (n: number) => n.toFixed(4)
const [first, second] = toilets.map(t => (t.west + t.east) / 2)
// The switches sit between the two doors; hands miss them and mark the plaster beside each latch side.
const switchAt = { x: (first + second) / 2, h: 1.34 }
const touched = [[switchAt.x - .02, 1.3], [first + toiletDoor / 2 + .12, 1.08], [second + toiletDoor / 2 + .1, 1.1]]

// Rain gets past old casements: brown runs from the two ends of each sill, a damp bloom between them with a tide
// line, and black mould in the corners above. The toilet walls take up water from the wet floors behind them.
const wear = `
  float h = wearAt.y - ${f(floor)};
  float ragged = wFbm(wearAt * 19.) - .5;
  if (wearAt.z > ${f(inner.south - .03)} && wearUp.z < -.5) {
    float runs = 0., bloom = 0., rim = 0., mould = 0.;
    ${windows.map(w => `{
      float below = ${f(w.sill - .085)} - h;
      for (int k = 0; k < 2; k++) {
        float start = k == 0 ? ${f(w.from + .025)} : ${f(w.to - .025)};
        float x = wearAt.x - start - (wNoise(vec3(h * 9., start, 1.)) - .5) * .045;
        float wide = .012 + .03 * smoothstep(0., .4, below);
        float streak = .55 + .9 * wNoise(vec3(wearAt.x * 160., h * 7., 3.));
        runs = max(runs, (1. - smoothstep(wide * .35, wide, abs(x))) * step(0., below) * (1. - smoothstep(.3, .75, below)) * streak);
      }
      vec2 off = vec2((wearAt.x - ${f((w.from + w.to) / 2)}) / ${f((w.to - w.from) * .56)}, below / .34);
      float reach = length(off) + ragged * .9 + (wNoise(wearAt * 61.) - .5) * .08;
      bloom = max(bloom, step(0., below) * (1. - smoothstep(.93, .97, reach)));
      // Each soaking dries to its own line inside the last.
      rim = max(rim, step(0., below) * max(1. - smoothstep(.012, .045, abs(reach - .94)),
        .65 * (1. - smoothstep(.01, .035, abs(reach - .66 - (wNoise(wearAt * 23.) - .5) * .16)))));
      vec2 corner = vec2(min(abs(wearAt.x - ${f(w.from - .06)}), abs(wearAt.x - ${f(w.to + .06)})), (h - ${f(w.sill)}) * .7);
      mould = max(mould, 1. - smoothstep(.03, .17, length(corner) + ragged * .25));
    }`).join('\n    ')}
    diffuseColor.rgb *= mix(vec3(1.), vec3(.76, .64, .48), bloom * (.45 + .9 * wFbm(wearAt * 13.)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .04, .017), clamp(rim * .5 + runs * .65, 0., .8));
    float speck = smoothstep(.5, .72, wFbm(wearAt * 75.));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .016, .01), mould * speck * .9);
  }
  if (wearAt.x > ${f(west - .02)} && wearAt.x < ${f(east + .02)} && wearAt.z < ${f(inner.south - .015)}) {
    float top = .27 + (wFbm(wearAt * 4.3) - .5) * .3 + ragged * .06;
    float wet = 1. - smoothstep(top - .012, top + .012, h);
    float salt = (1. - smoothstep(.008, .04, abs(h - top - .012))) * smoothstep(.34, .62, wFbm(wearAt * 47.));
    diffuseColor.rgb *= mix(vec3(1.), vec3(.66, .57, .46), wet);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .45, .37), salt * .75);
    wearBump += .0012 * salt;
    float grime = 0.;
    ${touched.map(([x, y]) => `grime = max(grime, 1. - smoothstep(.02, .1, length((vec2(wearAt.x, h) - vec2(${f(x)}, ${f(y)})) * vec2(1.3, .8)) + ragged * .08));`).join('\n    ')}
    // Finger smears dragged sideways and down, not an even cloud.
    grime *= smoothstep(.38, .68, wFbm(vec3((wearAt.x + h * .5) * 38., (h - wearAt.x * .25) * 150., 5.)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.04, .022, .016), grime * .7);
  }
`

/** A board between two corners on a wall facing north, its face proud of the plaster, with the grain along it. */
function board(g: T.Object3D, finish: T.Material, x0: number, x1: number, y0: number, y1: number, wall: number, thick: number) {
  const size = new T.Vector3(x1 - x0, y1 - y0, thick), at = new T.Vector3((x0 + x1) / 2, floor + (y0 + y1) / 2, wall - thick / 2)
  const shape = new RoundedBoxGeometry(size.x, size.y, size.z, 2, .004)
  const position = shape.attributes.position, uv = shape.attributes.uv, flat = size.x > size.y
  // The shell's timber picture covers 1.8 m.
  for (let i = 0; i < uv.count; i++) {
    const x = position.getX(i) + at.x, y = position.getY(i) + at.y, z = position.getZ(i)
    uv.setXY(i, (flat ? x : y) / 1.8, ((flat ? y : x) + z) / 1.8)
  }
  const mesh = new T.Mesh(shape, finish)
  mesh.position.copy(at)
  g.add(mesh)
}

// Flat boards with the head running over the jambs, an apron under the sill and the nails that hold them. The curtain
// hangs inside the opening, clear of them.
function casings(g: T.Object3D, timber: T.Material, iron: T.Material) {
  const wall = inner.south - lift
  for (const w of windows) {
    // The eastern window starts hard against the toilet wall, so its casing dies into that.
    const clear = (x: number) => x > west && x < east ? (x < (west + east) / 2 ? west - lift : east + lift) : x
    const run = (x0: number, x1: number, y0: number, y1: number, thick: number) => {
      const a = clear(x0), b = clear(x1)
      if (b - a > .012) board(g, timber, a, b, y0, y1, wall, thick)
    }
    run(w.from - .055, w.from, w.sill, w.head, .016)
    run(w.to, w.to + .055, w.sill, w.head, .016)
    run(w.from - .068, w.to + .068, w.head, w.head + .062, .021)
    run(w.from - .03, w.to + .03, w.sill - .085, w.sill - .035, .014)
    for (const [x, y, thick] of [
      ...[w.from - .028, w.to + .028].flatMap(x => [[x, w.sill + .09, .016], [x, (w.sill + w.head) / 2, .016], [x, w.head - .09, .016]]),
      ...[w.from + .04, (w.from + w.to) / 2, w.to - .04].flatMap(x => [[x, w.head + .03, .021], [x, w.sill - .06, .014]]),
    ]) if (clear(x) === x) rod(g, [x, floor + y, wall - thick], [x, floor + y, wall - thick - .0025], .0045, iron, 8)
  }
}

// A tin conduit saddled along the toilet wall under the beam, dropping to a wooden block with one tumbler switch for
// each toilet's lamp, like the switch on the north wall.
function switching(g: T.Object3D, timber: T.Material, bakelite: T.Material, tin: T.Material, iron: T.Material) {
  const wall = front - lift, z = wall - .011, high = floor + 2.3, { x } = switchAt, y = floor + switchAt.h
  const from = west + .06, to = east - .06
  rod(g, [from, high, z], [to, high, z], .009, tin, 10)
  rod(g, [x, high, z], [x, y + .06, z], .009, tin, 10)
  // Each run ends where it goes through the wall into a toilet.
  for (const end of [from, to]) rod(g, [end, high, z - .001], [end, high, wall], .014, tin, 12)
  rod(g, [x, high, z - .016], [x, high, wall], .028, bakelite, 20)
  const saddle = (sx: number, sy: number, upright: boolean) => {
    const size: [number, number, number] = upright ? [.042, .013, .022] : [.013, .042, .022]
    const clip = new T.Mesh(new T.BoxGeometry(...size), iron)
    clip.position.set(sx, sy, wall - .011)
    g.add(clip)
  }
  for (let sx = from + .2; sx < to - .1; sx += .46) saddle(sx, high, false)
  for (const sy of [floor + 1.62, floor + 2.02]) saddle(x, sy, true)
  board(g, timber, x - .085, x + .085, switchAt.h - .062, switchAt.h + .062, wall, .018)
  for (const side of [-1, 1]) {
    const sx = x + side * .039, face = wall - .018
    for (const [r, deep] of [[.031, .008], [.027, .017], [.012, .026]]) rod(g, [sx, y, face], [sx, y, face - deep], r, bakelite, 20)
    // One lamp on, one off.
    rod(g, [sx, y, face - .026], [sx, y + side * .017, face - .043], .0042, iron, 8)
    for (const dy of [-.047, .047]) rod(g, [sx, y + dy, face], [sx, y + dy, face - .003], .0048, iron, 10)
  }
}

/** Adds the south wall's details to the brothel's shell. finish gives the shell's own painted surfaces by name. */
export function brothelSouthWall(shell: T.Object3D, finish: (name: string) => T.Material | undefined) {
  const skin = shell.getObjectByName('sh2-wall-south'), timber = finish('sh2-paint'), bakelite = finish('sh2-switch')
  if (!skin || !timber || !bakelite) return
  weather(skin, 'br-south', wear, name => name === 'sh2-wall')
  const iron = aged('#4d3a2c'), tin = aged('#77746a')
  for (const [doc, build] of [
    ['room-window', (g: T.Object3D) => casings(g, timber, iron)],
    ['room-switch', (g: T.Object3D) => switching(g, timber, bakelite, tin, iron)],
  ] as const) {
    const g = new T.Group()
    build(g)
    g.traverse(o => {
      if (!(o instanceof T.Mesh)) return
      o.userData.excludeFromBake = true
      o.castShadow = o.receiveShadow = true
      tag(o, doc)
    })
    shell.add(g)
  }
}
