import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { shadeLift } from '../../../../components/architecture/self-light'
import { random } from '../../../../../engine/objects'
import { lightGraphics } from '../../../../../engine/quality'
import { tag } from '../../../../../engine/tag'
import { grit, projectGrit, wrapIron } from './seep-grit'
import { flakes, flakeSkins, type Flake } from './seep-flakes'
import { paintSeep, STUB, TOP, WIDE, type Sheet } from './seep-paint'

// Water from a broken waste stub: damp stain, rust, runs, peeling limewash, salts and moss at the foot. Invented.
// Metres. The stain fills WIDE by TOP on the wall; the stub stays under the 2.36 ceiling of the covered way.
// The painted sheet lies this far off the wall face, plus its own relief.
const CLEAR = .002, SAG = .2, SEGMENTS = 72

// Merges parts that each carry one colour into one mesh's geometry.
function joined(parts: [T.BufferGeometry, string][]) {
  const made = parts.map(([part, colour]) => {
    const flat = part.index ? part.toNonIndexed() : part
    if (flat !== part) part.dispose()
    flat.deleteAttribute('uv')
    const { r, g, b } = new T.Color(colour), count = flat.attributes.position.count
    flat.setAttribute('color', new T.BufferAttribute(Float32Array.from({ length: count * 3 }, (_, i) => [r, g, b][i % 3]), 3))
    return flat
  })
  const merged = mergeGeometries(made)
  for (const part of made) part.dispose()
  return merged
}

// Salt grains standing on the painted crust: small, flat and crowded where the paint lies thickest.
function grains(sheet: Sheet, side: number, z: number, count: number, lifted: Flake[]) {
  const r = random(735), parts: [T.BufferGeometry, string][] = []
  for (let tries = 0; parts.length < count && tries < count * 80; tries++) {
    const x = (r() - .5) * WIDE * .94, y = .12 + r() * 1.85
    if (sheet.salt(x, y) < .25 + r() * .7 || lifted.some(f => Math.hypot(x - f.x, y - f.y) < f.reach)) continue
    const size = .0006 + r() ** 3 * .0018, lump = new T.IcosahedronGeometry(size, 0)
    lump.rotateX(r() * 6.3).rotateY(r() * 6.3).scale(1, .6 + r() * .8, .6 + r() * .8)
    lump.computeBoundingBox()
    // Its back rests on the crust, whichever way it has turned.
    const back = lump.boundingBox!
    lump.translate(side * (1.5 - CLEAR - sheet.height(x, y)) - (side > 0 ? back.max.x : back.min.x), y, z + side * x)
    parts.push([lump, r() < .3 ? '#a59d88' : r() < .6 ? '#88806a' : '#6e6652'])
  }
  return joined(parts)
}

// Moss in the joint with the paving and creeping up the wall: clumps that run into one low mat, furred with
// very short shoots, olive where it lives and brown where it has dried.
function moss(side: number, z: number, cushions: number, shoots: number) {
  const r = random(736), parts: [T.BufferGeometry, string][] = []
  const living = ['#333d1c', '#414a22', '#525526', '#273018'], dried = ['#554825', '#43371f']
  const up = new T.Vector3(0, 1, 0), lean = new T.Vector3(), turn = new T.Quaternion()
  // Clumps of different sizes, with bare joint between some of them. A few have climbed where the wall stays wet.
  const clumps = Array.from({ length: 17 }, (_, i) => {
    const climb = i < 12 ? 0 : .025 + r() ** 2 * .17
    return { along: (r() - .5) * (climb ? .2 : .4), y: climb, size: climb ? .25 + r() * .35 : .45 + r() * .55, dry: r() < .2 }
  })
  for (let i = 0; i < cushions; i++) {
    const clump = clumps[Math.floor(r() * clumps.length)], a = r() * Math.PI * 2, far = r() ** .8
    const along = clump.along + Math.cos(a) * far * clump.size * .048
    const wide = (.0034 + r() * .0072) * (1.15 - .55 * far), deep = wide * (.5 + r() * .45)
    // Never down through the paving, however lumpy the cushion.
    const y = Math.max(wide * 1.3, clump.y + Math.sin(a) * far * clump.size * (clump.y ? .028 : .024))
    const face = 1.5 - CLEAR - .001
    const dome = new T.IcosahedronGeometry(wide, 1), knob = dome.attributes.position, phase = r() * 6
    // Ragged cushions, never round beads: each point pushed in or out by where it sits.
    for (let n = 0; n < knob.count; n++) {
      const by = 1 + .42 * Math.sin((knob.getX(n) + knob.getY(n) * 1.7 + knob.getZ(n) * 2.3) / wide * 2.6 + phase)
      knob.setXYZ(n, knob.getX(n) * by, knob.getY(n) * by, knob.getZ(n) * by)
    }
    dome.computeVertexNormals()
    dome.scale(deep / wide * .7, .5 + r() * .4, .9 + r() * .7).translate(side * (face - deep), y, z + along)
    const tones = clump.dry || far > .85 ? dried : living, tone = tones[Math.floor(r() * tones.length)]
    parts.push([dome, tone])
    const tip = '#' + new T.Color(tone).multiplyScalar(1.35).getHexString()
    for (let k = 0; k < shoots; k++) {
      // A point on the half of the cushion that faces the lane, and a shoot standing out of it.
      const turnAt = r() * Math.PI * 2, out = Math.sqrt(r()), front = Math.sqrt(1 - out * out)
      lean.set(-side * front, out * Math.sin(turnAt) + .5, out * Math.cos(turnAt)).normalize()
      const long = .0012 + r() * .0019, shoot = new T.ConeGeometry(.00035 + r() * .0003, long, 3, 1, true)
      shoot.applyQuaternion(turn.setFromUnitVectors(up, lean))
      shoot.translate(side * (face - deep - front * deep * .7) + lean.x * long * .3,
        y + out * Math.sin(turnAt) * wide * .6 + lean.y * long * .3, z + along + out * Math.cos(turnAt) * wide + lean.z * long * .3)
      parts.push([shoot, k % 3 ? tone : tip])
    }
  }
  return joined(parts)
}

