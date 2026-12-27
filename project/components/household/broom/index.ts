import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export type BroomKind = 'grass' | 'twig' | 'plastic'

const looks = {
  grass: { count: 330, spread: .17, top: .33, neck: .024, gauge: .0021, tones: ['#c5a365', '#a98548', '#d9bf86', '#8f7040'] },
  twig: { count: 150, spread: .12, top: .46, neck: .026, gauge: .0024, tones: ['#6d4d2b', '#8a6538', '#54391f', '#9b7a49'] },
  plastic: { count: 260, spread: .145, top: .15, neck: .1, gauge: .0016, tones: ['#b3271f', '#c8382b', '#9c1f1a', '#d04a3a'] },
}

const dust = new T.Color('#4a3d2e')

// One stalk along a path, thick where it leaves the binding and fine at its tip, darker under the cords and
// dusty where it has dragged the floor.
function fibre(path: T.Curve<T.Vector3>, gauge: number, tone: T.Color, segments = tier === 'low' ? 3 : 5, tip = .4) {
  const tube = new T.TubeGeometry(path, segments, gauge, 3)
  const position = tube.attributes.position
  const colors = new Float32Array(position.count * 3)
  const shade = new T.Color(), middle = new T.Vector3(), point = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const ring = Math.floor(i / 4), t = ring / segments
    path.getPointAt(t, middle)
    point.fromBufferAttribute(position, i).sub(middle).multiplyScalar(T.MathUtils.lerp(1, tip, t * t)).add(middle)
    position.setXYZ(i, point.x, Math.max(.0003, point.y), point.z)
    shade.copy(tone).multiplyScalar(T.MathUtils.lerp(.68, 1, Math.min(1, t * 3))).lerp(dust, Math.max(0, t - .55) * 1.4).toArray(colors, i * 3)
  }
  tube.setAttribute('color', new T.BufferAttribute(colors, 3))
  return tube
}

// How far the head has opened at a share s of the way from the neck down to the floor: tight under the binding,
// then flaring.
const flare = (s: number) => Math.max(0, s) ** 1.35

// The cane, painted once per colour and kind: fibres along its length, freckles, the joints, grime from the floor end
// and the dark polish of years of palms where it is held. The top of the picture is the top of the cane.
const canes = new Map<string, T.MeshStandardMaterial>()
function bamboo(color: string, low: number, high: number, joints: number[]) {
  const key = [color, low, high, joints.length].join()
  let made = canes.get(key)
  if (made) return made
  const w = 128, h = 1024
  const map = canvasMap(w, h, c => {
    const r = random(41)
    const row = (y: number) => (high - y) / (high - low) * h
    c.fillStyle = color
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 620; i++) {
      c.fillStyle = ['#f3dda026', '#4a32182c', '#7a5a2a34'][i % 3]
      c.fillRect(r() * w, r() * h, .6 + r() * 1.8, 30 + r() * 260)
    }
    for (let i = 0; i < 520; i++) {
      c.fillStyle = i % 4 ? '#3a261240' : '#1f140a70'
      c.beginPath()
      c.ellipse(r() * w, r() * h, .5 + r() * 2.2, 1 + r() * 5, 0, 0, Math.PI * 2)
      c.fill()
    }
    const soft = (from: number, to: number, tint: string, alpha: string) => {
      const fill = c.createLinearGradient(0, row(to), 0, row(from))
      fill.addColorStop(0, tint + '00')
      fill.addColorStop(.3, tint + alpha)
      fill.addColorStop(.7, tint + alpha)
      fill.addColorStop(1, tint + '00')
      c.fillStyle = fill
      c.fillRect(0, row(to), w, row(from) - row(to))
    }
    if (joints.length) {
      soft(.98, 1.3, '#3d2410', '8c')
      soft(.55, .76, '#3d2410', '66')
    }
    soft(low - .25, low + .3, '#2a1d10', '88')
    for (const y of joints) {
      // The leaf scar: a dark broken line with a pale dry collar over it and dirt caught under it.
      soft(y - .03, y - .002, '#2e1c0c', '90')
      c.fillStyle = '#d8bf8270'
      c.fillRect(0, row(y + .009), w, row(y + .002) - row(y + .009))
      for (let x = 0; x < w; x += 3) {
        c.fillStyle = r() < .8 ? '#2b190bc8' : '#2b190b60'
        c.fillRect(x, row(y + .002) + r() * 1.5, 3.4, 2 + r() * 3)
      }
    }
  })
  canes.set(key, made = new T.MeshStandardMaterial({ map, roughness: .46 }))
  return made
}

