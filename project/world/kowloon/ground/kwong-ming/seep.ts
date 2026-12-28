import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { shadeLift } from '../../../../components/architecture/self-light'
import { random } from '../../../../../engine/objects'
import { lightGraphics } from '../../../../../engine/quality'
import { tag } from '../../../../../engine/tag'
import { flakes, flakeSkins, type Flake } from './seep-flakes'
import { paintSeep, STUB, TOP, WIDE, type Sheet } from './seep-paint'

// Water from a broken waste stub: damp stain, rust, runs, peeling limewash, salts and moss at the foot. Invented.
// Metres. The stain fills WIDE by TOP on the wall; the stub stays under the 2.36 ceiling of the covered way.
// The painted sheet lies this far off the wall face, plus its own relief.
const CLEAR = .002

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
function casting(side: number, radius: number, long: number, r: () => number) {
  const around = 72, bore = radius * .76
  // One long tongue left standing, and small irregular bites between.
  const rim = Array.from({ length: around }, (_, i) => {
    const a = i / around * Math.PI * 2
    return long - .011 * (1 + Math.sin(a + 2)) - .009 * blotch(Math.cos(a) * 190, Math.sin(a) * 190, 0) - r() * .0015
  })
  // Radius and distance out of the wall; null stands for the broken rim at that angle.
  const rings: [number, number | null, number?][] = [[1.05, 0], [1.05, .012], [1.07, .019], [1.2, .022], [1.21, .028],
    [1.2, .035], [1.2, .043], [1.31, .047], [1.32, .051], [1.3, .055], [1.03, .058], [1, .063], [1, .068],
    [1, null, -.008], [1, null, -.003], [.95, null], [.82, null, -.001], [.76, null, -.007], [.76, .066], [.02, .064]]
  const points: number[] = [], colours: number[] = [], index: number[] = []
  const tone = new T.Color(), black = new T.Color('#1d1410'), brown = new T.Color('#4a2a18'), orange = new T.Color('#8c4a1e')
  const lime = new T.Color('#8f8268'), dark = new T.Color('#060504')
  // Each stretch of the profile is cut into short steps, so pits and stains stay round instead of running its length.
  const steps = 6, fine: [number, number[], boolean][] = []
  for (let k = 0; k < rings.length - 1; k++) for (let j = 0; j < (k === rings.length - 2 ? steps + 1 : steps); j++) {
    const [w0, y0, b0 = 0] = rings[k], [w1, y1, b1 = 0] = rings[k + 1], t = j / steps
    fine.push([T.MathUtils.lerp(w0, w1, t), rim.map(edge => T.MathUtils.lerp(y0 ?? edge + b0, y1 ?? edge + b1, t)), k >= rings.length - 4])
  }
  fine.forEach(([wide, along, deep]) => {
    for (let i = 0; i < around; i++) {
      const a = i / around * Math.PI * 2, y = along[i], fleck = r(), cos = Math.cos(a), sin = Math.sin(a)
      const lump = blotch(cos * radius * 260, sin * radius * 260, y * 260) - .5
      const inside = wide < .8, R = wide * radius + (inside ? 0 : lump * .0022 + (fleck - .5) * .0004)
      points.push(cos * R, y, sin * R)
      const under = Math.max(0, -side * Math.cos(a))
      const patch = blotch(cos * radius * 95 + 9, sin * radius * 95, y * 95)
      tone.copy(black).lerp(brown, T.MathUtils.smoothstep(patch, .34, .62))
      tone.lerp(orange, T.MathUtils.clamp(T.MathUtils.smoothstep(blotch(cos * radius * 210, sin * radius * 210 + 4, y * 210), .56, .76)
        + (fleck - .8) * 1.5 + under * .15, 0, 1))
      // Where the water leaves, lime has crusted on the iron.
      tone.lerp(lime, T.MathUtils.clamp(under ** 5 * (.35 + y / long * .6) + (fleck - .6) * under, 0, .85))
      if (inside && deep) tone.lerp(dark, T.MathUtils.clamp((long - y) / .03, .5, 1))
      colours.push(tone.r, tone.g, tone.b)
    }
  })
  for (let k = 0; k < fine.length - 1; k++) for (let i = 0; i < around; i++) {
    const a = k * around + i, b = k * around + (i + 1) % around
    index.push(a, a + around, b + around, a, b + around, b)
  }
  const made = new T.BufferGeometry()
  made.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  made.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  made.setIndex(index)
  made.computeVertexNormals()
  return made
}

