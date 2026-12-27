// The clinic's fit-out over its flat surfaces: glazed cove tiles at the foot of the walls, a rounded capping on the
// dado, worn door sills, the dirt and shade where planes meet, trodden paths in the floor and the fan's wiring.
// No photo shows this room. All of it is inferred from common work of the period.
// Nothing here goes into the light bake, so the floor's baked mesh count does not change.
import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { clamp, fbm, smooth } from '../../../../materials/lattice-noise'
import { dado } from './wall-pictures/clinic'
import { acupunctureClinic } from './rooms/acupuncture-clinic'

type V3 = [number, number, number]
type Hole = { from: number, to: number, sill: number, head: number }
// One straight length of wall: where it starts, its direction, and the opening in it, measured along it.
export type Run = { a: [number, number], dx: number, dz: number, length: number, hole?: Hole }
export type FitoutShell = {
  west: number, east: number, north: number, south: number, floor: number, ceiling: number,
  washroom: { east: number, north: number, doorFrom: number, doorTo: number },
  door: { from: number, to: number },
}

// The room's own faces stand this far proud of the structure, as in clinic-finish.ts.
const lift = .003
// Across a section: how far out from the wall, and how high.
type Profile = [number, number][]

function picture(width: number, height: number, texel: (u: number, v: number) => number[]) {
  const data = new Uint8Array(width * height * 4)
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++)
    data.set(texel((i + .5) / width, (j + .5) / height).map(c => clamp(c, 0, 255)), (j * width + i) * 4)
  const map = new T.DataTexture(data, width, height)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}

function makeFinishes() {
  // Speckle fired into a glaze, and the dirt settled on it. It tints whatever colour it lies on.
  const mottle = picture(128, 128, (u, v) => {
    const cloud = fbm(u, v, 5, 5, 611, 4), fleck = smooth(.64, .78, fbm(u, v, 48, 48, 613, 2))
    const c = 255 * (.8 + cloud * .3) * (1 - fleck * .4)
    return [c, c * .98, c * .94, 255]
  })
  mottle.colorSpace = T.SRGBColorSpace
  mottle.wrapS = mottle.wrapT = T.RepeatWrapping
  const skin = (color: string, roughness: number, metalness = 0) =>
    new T.MeshStandardMaterial({ color, map: mottle, roughness, metalness })
  const shade = (map: T.Texture, opacity: number) => new T.MeshBasicMaterial({ color: '#140e08', map, opacity,
    transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 })
  return {
    // Dark skirting glazes, with a cement patch where a piece has gone.
    cove: [skin('#2c322c', .22), skin('#353a30', .3), skin('#252b28', .26), skin('#77705f', .93)],
    cap: [skin('#a8a48c', .2), skin('#989478', .28), skin('#b4ae92', .24), skin('#857c6a', .92)],
    stone: skin('#77736a', .55),
    bakelite: skin('#2a1c14', .3), board: skin('#6a4a30', .5), brass: skin('#9a7c3e', .42, .7),
    flex: skin('#6f6552', .8),
    cotton: skin('#d6d0bc', 1), stick: skin('#b79a6c', .85), char: skin('#1c1713', .9),
    // Strongest at v = 0, the line where two planes meet.
    corner: shade(picture(4, 64, (_, v) => [255, 255, 255, 255 * (1 - v) ** 2]), .5),
    foot: shade(picture(64, 64, (u, v) => [255, 255, 255, 255 * smooth(0, .3, Math.min(u, 1 - u)) * smooth(0, .3, Math.min(v, 1 - v))]), .46),
  }
}
let made: ReturnType<typeof makeFinishes> | undefined

/** A section swept along a run from one distance to another, smooth across and closed at both ends. `back` lists the
 *  points that close the section against the wall and floor. */