// Smooth lumpy noise through space, 0 to 1.
function blotch(x: number, y: number, z: number) {
  return .5 + (Math.sin(x * 1.7 + Math.sin(y * 1.3 + z)) + Math.sin(y * 2.1 + Math.sin(z * 1.9 + x))
    + Math.sin(z * 1.5 + Math.sin(x * 2.3 + y))) / 6
}

// What is left of the branch, cast in one: the socket hub with its bead, the barrel snapped unevenly and the
// bore open into the dark. Pitted, scaled with rust and crusted with lime underneath. Its axis is y, out of the wall.
function casting(side: number, radius: number, long: number, r: () => number, collar: T.BufferGeometry) {
  const around = SEGMENTS
  // One long tongue left standing, and small irregular bites between.
  const rim = Array.from({ length: around }, (_, i) => {
    const a = i / around * Math.PI * 2
    return long - .011 * (1 + Math.sin(a + 2)) - .009 * blotch(Math.cos(a) * 190, Math.sin(a) * 190, 0) - r() * .0015
  })
  // Radius and distance out of the wall; null stands for the broken rim at that angle.
  const rings: [number, number | null, number?][] = [[1.05, 0], [1.05, .012], [1.07, .019], [1.2, .022], [1.21, .028],
    [1.2, .035], [1.2, .043], [1.31, .047], [1.32, .051], [1.3, .055], [1.03, .058], [1, .063], [1, .068],
    [1, null, -.008], [1, null, -.003], [.95, null], [.82, null, -.001], [.76, null, -.007], [.76, .036], [.14, .029]]
  const points: number[] = [], colours: number[] = [], index: number[] = []
  const tone = new T.Color(), black = new T.Color('#1d1410'), brown = new T.Color('#4a2a18'), orange = new T.Color('#8c4a1e')
  const lime = new T.Color('#8f8268'), dark = new T.Color('#060504')
  // Each stretch of the profile is cut into short steps, so pits and stains stay round instead of running its length.
  const steps = 6, fine: [number, number[], boolean][] = []
  for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < (k === rings.length - 2 ? steps + 1 : steps); j++) {
    const [w0, y0, b0 = 0] = rings[k], [w1, y1, b1 = 0] = rings[k + 1], t = j / steps
    fine.push([T.MathUtils.lerp(w0, w1, t), rim.map(edge => T.MathUtils.lerp(y0 ?? edge + b0, y1 ?? edge + b1, t)), k >= rings.length - 4])
  }
  // Match the inner mortar edge in the tilted pipe frame.
  const edge = new T.Vector3(), axis = new T.Vector3(0, 0, 1)
  fine.forEach(([wide, along, deep], row) => {
    for (let i = 0; i < around; i++) {
      const a = i / around * Math.PI * 2, y = along[i], fleck = r(), cos = Math.cos(a), sin = Math.sin(a)
      const lump = blotch(cos * radius * 260, sin * radius * 260, y * 260) - .5
      const inside = wide < .8, R = wide * radius + (inside ? 0 : lump * .0022 + (fleck - .5) * .0004)
      if (row < steps * 2) {
        edge.fromBufferAttribute(collar.attributes.position, i).applyAxisAngle(axis, -side * SAG)
        const t = row / (steps * 2)
        points.push(T.MathUtils.lerp(edge.x, cos * R, t), T.MathUtils.lerp(edge.y, .019, t), T.MathUtils.lerp(edge.z, sin * R, t))
      } else points.push(cos * R, y, sin * R)
      const under = Math.max(0, -side * Math.cos(a))
      const patch = blotch(cos * radius * 95 + 9, sin * radius * 95, y * 95)
      tone.copy(black).lerp(brown, T.MathUtils.smoothstep(patch, .34, .62))
      tone.lerp(orange, T.MathUtils.clamp(T.MathUtils.smoothstep(blotch(cos * radius * 210, sin * radius * 210 + 4, y * 210), .56, .76)
        + (fleck - .8) * 1.5 + under * .15, 0, 1))
      // Where the water leaves, lime has crusted on the iron.
      tone.lerp(lime, T.MathUtils.clamp(under ** 5 * (.35 + y / long * .6) + (fleck - .6) * under, 0, .85))
      // Dark recess behind the bead and a brighter fractured edge.
      const lip = T.MathUtils.smoothstep(row / steps, 13.8, 15)
      tone.multiplyScalar(1.2 + lip * .55 - .72 * Math.exp(-(((row / steps - 10.4) / .68) ** 2)))
      if (inside && deep) tone.lerp(dark, T.MathUtils.clamp((long - y) / .03, .5, 1))
      colours.push(tone.r, tone.g, tone.b)
    }
  })
  // Cut small windows in the straight stretches of the hub and barrel. Each
  // lime root reuses its window's exact perimeter, including the casting pits.
  const bottom = side > 0 ? around / 2 : around
  const vertex = (k: number, i: number) => k * around + (i + around) % around
  const open = new Set<number>()
  function root(section: number, offset: number, span: number, width: number) {
    const row = section * steps + 1, col = bottom + offset
    const edge: T.Vector3[] = []
    const push = (y: number, x: number) => edge.push(new T.Vector3().fromArray(points, vertex(row + y, col + x) * 3))
    for (let y = 0; y < span; y++) {
      push(y, 0)
      for (let x = 0; x < width; x++) open.add(vertex(row + y, col + x))
    }
    for (let x = 0; x < width; x++) push(span, x)
    for (let y = span; y > 0; y--) push(y, width)
    for (let x = width; x > 0; x--) push(0, x)
    return edge
  }
  const down = new T.Vector3(0, -1, 0).applyAxisAngle(new T.Vector3(0, 0, 1), -side * (Math.PI / 2 + SAG))
  const main = drip(root(12, -2, 4, 4), down, .046, r)
  const deposits = [main, drip(root(12, 3, 2, 2), down, .016, r),
    drip(root(5, -4, 4, 2), down, .011, r), drip(root(5, 1, 4, 2), down, .023, r),
    drip(root(4, -1, 3, 2), down, .009, r)]
  for (let k = 0; k < fine.length - 1; k++) for (let i = 0; i < around; i++) {
    const a = vertex(k, i), b = vertex(k, i + 1)
    if (!open.has(a)) index.push(a, a + around, b + around, a, b + around, b)
  }
  // Close the dark end of the bore.
  const centre = points.length / 3
  points.push(0, .028, 0)
  colours.push(dark.r, dark.g, dark.b)
  for (let i = 0; i < around; i++) {
    index.push(vertex(fine.length - 1, i), centre, vertex(fine.length - 1, i + 1))
  }
  const made = new T.BufferGeometry()
  made.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  made.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  made.setIndex(index)
  made.computeVertexNormals()
  wrapIron(made, around, fine.length)
  return { iron: made, deposits, tip: main.tip }
}