// One turned piece from the bottom to the cut end, swollen a little at each joint and hollow at the top.
function caneShape(low: number, high: number, joints: number[], axis: (y: number) => number, turn: number) {
  const profile: [radius: number, y: number][] = [[.0128, low]]
  for (const y of joints) profile.push([.01255, y - .016], [.0139, y - .004], [.0143, y], [.0128, y + .004], [.01215, y + .018])
  profile.push([.0121, high - .002], [.0112, high], [.0084, high], [.0078, high - .007])
  const shape = new T.LatheGeometry(profile.map(([radius, y]) => new T.Vector2(radius, y)), tier === 'low' ? 8 : 16, turn)
  const { position, uv } = shape.attributes
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    uv.setY(i, (y - low) / (high - low))
    position.setX(i, position.getX(i) + axis(y))
  }
  shape.computeVertexNormals()
  return shape
}

// Cord gone dull, twisted from two strands and dirtied unevenly.
function twisted(geometry: T.TubeGeometry, color: T.Color, seed: number) {
  const { radialSegments, tubularSegments } = geometry.parameters
  const colors = new Float32Array(geometry.attributes.position.count * 3), shade = new T.Color()
  for (let i = 0; i < colors.length / 3; i++) {
    const along = Math.floor(i / (radialSegments + 1)), around = i % (radialSegments + 1)
    const lay = Math.sin(along / tubularSegments * 150 + around / radialSegments * Math.PI * 4)
    const soil = .5 + .5 * Math.sin(along * .37 + seed * 2.3) * Math.sin(along * .11 + seed)
    shade.copy(color).multiplyScalar(.84 + .16 * lay).lerp(dust, soil * .5).toArray(colors, i * 3)
  }
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  return geometry
}

// A flattened loop round the head, squarer than an ellipse so the cord lies on both broad faces. No turn is wound
// quite level or tight.
function band(x: number, y: number, wide: number, deep: number, radius: number, r: () => number) {
  const points = Array.from({ length: 20 }, (_, i) => {
    const a = i / 20 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), slack = (r() - .5) * .0016
    return new T.Vector3(x + Math.sign(c) * Math.abs(c) ** .6 * (wide + slack), y + (r() - .5) * .0022,
      Math.sign(s) * Math.abs(s) ** .7 * (deep + slack))
  })
  return new T.TubeGeometry(new T.CatmullRomCurve3(points, true), tier === 'low' ? 24 : 48, radius, 5, true)
}

