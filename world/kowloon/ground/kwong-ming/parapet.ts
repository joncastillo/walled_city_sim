import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { painted } from '../../../../materials/painted'
import { dripCoping } from '../../../../components/architecture/drip-coping'

// The roof parapet over an added storey, in an edge's frame: x along the face, -z out, y from the first floor.
// height is the roof deck. The rendered wall itself (.42 high, z 0 to .14) belongs to the caller.
// The top of the rail stays at height + 1.12, z .06, where bedding is hung over it.

// Water that has found one way out: a dark tongue, rusty at the mouth and green where it stays damp. Its threads
// wander as they run down the render and fade at different heights, so no straight side or end shows.
let tongue: T.MeshStandardMaterial | undefined
function runs() {
  return tongue ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1, map: canvasMap(128, 512, c => {
    const r = random(661)
    // A soft damp bloom at the mouth, wider than it is tall.
    for (let i = 0; i < 16; i++) {
      const x = 64 + (r() - .5) * 46, y = 6 + r() * 60, wide = 8 + r() * 18
      const g = c.createRadialGradient(x, y, 0, x, y, wide)
      g.addColorStop(0, i % 3 ? 'rgba(48,40,28,.2)' : 'rgba(58,70,36,.24)')
      g.addColorStop(1, 'rgba(48,40,28,0)')
      c.fillStyle = g
      c.fillRect(x - wide, y - wide, wide * 2, wide * 2)
    }
    c.lineCap = 'round'
    // Threads crowd the middle, so the edges of the sheet never show.
    for (let i = 0; i < 70; i++) {
      let x = 64 + (r() + r() + r() - 1.5) * 52, y = r() * r() * 70
      const long = 90 + r() * 390, wide = 1 + r() * r() * 8, alpha = .1 + r() * .24
      const colour = i % 9 === 0 ? '52,68,32' : i % 4 ? '40,33,22' : '96,58,30'
      for (let k = 0; k < 14 && y < 500; k++) {
        const next = x + (r() - .5) * 3.5, down = y + long / 14
        c.strokeStyle = 'rgba(' + colour + ',' + alpha * (1 - k / 14) + ')'
        c.lineWidth = wide * (1 - k / 22)
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(next, down - wide / 2)
        c.stroke()
        x = next
        y = down
      }
    }
  }) })
}

function run(edge: T.Group, x: number, top: number, wide: number, long: number, out: number, flip = false) {
  const geometry = new T.PlaneGeometry(wide, long)
  // Every other run is mirrored, so neighbours do not repeat.
  if (flip) for (let i = 0; i < geometry.attributes.uv.count; i++) geometry.attributes.uv.setX(i, 1 - geometry.attributes.uv.getX(i))
  const stain = new T.Mesh(geometry, runs())
  stain.position.set(x, top - long / 2, out)
  stain.rotation.y = Math.PI
  edge.add(tag(stain, 'lane-upper-wall'))
}

// Cement coping cast a length at a time: each has settled a little differently, and some have lost a corner.
// Faces seen only from far off keep plain lengths. Its front stands .05 proud of the wall with a drip nib under it.
function farCoping(edge: T.Group, length: number, height: number, r: () => number) {
  const stone = painted('barecement', '#b4ac9a', .9), end = length + .01
  for (let x = -.01; x < end - .001;) {
    let wide = .8 + r() * .7
    if (end - x - wide < .4) wide = end - x
    // No two tops are level, which also keeps lengths that cross at a corner from flickering.
    const y = height + .455 + (r() - .5) * .012, joint = x + wide < end - .001 ? .008 : 0
    const mid = x + (wide - joint) / 2, long = wide - joint
    tag(box(edge, [mid, y, .079], [long, .075, .162], stone), 'lane-upper-wall')
    tag(box(edge, [mid, y, -.026], [long, .075, .048], stone), 'lane-upper-wall')
    x += wide
  }
}