// A ragged collar of cement round the pipe where it was once made good: gritty, pitted, cracked and part gone.
// Its axis is y, square to the wall, so the whole feathered edge lies against it while the pipe sags through.
function makeGood(side: number, radius: number, r: () => number) {
  const around = SEGMENTS, rings = 18, points: number[] = [], colours: number[] = [], index: number[] = []
  const phase = [r() * 6, r() * 6, r() * 6], tone = new T.Color()
  const damp = new T.Color('#342f23'), rust = new T.Color('#5e3418'), salt = new T.Color('#8c836a')
  // Shrinkage cracks running out from the iron, as angles round it.
  const cracks = [r() * 2, 2.2 + r() * 1.6, 4.4 + r() * 1.4]
  // Which way round is down the wall, and a lump that has fallen out low on one side.
  const low = side > 0 ? Math.PI : 0, gone = low + .7
  const turned = (a: number, b: number) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))
  for (let k = 0; k <= rings; k++) for (let i = 0; i <= around; i++) {
    // The last column repeats the first exactly, so the ring closes without a step.
    if (i === around) {
      const first = k * (around + 1) * 3
      points.push(...points.slice(first, first + 3))
      colours.push(...colours.slice(first, first + 3))
      continue
    }
    const a = i / around * Math.PI * 2, t = k / rings, inner = k > 0 && k < rings
    const bite = Math.max(0, 1 - turned(a, gone) / .55) * (.8 + .2 * Math.sin(a * 23))
    // Keep one outline for every row so narrow areas cannot fold back on themselves.
    const sand = r() - .5
    const wide = radius * Math.max(1.2, 1.85 + .25 * Math.sin(a * 2 + phase[0]) + .16 * Math.sin(a * 5 + phase[1])
      + .09 * Math.sin(a * 13 + phase[2]) + .04 * Math.sin(a * 31) - .6 * bite)
    const out = T.MathUtils.lerp(radius * 1.055, wide, t)
    const x = Math.cos(a) * out, z = Math.sin(a) * out
    const lumps = blotch(x * 260 + phase[0], 0, z * 260) - .5, grit = (r() - .5 + sand) * .7, pit = r() < .06 && inner ? 1 : 0
    const crack = inner ? Math.max(...cracks.map(c => 1 - turned(a, c + .09 * Math.sin(t * 11 + c)) * out / .0036), 0) : 0
    // Heaped against the iron, feathering out to a thin edge just clear of the painted wall.
    const heap = .0055 * (1 - t ** 1.6) * (.75 + .25 * Math.sin(a * 3 + phase[1])) * (1 - .6 * bite)
    const relief = inner ? lumps * .004 + grit * .0012 - pit * .002 - crack * .003 : 0
    const proud = Math.max(.0036, .0038 + heap + relief * (1 - t ** 6))
    points.push(x, proud, z)
    const under = Math.max(0, Math.cos(a - low))
    tone.set('#665e4b').multiplyScalar(.85 + grit * .34 + lumps * .5 - t * .08)
    // Dry and salted above, soaked and rust-streaked where the water leaves below.
    tone.lerp(salt, T.MathUtils.smoothstep(blotch(x * 150, 2, z * 150), .55, .8) * (1 - under) * .7)
    tone.lerp(damp, under ** 2 * (.45 + .4 * blotch(x * 190, 5, z * 190)))
    tone.lerp(rust, T.MathUtils.clamp(under ** 6 * (.9 - t * .4) + (1 - t) ** 4 * .35, 0, .8))
    tone.multiplyScalar((1 - .55 * Math.max(crack, pit * .7)) * (1.14 - .76 * (1 - t) ** 6))
    colours.push(tone.r, tone.g, tone.b)
  }
  for (let k = 0; k < rings; k++) for (let i = 0; i < around; i++) {
    const a = k * (around + 1) + i, b = a + around + 1
    index.push(a, b + 1, b, a, a + 1, b + 1)
  }
  const made = new T.BufferGeometry()
  made.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  made.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  made.setIndex(index)
  made.computeVertexNormals()
  // Shade the closing column as one with the first.
  const normal = made.attributes.normal, n = new T.Vector3(), other = new T.Vector3()
  for (let k = 0; k <= rings; k++) {
    const a = k * (around + 1), b = a + around
    n.fromBufferAttribute(normal, a).add(other.fromBufferAttribute(normal, b)).normalize()
    for (const i of [a, b]) normal.setXYZ(i, n.x, n.y, n.z)
  }
  return made
}