// Head rests at the origin and the handle leans a little towards +X. Give a hair colour for a broom that has been
// sweeping up after a barber: cut ends stay caught low in the head.
export function broom(seed = 79, kind: BroomKind = 'grass', hair?: string) {
  const g = new T.Group(), r = random(seed), look = looks[kind], grass = kind === 'grass'
  const axis = (y: number) => .079 * (y - .187)
  const end = 1.413, start = look.top - .12
  const joints = kind === 'plastic' ? [] : [.47, .69, .9, 1.11, 1.31].filter(y => y > look.top + .1)
  const cane = bamboo(kind === 'plastic' ? '#d7c9a0' : grass ? '#a98a4b' : '#8d7040', start, end, joints)
  g.add(new T.Mesh(caneShape(start, end, joints, axis, seed % 7), cane))
  const tones = look.tones.map(tone => new T.Color(tone))
  const parts: T.BufferGeometry[] = []
  // Grass is tied in hanks, so its tips part into tufts.
  const HANKS = 9
  const count = tier === 'low' ? Math.round(look.count * .7) : Math.round(look.count * 1.15)
  for (let i = 0; i < count; i++) {
    const across = (i + r()) / count * 2 - 1, deep = r() * 2 - 1
    const round = Math.sqrt(Math.max(0, 1 - across * across * .7))
    const hank = Math.floor((across + 1) / 2 * HANKS)
    const gathered = grass ? T.MathUtils.lerp(across, (hank + .5) / HANKS * 2 - 1, .56) : across
    // No two hanks were cut to quite one length.
    const short = grass ? .012 * (1 + Math.sin(hank * 2.4 + seed)) : 0
    // Always swept from the same side, one corner has worn shorter than the other.
    const worn = grass ? .024 * Math.max(0, across) ** 2 : 0
    const from = new T.Vector3(axis(look.top) + across * look.neck, look.top - r() * .03, deep * (kind === 'plastic' ? .018 : look.neck) * round)
    const to = new T.Vector3(gathered * look.spread + (r() - .5) * .02, .002 + r() ** 2 * .04 + short + worn, deep * .034 * round + (r() - .5) * .012)
    const tone = tones[Math.floor(r() * 4)].clone().multiplyScalar(.84 + r() * .3)
    // Each stalk falls with its own slight crook, and those that reach the floor bend under the handle's weight.
    const phase = r() * 6.3, crook = kind === 'plastic' ? .0008 : .0016 + r() * .003, bent = to.y < .014 ? (r() * .011) : 0
    const path = new T.CatmullRomCurve3(Array.from({ length: 6 }, (_, k) => {
      const t = k / 5, open = flare(t), wave = Math.sin(t * 9 + phase) * crook * Math.sin(Math.PI * t)
      return new T.Vector3(T.MathUtils.lerp(from.x, to.x, open) + wave + Math.sign(across) * bent * Math.max(0, t - .72) / .28,
        T.MathUtils.lerp(from.y, to.y, t) + (k === 4 ? bent * .5 : 0), T.MathUtils.lerp(from.z, to.z, open) + Math.cos(t * 7 + phase) * crook * .5 * Math.sin(Math.PI * t))
    }))
    parts.push(fibre(path, look.gauge * (.62 + r() * .62), tone))
    // The fine side stalks of the flower head, which give a grass broom its feathery edge.
    if (grass && tier !== 'low') {
      const root = path.getPointAt(.45 + r() * .4)
      const tip = new T.Vector3(root.x + (r() - .5) * .034, Math.max(.002, to.y - .004 + r() * .035), root.z + (r() - .5) * .022)
      const middle = root.clone().lerp(tip, .5).add(new T.Vector3((r() - .5) * .012, 0, (r() - .5) * .008))
      parts.push(fibre(new T.QuadraticBezierCurve3(root, middle, tip), .00055, tone, 3, .3))
    }
  }
  // Strays that have worked loose from the binding: curling out, or snapped off short.
  for (let i = 0; i < 16; i++) {
    const s = i % 2 ? 1 : -1, snapped = i > 9
    const from = new T.Vector3(axis(look.top) + s * r() * look.neck, look.top - .04 - r() * .05, (r() - .5) * .03)
    const out = grass ? .72 + r() * .38 : .8 + r() * .45
    const to = new T.Vector3(s * look.spread * out, snapped ? look.top * (.3 + r() * .35) : .004 + r() * .06, (r() - .5) * .09)
    const middle = from.clone().lerp(to, .5).add(new T.Vector3(s * (.004 + r() * .018), (r() - .5) * .03, (r() - .5) * .016))
    parts.push(fibre(new T.QuadraticBezierCurve3(from, middle, to), look.gauge * (grass ? .34 : .7), tones[i % 4], 8, .3))
  }
  // The grass's own stems run up round the cane and are bound to it, so the head grows out of the handle. Their
  // ends were hacked off at different heights.
  if (grass) for (let i = 0; i < 40; i++) {
    const a = (i + r() * .5) / 40 * Math.PI * 2, high = look.top + .062 + r() * .072
    const from = new T.Vector3(axis(look.top) + Math.cos(a) * look.neck * .9, look.top - .02, Math.sin(a) * look.neck * .8)
    const to = new T.Vector3(axis(high) + Math.cos(a) * .0138, high, Math.sin(a) * .0138)
    parts.push(fibre(new T.LineCurve3(from, to), .002 + r() * .0012, tones[i % 4], 3, .65))
  }
  g.add(new T.Mesh(mergeGeometries(parts), new T.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: T.DoubleSide })))
  if (hair) g.add(caught(random(seed + 5), hair, look.spread, look.top, look.neck))
  if (kind === 'plastic') {
    const block = new T.Mesh(new T.BoxGeometry(.23, .045, .05), new T.MeshStandardMaterial({ color: '#235a9c', roughness: .45 }))
    block.position.set(axis(.16), .163, 0)
    g.add(block)
    rod(g, [axis(.17), .17, 0], [axis(.26), .26, 0], .019, '#235a9c', 14)
    return g
  }
  // The cut end of the bamboo is hollow and dark.
  const bore = new T.Mesh(new T.CircleGeometry(.008, 12).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#241a0f', roughness: 1 }))
  bore.position.set(axis(end - .0064), end - .0064, 0)
  g.add(bore)
  // Rattan and twine bindings, wider where the head opens. A cord loop through the top hangs it up.
  const binding = new T.MeshStandardMaterial({ vertexColors: true, roughness: .86 })
  const tie = new T.Color(grass ? '#7c3a2a' : '#77736a'), q = random(seed + 9)
  const open = (down: number) => flare(down / look.top)
  const wide = (down: number) => T.MathUtils.lerp(look.neck, look.spread * .94, open(down)) + .0022
  const deep = (down: number) => T.MathUtils.lerp(look.neck, .034, open(down)) + .0022
  const cords: T.BufferGeometry[] = []
  const cord = (path: T.Curve<T.Vector3>, segments: number, radius: number) =>
    cords.push(twisted(new T.TubeGeometry(path, segments, radius, 5), tie, cords.length))
  for (let i = 0; i < 9; i++) {
    const down = i < 5 ? .012 + i * .0051 : .075 + (i - 5) * .0054, y = look.top - down
    cords.push(twisted(band(axis(y), y, wide(down), deep(down), .0025, q), tie, i))
  }
  // The knot, and the two ends left hanging from it.
  const knot = (dx: number, dy: number, out: number) => new T.Vector3(axis(look.top - .03) + wide(.03) * .3 + dx, look.top - .03 + dy, -(deep(.034 - dy) + out))
  cord(new T.CatmullRomCurve3([knot(-.006, 0, 0), knot(0, .006, .004), knot(.005, -.001, .001), knot(-.001, -.005, .004), knot(-.004, .002, .002)]), 16, .0026)
  for (const s of [-1, 1]) cord(new T.CatmullRomCurve3([knot(0, -.003, .002), knot(s * .008, -.02, .006), knot(s * .011 + .002, -.04 - s * .006, .007)]), 8, .0016)
  if (grass) {
    for (const up of [.045, .1]) for (const turn of [0, .0046])
      cords.push(twisted(band(axis(look.top + up), look.top + up + turn, .0162 - up * .012, .0162 - up * .012, .0022, q), tie, cords.length))
    // Stitches taken through the head between the hanks hold it flat.
    for (const face of [-1, 1]) for (let i = 1; i < HANKS; i++) {
      const s = i / HANKS * 2 - 1
      const at = (down: number, lean: number) => new T.Vector3(axis(look.top - down) + (s * .92 + lean) * wide(down), look.top - down, face * (deep(down) + .0015))
      for (const lean of [-.05, .05]) cord(new T.LineCurve3(at(.072, -lean), at(.1, lean)), 4, .0015)
    }
  }
  const loop = [[0, -.02, .0141], [.002, .002, .0143], [.006, .034, .006], [.003, .056, -.003], [-.007, .045, -.008], [-.004, .002, -.0143], [-.003, -.02, -.0141]]
  cord(new T.CatmullRomCurve3(loop.map(([x, y, z]) => new T.Vector3(axis(end + y) + x, end + y, z))), 28, .0021)
  g.add(new T.Mesh(mergeGeometries(cords), binding))
  return g
}