// Over the lane the coping is the cast one: a top falling outward, a chipped nose and a groove that throws rain
// clear. On a longer face one stretch of nose has broken off its rusty bar. Water leaves by the joints.
function coping(edge: T.Group, length: number, height: number, seed: number, r: () => number) {
  const long = length + .02, at = .4 + r() * Math.max(0, long - 1.2)
  const cast = dripCoping(long, 6600 + seed, { back: .156, spall: long > 2 ? [at, at + .14 + r() * .2] : undefined })
  // Turned to face out over the lane. Lengths that cross at a corner sit at their own heights.
  cast.rotation.y = Math.PI
  cast.position.set(length + .01, height + .425 + r() * .006, 0)
  edge.add(tag(cast, 'lane-upper-wall'))
  for (const joint of cast.userData.joints as number[])
    if (r() < .7) run(edge, length + .01 - joint, height + .39, .1 + r() * .14, .22 + r() * .2, -.002, r() < .5)
}

// The roof slab shows its edge under the parapet, with a shadow gap below it. It was shuttered a stretch at a
// time, so no two stretches line up; here and there the cover has burst off a rusting bar.
function slabEdge(edge: T.Group, length: number, height: number, close: boolean, r: () => number) {
  const stone = painted('barecement', '#8f8778', 1.1), dark = painted('barecement', '#5a5348', .35)
  const piece = (from: number, to: number, y: number, out: number) =>
    tag(box(edge, [(from + to) / 2, y, (.002 - out) / 2], [to - from, .08, out + .002], stone), 'lane-upper-wall')
  if (!close) piece(0, length, height, .03)
  else for (let x = 0; x < length - .001;) {
    let wide = 1.1 + r() * 1.1
    if (length - x - wide < .6) wide = length - x
    const y = height + (r() - .5) * .01, out = .027 + r() * .011
    if (wide > .9 && r() < .45) {
      const a = x + .2 + r() * (wide - .65), b = a + .14 + r() * .22
      piece(x, a, y, out)
      piece(b, x + wide, y, out)
      // What is left behind the break: rough core, set back, and the bar standing in front of it.
      tag(box(edge, [(a + b) / 2, y + .008, -.004], [b - a, .064, .012], dark), 'lane-upper-wall')
      tag(rod(edge, [a - .012, y - .012, -.017], [(a + b) / 2, y - .02, -.026], .0055, aged('#70462c'), 6), 'lane-upper-wall')
      tag(rod(edge, [(a + b) / 2, y - .02, -.026], [b + .012, y - .01, -.017], .0055, aged('#70462c'), 6), 'lane-upper-wall')
      run(edge, (a + b) / 2, height - .066, b - a, .3 + r() * .35, -.003, r() < .5)
    } else piece(x, x + wide, y, out)
    x += wide
  }
  tag(box(edge, [length / 2, height - .058, -.006], [length, .022, .012], '#3f3930'), 'lane-upper-wall')
}

// A stub of rusted pipe through the foot of the wall, mortared in, with what it has poured down the face.
// On the roof side its mouth is let into a second patch of mortar, stopped with whatever washed up to it.
function scupper(edge: T.Group, x: number, height: number, r: () => number) {
  const iron = aged('#5d4a3a'), mortar = painted('barecement', '#8c8474', .4)
  tag(box(edge, [x, height + .106, -.006], [.15, .11, .016], mortar), 'lane-upper-wall')
  tag(rod(edge, [x, height + .1, .02], [x, height + .065, -.19], .04, iron, 10), 'lane-upper-wall')
  tag(rod(edge, [x, height + .06956, -.1626], [x, height + .0645, -.193], .047, iron, 10), 'lane-upper-wall')
  // The dark of the bore, just proud of the lip.
  tag(rod(edge, [x, height + .0646, -.1924], [x, height + .0641, -.1954], .03, '#14100c', 10), 'lane-upper-wall')
  tag(box(edge, [x, height + .075, .147], [.17, .13, .012], mortar), 'lane-upper-wall')
  tag(rod(edge, [x, height + .07, .152], [x, height + .07, .155], .036, '#14100c', 10), 'lane-upper-wall')
  for (let i = 0; i < 9; i++) {
    const at = x + (r() - .5) * .14, z = .17 + r() * .07, size = .008 + r() * .018
    tag(box(edge, [at, height + .003 + size / 4, z], [size, size / 2, size * (.6 + r())],
      ['#4a4034', '#6a604c', '#3c4428'][i % 3]), 'lane-upper-wall')
  }
  run(edge, x + (r() - .5) * .03, height - .07, .34 + r() * .18, 1.2 + r() * .55, -.004, r() < .5)
}