// Shrink the uneven footprint as the deposit grows vertically below the tilted pipe.
function drip(edge: T.Vector3[], down: T.Vector3, length: number, r: () => number) {
  const centre = edge.reduce((sum, p) => sum.add(p), new T.Vector3()).divideScalar(edge.length)
  const tip = centre.clone().addScaledVector(down, length)
  tip.z += (r() - .5) * length * .09
  const points: number[] = [], colours: number[] = [], index: number[] = []
  const chalk = new T.Color('#998d72'), dirt = new T.Color('#564c35'), rust = new T.Color('#492813')
  const count = edge.length, steps = 18, phase = r() * Math.PI * 2
  const ridges = edge.map(() => r() - .5)
  for (let k = 0; k < steps; k++) {
    const t = k / steps, axis = centre.clone().lerp(tip, t)
    const band = Math.sin(phase + t * 22) * Math.sin(t * Math.PI)
    const width = (1 - t ** .55) * (1 + band * .14)
    edge.forEach((p, i) => {
      const scale = width * (1 + ridges[i] * .34 * t)
      const point = k ? p.clone().sub(centre).multiplyScalar(scale).add(axis) : p
      points.push(point.x, point.y, point.z)
      const tone = chalk.clone().lerp(dirt, .38 + ridges[i] * .4 - band * .2 + r() * .17)
      tone.lerp(rust, t ** 3)
      colours.push(tone.r, tone.g, tone.b)
      const a = k * count + i, b = k * count + (i + 1) % count
      if (k + 1 === steps) index.push(a, b, steps * count)
      else index.push(a, b, b + count, a, b + count, a + count)
    })
  }
  points.push(tip.x, tip.y, tip.z)
  colours.push(rust.r, rust.g, rust.b)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return { geometry, tip }
}