// A ragged collar of cement round the pipe where it was once made good: gritty, pitted, cracked and part gone.
// Its axis is y, square to the wall, so the whole feathered edge lies against it while the pipe sags through.
function makeGood(side: number, radius: number, r: () => number) {
  const around = 96, rings = 18, points: number[] = [], colours: number[] = [], index: number[] = []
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
    // Never inside the hub, however deep the bite.
    const wide = radius * Math.max(1.2, 1.85 + .25 * Math.sin(a * 2 + phase[0]) + .16 * Math.sin(a * 5 + phase[1])
      + .09 * Math.sin(a * 13 + phase[2]) + (r() - .5) * .08 - .6 * bite)
    const out = T.MathUtils.lerp(radius * .95, wide, t)
    const x = Math.cos(a) * out, z = Math.sin(a) * out
    const lumps = blotch(x * 260 + phase[0], 0, z * 260) - .5, grit = r() - .5, pit = r() < .06 && inner ? 1 : 0
    const crack = inner ? Math.max(...cracks.map(c => 1 - turned(a, c + .09 * Math.sin(t * 11 + c)) * out / .0036), 0) : 0
    // Heaped against the iron, feathering out to a thin edge just clear of the painted wall.
    const heap = .0095 * (1 - t ** 1.6) * (.75 + .25 * Math.sin(a * 3 + phase[1])) * (1 - .6 * bite)
    const proud = Math.max(.0036, .0038 + heap + (inner ? lumps * .004 + grit * .0012 : 0) - pit * .002 - crack * .003)
    points.push(x, proud, z)
    const under = Math.max(0, Math.cos(a - low))
    tone.set('#665e4b').multiplyScalar(.85 + grit * .34 + lumps * .5 - t * .08)
    // Dry and salted above, soaked and rust-streaked where the water leaves below.
    tone.lerp(salt, T.MathUtils.smoothstep(blotch(x * 150, 2, z * 150), .55, .8) * (1 - under) * .7)
    tone.lerp(damp, under ** 2 * (.45 + .4 * blotch(x * 190, 5, z * 190)))
    tone.lerp(rust, T.MathUtils.clamp(under ** 6 * (.9 - t * .4) + (1 - t) ** 4 * .35, 0, .8))
    tone.multiplyScalar(1 - .55 * Math.max(crack, pit * .7))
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

// A lime icicle: gritty, knuckled where it grew in fits, tapering to a wet rusty point.
function drip(long: number, wide: number, r: () => number) {
  const steps = 18, around = 11
  const profile = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    return new T.Vector2(i === steps ? 0 : wide * (1 - .72 * t ** .7) * (.8 + .22 * Math.sin(t * 23 + long * 900) + r() * .3), -long * t)
  }).reverse()
  const made = new T.LatheGeometry(profile, around)
  const at = made.attributes.position, colours: number[] = []
  const pale = new T.Color('#877c62'), stained = new T.Color('#4d2d17'), grimy = new T.Color('#4f4938'), tone = new T.Color()
  for (let i = 0; i < at.count; i++) {
    const t = -at.getY(i) / long, turn = Math.floor(i / (steps + 1)) % around
    // Ridged down its length, and grown crooked as the water found new sides.
    const ridge = 1 + .22 * Math.sin(turn / around * Math.PI * 6 + t * 4)
    at.setXYZ(i, at.getX(i) * ridge + Math.sin(t * 5) * wide * .45 * t, at.getY(i), at.getZ(i) * ridge)
    tone.lerpColors(pale, grimy, .5 + .5 * Math.sin(t * 19 + turn * 1.9)).lerp(stained, t ** 3)
    colours.push(tone.r, tone.g, tone.b)
  }
  made.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  made.computeVertexNormals()
  return made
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
  pipe.rotation.z = side * (Math.PI / 2 + .2)
  add(pipe)
  // Its own faint light, or the shade lift below would wash the mortar's colours out to white.
  const cement = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, emissive: '#100e09',
    // Broken faces stay sharp, so it reads as gritty mortar and not as something moulded.
    flatShading: true })
  const collar = new T.Mesh(makeGood(side, radius, r), cement)
  collar.position.set(side * 1.5, STUB, z)
  collar.rotation.z = side * Math.PI / 2
  add(collar)
  pipe.add(new T.Mesh(casting(side, radius, long, r),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .2, emissive: '#120b07' })))
  shadeLift(pipe, .12)

  pipe.updateMatrixWorld(true)
  const lime = new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: '#0e0c08' })
  // Lime icicles hang unevenly from the underside of the broken lip.
  for (const [along, length, wide, across] of [[.07, .046, .0055, -.006], [.064, .019, .0046, .011], [.052, .011, .005, -.018],
    [.045, .024, .0036, .008], [.038, .013, .0055, -.012]]) {
    const under = pipe.localToWorld(new T.Vector3(0, along, 0))
    const nub = new T.Mesh(drip(length, wide, r), lime)
    // Its root sits just inside the skin of the hub or barrel, round to one side by `across`.
    const skin = radius * (along < .056 ? 1.2 : 1)
    nub.position.set(under.x, under.y - Math.sqrt(skin * skin - across * across) + .0012, z + across)
    add(nub)
  }

  const fewer = lightGraphics ? .4 : 1
  // Skins of limewash still hanging by one edge round the patches they are leaving.
  const lifted = flakes(sheet, lightGraphics ? 26 : 56)
  add(new T.Mesh(flakeSkins(sheet, lifted, side, z, CLEAR),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: T.DoubleSide, emissive: '#100e09' })))
  add(new T.Mesh(grains(sheet, side, z, Math.round(650 * fewer), lifted),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#15130d' })))
  add(new T.Mesh(moss(side, z, Math.round(330 * fewer), lightGraphics ? 8 : 20),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: T.DoubleSide, emissive: '#060803' })))

  const mouth = pipe.localToWorld(new T.Vector3(0, long - .012, 0))
  mouth.y -= radius
  return mouth
}