// The roof felt turns up the foot of the parapet under a sloped fillet of tar, broken at each drain mouth.
function skirting(edge: T.Group, length: number, height: number, mouths: number[]) {
  const tar = painted('barecement', '#3b3833', .6), end = length - .16
  let from = .16
  for (const to of [...mouths.map(x => x - .095), end]) {
    if (to - from > .05) {
      const shape = new T.Shape([new T.Vector2(0, 0), new T.Vector2(.07, 0), new T.Vector2(.012, .045),
        new T.Vector2(0, .095)])
      const geometry = new T.ExtrudeGeometry(shape, { depth: to - from, bevelEnabled: false })
      // The section lies out over the deck (+z); its length runs along the face.
      geometry.rotateY(-Math.PI / 2).translate(to, height + .002, .142)
      edge.add(tag(new T.Mesh(geometry, tar), 'lane-upper-wall'))
    }
    from = to + .19
  }
}

// Where the rail's posts stand along a face. Whatever is hung on the rail keeps between them.
export function railPosts(length: number) {
  const spans = Math.max(1, Math.round(length / 1.1))
  return Array.from({ length: spans + 1 }, (_, k) => .04 + (length - .08) * k / spans)
}

// A rail of old water pipe: posts set in mortar, never quite upright, with a socket where each rail passes.
// The lower pipe has sagged between them; the top one is straight enough to hang bedding over.
function rail(edge: T.Group, length: number, height: number, r: () => number) {
  const iron = aged('#574436'), mortar = painted('barecement', '#8c8474', .4)
  const feet = railPosts(length), stations: ((y: number) => number)[] = []
  for (const x of feet) {
    const lean = (r() - .5) * .045
    const at = (y: number) => x + lean * (y - .47) / .675
    stations.push(at)
    tag(rod(edge, [x, height + .462, .06], [x, height + .494, .06], .04, mortar, 7), 'lane-upper-wall')
    tag(rod(edge, [x, height + .47, .06], [at(1.145), height + 1.145, .06], .019, iron, 8), 'lane-upper-wall')
    for (const y of [.82, 1.12])
      tag(rod(edge, [at(y) - .032, height + y, .06], [at(y) + .032, height + y, .06], .023, iron, 8), 'lane-upper-wall')
  }
  for (const y of [.82, 1.12]) {
    let from: [number, number, number] = [.02, height + y, .06]
    const to = (next: [number, number, number]) => {
      tag(rod(edge, from, next, .014, iron, 8), 'lane-upper-wall')
      from = next
    }
    for (let k = 0; k < feet.length; k++) {
      if (k && y < 1) {
        const sag = r() * r() * .03
        to([(stations[k - 1](y) + stations[k](y)) / 2, height + y - sag, .06 + (r() - .5) * .016])
      }
      to([stations[k](y), height + y, .06])
    }
    to([length - .02, height + y, .06])
  }
}

// close: the face stands over the lane, so it gets the fine parts as well.
export function parapet(edge: T.Group, length: number, height: number, close: boolean, seed: number) {
  const r = random(660 + seed)
  r(); r()
  if (close) coping(edge, length, height, seed, r)
  else farCoping(edge, length, height, r)
  slabEdge(edge, length, height, close, r)
  if (!close) return
  const mouths: number[] = []
  for (let x = .9; x < length - .3; x += 2.2 + r()) {
    mouths.push(x)
    scupper(edge, x, height, r)
  }
  skirting(edge, length, height, mouths)
  rail(edge, length, height, r)
}