// side: 1 for the east wall, -1 for the west. Returns where water leaves the broken pipe.
export function seep(scene: T.Scene, side: number, z: number) {
  const add = <O extends T.Object3D>(o: O) => { scene.add(tag(o, 'lane-seep')); return o }
  const sheet = paintSeep()
  const skin = new T.PlaneGeometry(WIDE, TOP, lightGraphics ? 24 : 54, lightGraphics ? 110 : 230), at = skin.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, CLEAR + sheet.height(at.getX(i), at.getY(i) + TOP / 2))
  skin.computeVertexNormals()
  // The salt blooms and rust hold a little light of their own, or the whole run is lost in the shade.
  const wet = new T.Mesh(skin, new T.MeshStandardMaterial({ map: sheet.map, roughnessMap: sheet.roughness, normalMap: sheet.normal,
    transparent: true, depthWrite: false, roughness: 1, emissive: '#ffffff', emissiveMap: sheet.map, emissiveIntensity: .1 }))
  wet.position.set(side * 1.5, TOP / 2, z)
  wet.rotation.y = -side * Math.PI / 2
  add(wet)

  // The stub: a cast-iron branch sagging out of the wall, its socket cracked away to a jagged mouth.
  const radius = .033, long = .115, r = random(734)
  const pipe = new T.Group()
  pipe.position.set(side * 1.5, STUB, z)
  // Local y runs out of the wall and a little down.
  pipe.rotation.z = side * (Math.PI / 2 + SAG)
  add(pipe)
  // Its own faint light, or the shade lift below would wash the mortar's colours out to white.
  const grain = grit()
  const cement = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, emissive: '#100e09',
    map: grain, bumpMap: grain, bumpScale: .00064 })
  const collar = new T.Mesh(makeGood(side, radius, r), cement)
  projectGrit(collar.geometry, true)
  collar.position.set(side * 1.5, STUB, z)
  collar.rotation.z = side * Math.PI / 2
  add(collar)
  const { iron, deposits, tip } = casting(side, radius, long, r, collar.geometry)
  pipe.add(new T.Mesh(iron,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: .2, emissive: '#0b0603',
      map: grain, bumpMap: grain, bumpScale: .00048, roughnessMap: grain })))
  const lime = new T.MeshStandardMaterial({ vertexColors: true, roughness: .54, emissive: '#0e0c08',
    map: grain, bumpMap: grain, bumpScale: .00028 })
  const crust = mergeGeometries(deposits.map(d => d.geometry))
  for (const d of deposits) d.geometry.dispose()
  projectGrit(crust, false)
  pipe.add(new T.Mesh(crust, lime))
  shadeLift(pipe, .12)

  const fewer = lightGraphics ? .4 : 1
  // Skins of limewash still hanging by one edge round the patches they are leaving.
  const lifted = flakes(sheet, lightGraphics ? 26 : 56)
  add(new T.Mesh(flakeSkins(sheet, lifted, side, z, CLEAR),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide, emissive: '#100e09' })))
  add(new T.Mesh(grains(sheet, side, z, Math.round(650 * fewer), lifted),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#15130d' })))
  add(new T.Mesh(moss(side, z, Math.round(330 * fewer), lightGraphics ? 8 : 20),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: T.DoubleSide, emissive: '#060803' })))

  return pipe.localToWorld(tip)
}