function sweep(run: Run, floor: number, from: number, to: number, profile: Profile, back: Profile = []) {
  const { a, dx, dz } = run
  const position: number[] = [], normal: number[] = [], uv: number[] = [], index: number[] = []
  const vertex = (s: number, out: number, y: number, n: V3, u: number, v: number) => {
    position.push(a[0] + dx * s + dz * (lift + out), floor + y, a[1] + dz * s - dx * (lift + out))
    normal.push(...n)
    uv.push(u, v)
    return position.length / 3 - 1
  }
  // The section's own normal at each point, from its neighbours.
  const lean = profile.map((_, k) => {
    const [o0, y0] = profile[Math.max(0, k - 1)], [o1, y1] = profile[Math.min(profile.length - 1, k + 1)]
    const long = Math.hypot(o1 - o0, y1 - y0), out = (y0 - y1) / long, up = (o1 - o0) / long
    return [dz * out, up, -dx * out] as V3
  })
  let round = 0
  const rows = profile.map(([out, y], k) => {
    if (k) round += Math.hypot(out - profile[k - 1][0], y - profile[k - 1][1])
    return [vertex(from, out, y, lean[k], from / .2, round / .2), vertex(to, out, y, lean[k], to / .2, round / .2)]
  })
  for (let k = 0; k + 1 < rows.length; k++) {
    const [upFrom, upTo] = rows[k], [lowFrom, lowTo] = rows[k + 1]
    index.push(lowTo, lowFrom, upFrom, lowTo, upFrom, upTo)
  }
  const end = [...profile, ...back]
  for (const [s, way] of [[from, -1], [to, 1]]) {
    const ring = end.map(([out, y]) => vertex(s, out, y, [dx * way, 0, dz * way], out / .2, y / .2))
    for (let k = 1; k + 1 < ring.length; k++)
      index.push(ring[0], ring[way < 0 ? k : k + 1], ring[way < 0 ? k + 1 : k])
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  shape.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(index)
  return shape
}

// The stretches of a run clear of its opening, for work between two heights.
function clear(run: Run, low: number, high: number, start: number, end: number) {
  const { hole } = run
  if (!hole || hole.sill > high || hole.head < low) return [[start, end]]
  // Door casings are wider than the window frames.
  const margin = hole.sill > 0 ? .03 : .058
  return [[start, Math.min(end, hole.from - margin)], [Math.max(start, hole.to + margin), end]].filter(([a, b]) => b - a > .012)
}

// A flat four-cornered patch with its picture's (0, 0) at the first corner and (1, 0) at the second.
function patch(corners: V3[], uvs = [0, 0, 1, 0, 1, 1, 0, 1]) {
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(corners.flat(), 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  shape.setIndex([0, 1, 2, 0, 2, 3])
  shape.computeVertexNormals()
  return shape
}

// The floor's own history, one picture over the whole room: the way from the door to the desk, couch and washroom
// polished dull and pale, chair scrapes, splashes at the washstand and grit where the mop does not reach.
function wearMap(width: number, depth: number) {
  const scale = 256
  return canvasMap(Math.round(width * scale), Math.round(depth * scale), c => {
    const r = random(7309)
    const blot = (x: number, z: number, radius: number, ink: string, alpha: number) => {
      const fade = c.createRadialGradient(x * scale, z * scale, 0, x * scale, z * scale, radius * scale)
      fade.addColorStop(0, `rgba(${ink},${alpha})`)
      fade.addColorStop(1, `rgba(${ink},0)`)
      c.fillStyle = fade
      c.fillRect((x - radius) * scale, (z - radius) * scale, radius * 2 * scale, radius * 2 * scale)
    }
    // Places are in the room's own metres, east and south of its north-west corner, as the furniture's are.
    const paths: [number, number][][] = [
      [[.68, .05], [.95, .8], [1.55, 1.5], [2.05, 2.3], [2.2, 2.85]],
      [[.95, .8], [1.7, 1.15], [2.45, 1.35]],
      [[.95, .8], [.75, 1.55], [.6, 2.18]],
    ]
    for (const path of paths) for (let k = 0; k + 1 < path.length; k++) {
      const [x0, z0] = path[k], [x1, z1] = path[k + 1], steps = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / .05)
      for (let i = 0; i < steps; i++) {
        const t = i / steps
        blot(x0 + (x1 - x0) * t + (r() - .5) * .2, z0 + (z1 - z0) * t + (r() - .5) * .2, .07 + r() * .1, '168,152,124', .035 + r() * .03)
      }
    }
    // The door is where the street's dirt comes off the shoes.
    for (let i = 0; i < 70; i++) blot(.68 + (r() - .5) * .7, r() * r() * .6, .02 + r() * .07, '34,24,14', .1 + r() * .18)
    // Grit and old mop water along the walls, thickest in the corners.
    for (let i = 0; i < 520; i++) {
      const along = i % 3 ? r() : r() ** 3 * .5, t = i % 2 ? along : 1 - along, off = r() ** 2 * .14, side = i % 4
      const x = side < 2 ? t * width : side === 2 ? off : width - off
      const z = side < 2 ? (side ? depth - off : off) : t * depth
      blot(x, z, .012 + r() * .05, '30,22,12', .14 + r() * .22)
    }
    // Drips and their lime rings under the washstand.
    for (let i = 0; i < 26; i++) {
      const x = .12 + r() * .34, z = .92 + r() * .42, radius = .006 + r() * .018
      blot(x, z, radius * 2, '24,20,16', .28)
      c.strokeStyle = `rgba(196,188,166,${.12 + r() * .2})`
      c.lineWidth = 1
      c.beginPath()
      c.arc(x * scale, z * scale, radius * scale, 0, Math.PI * 2)
      c.stroke()
    }
    // The chair scrapes back from the desk, and the couch is dragged out to sweep.
    for (let i = 0; i < 90; i++) {
      const couch = i % 3 === 0
      const x = couch ? 2.5 + r() * .12 : 2.75 + (r() - .5) * .6, z = couch ? .45 + r() * 1.7 : 2.6 + (r() - .5) * .45
      c.strokeStyle = r() < .6 ? `rgba(190,178,150,${.1 + r() * .22})` : `rgba(18,12,8,${.2 + r() * .3})`
      c.lineWidth = .7 + r() * 1.3
      c.beginPath()
      c.moveTo(x * scale, z * scale)
      c.quadraticCurveTo((x + (r() - .5) * .12) * scale, (z + r() * .08) * scale, (x + (r() - .5) * .09) * scale, (z + .05 + r() * .14) * scale)
      c.stroke()
    }
  })
}

/** Fits out the clinic's flat surfaces. `runs` are its wall faces in the order clinic-finish.ts draws them. */
export function clinicFitout(parent: T.Object3D, room: FitoutShell, runs: Run[]) {
  const { west, east, north, south, floor, ceiling, washroom: wc, door } = room
  const finish = made ??= makeFinishes()
  const high = ceiling - floor, r = random(5521)
  const put = (geometry: T.BufferGeometry, material: T.Material, at?: V3) => {
    const mesh = new T.Mesh(geometry, material)
    if (at) mesh.position.set(...at)
    mesh.receiveShadow = true
    mesh.userData.excludeFromBake = true
    parent.add(mesh)
    return mesh
  }

  // The washroom's corner sticks out into the room: the two runs that meet there carry on past it to close the mitre.
  const outward = (n: number) => n === 1 ? 'end' : n === 2 ? 'start' : undefined
  const cove: Profile = [[0, .037], [.007, .036], [.014, .031], [.019, .023], [.022, .012], [.023, lift]]
  const cap: Profile = [[0, dado + .001], [.006, dado - .001], [.01, dado - .007], [.012, dado - .016], [.01, dado - .025], [.005, dado - .031], [0, dado - .033]]
  for (const [n, run] of runs.entries()) {
    for (const [profile, back, finishes, long, deep] of [[cove, [[0, lift]] as Profile, finish.cove, .152, .023], [cap, [] as Profile, finish.cap, .152, .012]] as const) {
      const ys = profile.map(p => p[1])
      const start = outward(n) === 'start' ? -deep : 0, end = run.length + (outward(n) === 'end' ? deep : 0)
      for (const [from, to] of clear(run, Math.min(...ys), Math.max(...ys), start, end))
        for (let s = from; s < to - .006; s += long) {
          const pick = r(), glaze = pick > .95 ? 3 : Math.floor(pick / .95 * 3)
          // Pieces never sit quite true.
          const settle = (r() - .5) * .0016
          put(sweep(run, floor + settle, s + .001, Math.min(s + long, to) - .001, profile, back), finishes[glaze])
        }
    }

    // Shade and settled dirt where the wall meets the floor and the ceiling.
    const at = (s: number, y: number, out: number): V3 =>
      [run.a[0] + run.dx * s + run.dz * (lift + out), floor + y, run.a[1] + run.dz * s - run.dx * (lift + out)]
    const floorStart = outward(n) === 'start' ? -.023 : 0, floorEnd = run.length + (outward(n) === 'end' ? .023 : 0)
    for (const [from, to] of clear(run, 0, .14, floorStart, floorEnd)) {
      put(patch([at(from, .02, .0016), at(to, .02, .0016), at(to, .15, .0016), at(from, .15, .0016)]), finish.corner)
      const under = lift + .001
      put(patch([at(from, under, .019), at(to, under, .019), at(to, under, .14), at(from, under, .14)]), finish.corner)
    }
    put(patch([at(0, high - lift, .0016), at(run.length, high - lift, .0016), at(run.length, high - .17, .0016), at(0, high - .17, .0016)]), finish.corner)
    put(patch([at(0, high - lift - .0012, 0), at(run.length, high - lift - .0012, 0), at(run.length, high - lift - .0012, .17), at(0, high - lift - .0012, .17)]), finish.corner)
    // And up the inside corners, stopping for any window that reaches one.
    for (const [s, way, which] of [[0, 1, 'start'], [run.length, -1, 'end']] as const) {
      if (outward(n) === which) continue
      const { hole } = run
      const cut = hole && s + way * .05 > hole.from - .05 && s + way * .05 < hole.to + .05
      for (const [low, top] of cut ? [[0, hole.sill], [hole.head, high]] : [[0, high]]) if (top - low > .05)
        put(patch([at(s, low, .002), at(s, top, .002), at(s + way * .11, top, .002), at(s + way * .11, low, .002)]), finish.corner)
    }
  }

  // Worn granite sills in both doorways, low enough for the leaves to pass over.
  for (const [from, to, near, far] of [[door.from, door.to, north - .1, north + .004], [wc.doorFrom, wc.doorTo, wc.north - .006, wc.north + .05]]) {
    const deep = far - near
    const section: Profile = [[0, 0], [.004, .008], [.012, .0115], [deep / 2, .0105], [deep - .012, .0115], [deep - .004, .008], [deep, 0]]
    // Run westward so that the section's "out" points south, from the near edge.
    const sill: Run = { a: [to, near - lift], dx: -1, dz: 0, length: to - from }
    put(sweep(sill, floor, 0, to - from, section), finish.stone)
  }

  // The floor's wear, over the two rectangles clear of the washroom.
  const wide = east - west, long = south - north
  const wear = new T.MeshStandardMaterial({ map: wearMap(wide, long), transparent: true, depthWrite: false, roughness: .5,
    polygonOffset: true, polygonOffsetFactor: -1 })
  for (const [a, b, c, d] of [[west, east, north, wc.north], [wc.east, east, wc.north, south]]) {
    const y = floor + lift + .0007, u = (x: number) => (x - west) / wide, v = (z: number) => 1 - (z - north) / long
    put(patch([[a, y, d], [b, y, d], [b, y, c], [a, y, c]], [u(a), v(d), u(b), v(d), u(b), v(c), u(a), v(c)]), wear)
  }

  // Shade under each piece of furniture that stands on the floor, from the room's own list.
  for (const [, x, z, , w, d] of acupunctureClinic.items) {
    if (!w || !d) continue
    const spread = .07, y = floor + lift + .0013
    const a = Math.max(west + .002, west + x - w / 2 - spread), b = Math.min(east - .002, west + x + w / 2 + spread)
    const c = Math.max(north + .002, north + z - d / 2 - spread), e = Math.min(south - .002, north + z + d / 2 + spread)
    put(patch([[a, y, e], [b, y, e], [b, y, c], [a, y, c]]), finish.foot)
  }

  // The fan's flex, clipped across the ceiling to the north wall and down to a switch board on the latch side of
  // the door.
  const fan = acupunctureClinic.items.find(item => item[0] === 'ceilfan')!
  const fanX = west + fan[1], fanZ = north + fan[2], swX = door.to + .19, swY = floor + 1.43
  const top = ceiling - .009, face = north + lift + .009, bend = .035
  const path = new T.CurvePath<T.Vector3>()
  const corners = [[fanX - .07, top, fanZ], [swX, top, fanZ], [swX, top, face], [swX, swY + .08, face]].map(p => new T.Vector3(...p))
  let last = corners[0]
  for (let i = 1; i + 1 < corners.length; i++) {
    const turn = corners[i]
    const into = turn.clone().add(last.clone().sub(turn).setLength(bend)), out = turn.clone().add(corners[i + 1].clone().sub(turn).setLength(bend))
    path.add(new T.LineCurve3(last, into))
    path.add(new T.QuadraticBezierCurve3(into, turn, out))
    last = out
  }
  path.add(new T.LineCurve3(last, corners[corners.length - 1]))
  put(new T.TubeGeometry(path, 220, .0038, 6), finish.flex)
  // Porcelain-headed staples, a hand span or two apart.
  for (let z = fanZ - .2; z > face + .15; z -= .36) put(new T.BoxGeometry(.018, .005, .008), finish.bakelite, [swX, top + .001, z])
  for (let x = fanX - .22; x > swX + .1; x -= .3) put(new T.BoxGeometry(.008, .005, .018), finish.bakelite, [x, top + .001, fanZ])
  for (let y = ceiling - .2; y > swY + .15; y -= .34) put(new T.BoxGeometry(.018, .008, .005), finish.bakelite, [swX, y, face + .002])
  // A varnished board with two tumbler switches, one down.
  put(new T.BoxGeometry(.115, .165, .018), finish.board, [swX, swY, north + lift + .009])
  for (const [dy, tip] of [[.035, .5], [-.038, -.5]]) {
    put(new T.CylinderGeometry(.027, .03, .018, 20).rotateX(Math.PI / 2), finish.bakelite, [swX, swY + dy, north + lift + .027])
    put(new T.CylinderGeometry(.004, .005, .024, 8).rotateX(Math.PI / 2), finish.brass, [swX, swY + dy - tip * .012, north + lift + .044]).rotation.x = tip
  }
  for (const [ex, ey] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
    put(new T.SphereGeometry(.0045, 8, 6), finish.brass, [swX + ex * .045, swY + ey * .07, north + lift + .019])

  // What the broom missed: cotton swabbed off a needle point and burnt matches from lighting moxa and spirit.
  const tuft = new T.IcosahedronGeometry(.011, 1)
  const match = new T.CylinderGeometry(.0013, .0013, .042, 5).rotateZ(Math.PI / 2)
  const head = new T.SphereGeometry(.0024, 6, 4)
  for (const [x, z] of [[2.52, 2.18], [2.56, .46], [2.12, 1.22], [.1, .12], [2.12, 3.3], [3.22, .12]]) {
    const cotton = put(tuft.clone(), finish.cotton, [west + x + r() * .07, floor + lift + .004, north + z + r() * .07])
    cotton.scale.set(.8 + r() * .5, .45, .7 + r() * .4)
    cotton.rotation.y = r() * Math.PI
    const turn = r() * Math.PI * 2, mx = west + x + (r() - .5) * .14, mz = north + z + (r() - .5) * .1
    put(match.clone(), finish.stick, [mx, floor + lift + .0022, mz]).rotation.y = turn
    put(head.clone(), finish.char, [mx + Math.cos(turn) * .021, floor + lift + .0026, mz - Math.sin(turn) * .021])
  }
}