// Snipped hair snagged in the lower half of the head, lying on both faces in soft pinches.
function caught(r: () => number, color: string, spread: number, top: number, neck: number) {
  const strands: T.BufferGeometry[] = []
  for (let p = 0; p < 48; p++) {
    const face = p % 2 ? 1 : -1, y = .006 + r() ** 1.7 * top * .4, open = flare(1 - y / top)
    const x = (r() * 2 - 1) * (neck + (spread - neck) * open) * .84
    const z = face * (neck + (.034 - neck) * open + .001 + r() * .003)
    const lie = r() * Math.PI * 2
    for (let i = 0; i < 5; i++) {
      // Tangled, not combed: each hair of a pinch takes its own way.
      const turn = lie + (r() - .5) * 1.8, long = .007 + r() * .022, bow = (r() - .5) * .016, aside = (r() - .5) * .01
      const lift = r() * .003, rise = (r() - .5) * .012
      const at = (t: number, bend: number, out: number) => new T.Vector3(x + Math.cos(turn) * long * t - Math.sin(turn) * bend,
        Math.max(.001, y + rise + Math.sin(turn) * long * t + Math.cos(turn) * bend), z + face * (out + lift))
      const path = new T.CatmullRomCurve3([at(-.5, 0, 0), at(-.1, bow, .002), at(.25, bow * .4 + aside * .3, .001), at(.5, -bow * .5, r() * .004)])
      strands.push(new T.TubeGeometry(path, 5, .00014 + r() * .00016, 3))
    }
  }
  return new T.Mesh(mergeGeometries(strands), new T.MeshStandardMaterial({ color, roughness: .45 }))
}
