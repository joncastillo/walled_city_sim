import * as T from 'three'
import { box, random, rod } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { painted } from '../../../../materials/painted'
import { dripCoping } from '../../../../components/architecture/drip-coping'
import { mortarCollar } from '../../../../components/architecture/mortar-collar'
import { slabEdgeStrip } from '../../../../components/architecture/slab-edge'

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

let dark: T.MeshStandardMaterial | undefined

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
  // The mortar bed it was laid on, just inside both faces of the wall: without it daylight shows underneath.
  // Its height differs by face, so two beds crossing at a corner never share a plane.
  const low = height + .4194 + (seed % 7) * .0001, high = cast.position.y + .0035
  tag(box(edge, [length / 2, (low + high) / 2, .0708], [length - .008, high - low, .1375],
    painted('barecement', '#6f695c', .5)), 'lane-upper-wall')
  // The runs stop above the slab edge.
  for (const joint of cast.userData.joints as number[])
    if (r() < .7) run(edge, length + .01 - joint, height + .39, .1 + r() * .14, .22 + r() * .12, -.002, r() < .5)
  // Rust from the bare bar has its own run under the broken stretch.
  if (long > 2) run(edge, length + .01 - (at + .1), height + .39, .2, .34, -.003)
}

// The roof slab shows its edge under the parapet. It was shuttered a stretch at a time, so no two stretches line
// up; here and there the cover has burst off a rusting bar.
function slabEdge(edge: T.Group, length: number, height: number, close: boolean, seed: number, r: () => number) {
  if (!close) {
    tag(box(edge, [length / 2, height, -.014], [length, .08, .032], painted('barecement', '#8f8778', 1.1)), 'lane-upper-wall')
    return
  }
  for (let x = 0; x < length - .001;) {
    let wide = 1.1 + r() * 1.1
    if (length - x - wide < .6) wide = length - x
    const y = height + (r() - .5) * .01, out = .027 + r() * .011, end = x + wide
    let spall: [number, number] | undefined
    if (wide > .9 && r() < .45) {
      const a = x + .2 + r() * (wide - .65)
      spall = [a, a + .14 + r() * .22]
    }
    // A thin open joint between pours.
    const strip = slabEdgeStrip(x, end < length - .001 ? end - .004 : end, seed * 31 + Math.round(x * 100), { out, spall })
    strip.position.y = y
    edge.add(tag(strip, 'lane-upper-wall'))
    if (spall) {
      const [a, b] = spall, mid = (a + b) / 2, iron = aged('#70462c')
      tag(rod(edge, [a - .012, y - .012, -.017], [mid, y - .02, -.026], .0055, iron, 6), 'lane-upper-wall')
      tag(rod(edge, [mid, y - .02, -.026], [b + .012, y - .01, -.017], .0055, iron, 6), 'lane-upper-wall')
      run(edge, mid, height - .046, b - a, .3 + r() * .35, -.003, r() < .5)
    }
    x = end
  }
}

// A stub of old water pipe through the foot of the wall, mortared in, with what it has poured down the face and the
// lime it has left hanging from its lip. On the roof side its mouth is let into a second patch of mortar, stopped
// with whatever washed up to it.
function scupper(edge: T.Group, x: number, height: number, r: () => number) {
  const iron = aged('#5d4a3a'), seed = Math.floor(r() * 1e6)
  const patch = (z: number, y: number, hole: number, wide: number, high: number, turn: number) => {
    const collar = mortarCollar(hole, wide, high, .016, seed + turn)
    collar.position.set(x, height + y, z)
    collar.rotation.y = turn
    edge.add(tag(collar, 'lane-upper-wall'))
  }
  patch(-.001, .098, .037, .095, .05, Math.PI)
  patch(.141, .07, .036, .088, .062, 0)
  // Outer skin from the wall to a split, uneven lip, then the wall of the pipe turned back into the bore.
  const from = new T.Vector3(x, height + .098, -.001), to = new T.Vector3(x, height + .066, -.19)
  const long = from.distanceTo(to), way = to.clone().sub(from).normalize()
  const lathe = (profile: [number, number][], material: T.Material) => {
    const geometry = new T.LatheGeometry(profile.map(([radius, up]) => new T.Vector2(radius, up)), 16)
    const { position, uv } = geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const up = position.getY(i)
      if (up > long - .02) {
        const a = Math.atan2(position.getZ(i), position.getX(i))
        position.setY(i, up - .006 * Math.max(0, Math.sin(a * 3 + seed)) - .002 * Math.sin(a * 7))
      }
      uv.setXY(i, uv.getX(i) * .3, up / .9)
    }
    geometry.computeVertexNormals()
    const pipe = new T.Mesh(geometry, material)
    pipe.position.copy(from)
    pipe.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), way)
    edge.add(tag(pipe, 'lane-upper-wall'))
  }
  lathe([[.036, 0], [.036, long - .034], [.041, long - .032], [.041, long - .004], [.038, long], [.032, long - .002]], iron)
  lathe([[.032, long - .002], [.029, long - .02], [.028, .03], [.001, .03]], dark ??= new T.MeshStandardMaterial(
    { color: '#17120d', roughness: 1 }))
  // Lime has crusted under the low side of the mouth, with a short drip or two.
  const lime = painted('barecement', '#857d69', .3)
  for (let i = 0; i < 3; i++) {
    const across = (i - 1) * .008 + (r() - .5) * .007, drop = .006 + r() * r() * .028
    const point = new T.Mesh(new T.ConeGeometry(.0025 + r() * .0025, drop, 6), lime)
    point.rotation.x = Math.PI
    point.position.set(x + across, height + .027 + Math.abs(across) * .3 - drop / 2, -.183 + r() * .006)
    edge.add(tag(point, 'lane-upper-wall'))
  }
  tag(rod(edge, [x, height + .07, .1415], [x, height + .07, .1425], .035, '#14100c', 10), 'lane-upper-wall')
  for (let i = 0; i < 9; i++) {
    const at = x + (r() - .5) * .14, z = .17 + r() * .07, size = .008 + r() * .018
    tag(box(edge, [at, height + .003 + size / 4, z], [size, size / 2, size * (.6 + r())],
      ['#4a4034', '#6a604c', '#3c4428'][i % 3]), 'lane-upper-wall')
  }
  run(edge, x + (r() - .5) * .03, height - .046, .34 + r() * .18, 1.2 + r() * .55, -.004, r() < .5)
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

// A rail of old water pipe, screwed together with tees: posts set in mortar, never quite upright. Some lengths
// keep their paint and some have gone to rust. The lower pipe has sagged; the top one is straight enough to hang
// bedding over.
function rail(edge: T.Group, length: number, height: number, seed: number, r: () => number) {
  const tones = ['#574436', '#4f4b42', '#5c6056', '#6a4330']
  const main = Math.floor(r() * 3), pipe = () => aged(tones[r() < .7 ? main : Math.floor(r() * tones.length)])
  const rust = aged('#6a4330'), wire = painted('barecement', '#8f8a7d', .2)
  const part = (from: [number, number, number], to: [number, number, number], radius: number, finish: T.Material,
    sides = 10) => tag(rod(edge, from, to, radius, finish, sides), 'lane-upper-wall')
  const feet = railPosts(length), stations: ((y: number) => number)[] = []
  for (const [k, x] of feet.entries()) {
    const lean = (r() - .5) * .045
    const at = (y: number) => x + lean * (y - .47) / .675
    stations.push(at)
    const foot = mortarCollar(.0145, .048, .046, .022, seed * 17 + k)
    foot.rotation.x = -Math.PI / 2
    foot.position.set(x, height + .468, .06)
    edge.add(tag(foot, 'lane-upper-wall'))
    part([x, height + .47, .06], [at(1.14), height + 1.14, .06], .0145, pipe())
    // A screwed cap on the head of the post.
    part([at(1.135), height + 1.135, .06], [at(1.158), height + 1.158, .06], .0175, rust, 8)
    for (const y of [.82, 1.12]) {
      const cx = at(y)
      part([cx - .027, height + y, .06], [cx + .027, height + y, .06], .0172, rust)
      for (const s of [-.027, .023]) part([cx + s, height + y, .06], [cx + s + .006, height + y, .06], .0192, rust)
      part([at(y - .03), height + y - .03, .06], [at(y - .013), height + y - .013, .06], .0185, rust)
      // Here and there a loose tee has been lashed up with a few turns of wire.
      if (k && k < feet.length - 1 && r() < .3) for (let i = 0; i < 4; i++) {
        const turn = new T.Mesh(new T.TorusGeometry(.0158, .0017, 5, 12), wire)
        turn.position.set(cx + .037 + i * .0042, height + y, .06)
        turn.rotation.set((r() - .5) * .25, Math.PI / 2 + (r() - .5) * .25, 0)
        edge.add(tag(turn, 'lane-upper-wall'))
      }
    }
  }
  for (const y of [.82, 1.12]) {
    let from: [number, number, number] = [.012, height + y, .06]
    let finish = pipe()
    const to = (next: [number, number, number]) => {
      part(from, next, .0136, finish)
      from = next
    }
    for (let k = 0; k < feet.length; k++) {
      if (k && y < 1) {
        const sag = r() * r() * .03
        to([(stations[k - 1](y) + stations[k](y)) / 2, height + y - sag, .06 + (r() - .5) * .016])
      }
      to([stations[k](y), height + y, .06])
      // A new length of pipe starts at some of the tees.
      if (r() < .4) finish = pipe()
    }
    to([length - .012, height + y, .06])
  }
}

// close: the face stands over the lane, so it gets the fine parts as well.
export function parapet(edge: T.Group, length: number, height: number, close: boolean, seed: number) {
  const r = random(660 + seed)
  r(); r()
  if (close) coping(edge, length, height, seed, r)
  else farCoping(edge, length, height, r)
  slabEdge(edge, length, height, close, seed, r)
  if (!close) return
  const mouths: number[] = []
  for (let x = .9; x < length - .3; x += 2.2 + r()) {
    mouths.push(x)
    scupper(edge, x, height, r)
  }
  skirting(edge, length, height, mouths)
  rail(edge, length, height, seed, r)
}
