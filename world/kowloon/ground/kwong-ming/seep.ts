import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { shadeLift } from '../../../../components/architecture/self-light'
import { random, rod } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { tag } from '../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { paintSeep, reach, STUB, TOP, WIDE, type Sheet } from './seep-paint'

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
function grains(sheet: Sheet, side: number, z: number, count: number) {
  const r = random(735), parts: [T.BufferGeometry, string][] = []
  for (let tries = 0; parts.length < count && tries < count * 80; tries++) {
    const x = (r() - .5) * WIDE * .94, y = .12 + r() * 1.85
    if (sheet.salt(x, y) < .25 + r() * .7) continue
    const size = .0008 + r() ** 3 * .0021, lump = new T.IcosahedronGeometry(size, 0)
    lump.rotateX(r() * 6.3).rotateY(r() * 6.3).scale(1, .6 + r() * .8, .6 + r() * .8)
    lump.computeBoundingBox()
    // Its back rests on the crust, whichever way it has turned.
    const back = lump.boundingBox!
    lump.translate(side * (1.5 - CLEAR - sheet.height(x, y)) - (side > 0 ? back.max.x : back.min.x), y, z + side * x)
    parts.push([lump, r() < .3 ? '#b9b3a0' : r() < .6 ? '#99927c' : '#7e7662'])
  }
  return joined(parts)
}

// Moss in the joint with the paving and creeping up the wall: low dark cushions furred with fine shoots.
function moss(side: number, z: number, cushions: number, shoots: number) {
  const r = random(736), parts: [T.BufferGeometry, string][] = []
  const tips = ['#2b3b19', '#36491d', '#445523', '#222f14', '#4c4824']
  const up = new T.Vector3(0, 1, 0), lean = new T.Vector3(), turn = new T.Quaternion()
  for (let i = 0; i < cushions; i++) {
    // Most sit in the joint; a few climb, smaller, where the wall stays wet.
    const climb = r() ** 3, y = .005 + climb * .2
    const along = (r() - .5) * .4 * (1 - climb * .7) + .02 * Math.sin(climb * 17)
    const wide = .0035 + r() ** 2 * .011 * (1 - climb * .6), deep = wide * (.18 + r() * .22)
    const face = 1.5 - CLEAR - .001
    const dome = new T.IcosahedronGeometry(wide, 1)
    dome.scale(deep / wide, .5 + r() * .5, .9 + r() * .6).translate(side * (face - deep), y, z + along)
    const tone = tips[Math.floor(r() * tips.length)]
    parts.push([dome, tone])
    for (let k = 0; k < shoots; k++) {
      // A point on the half of the cushion that faces the lane, and a shoot standing out of it.
      const a = r() * Math.PI * 2, out = Math.sqrt(r()), front = Math.sqrt(1 - out * out)
      lean.set(-side * front, out * Math.sin(a), out * Math.cos(a)).normalize()
      const long = .0028 + r() * .0042, shoot = new T.ConeGeometry(.0007 + r() * .0005, long, 3, 1, true)
      shoot.applyQuaternion(turn.setFromUnitVectors(up, lean))
      shoot.translate(side * (face - deep - front * deep) + lean.x * long * .35,
        y + out * Math.sin(a) * wide * .8 + lean.y * long * .35, z + along + out * Math.cos(a) * wide + lean.z * long * .35)
      parts.push([shoot, tone])
    }
  }
  return joined(parts)
}

// The broken end of the branch: a thick wall of cast iron, snapped unevenly, open into the dark.
function brokenEnd(radius: number, long: number, r: () => number) {
  const around = 28, bore = radius * .76, points: number[] = [], uvs: number[] = []
  const rim = Array.from({ length: around }, (_, i) => long - r() * r() * .03 - .006 * (1 + Math.sin(i * .9)))
  const at = (i: number, out: number, y: number) => {
    const a = i / around * Math.PI * 2
    return [Math.cos(a) * out, y, Math.sin(a) * out]
  }
  for (let i = 0; i < around; i++) {
    const j = (i + 1) % around, a = rim[i], b = rim[j]
    // Outer skin, the snapped edge and the inside of the bore.
    const faces = [
      [at(i, radius, 0), at(i, radius, a), at(j, radius, b), at(j, radius, 0)],
      [at(i, radius, a), at(i, bore, a - .002), at(j, bore, b - .002), at(j, radius, b)],
      [at(i, bore, a - .002), at(i, bore, 0), at(j, bore, 0), at(j, bore, b - .002)],
    ]
    for (const [p, q, s, t] of faces) for (const [n, point] of [p, q, s, p, s, t].entries()) {
      points.push(...point)
      uvs.push((i + +[false, false, true, false, true, true][n]) / around * 3, point[1] * 12)
    }
  }
  const made = new T.BufferGeometry()
  made.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  made.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  made.computeVertexNormals()
  return made
}

// A ragged collar of cement round the pipe where it was once made good, gritty and part gone. Its axis is y.
function makeGood(radius: number, r: () => number) {
  const around = 64, rings = 6, points: number[] = [], colours: number[] = [], index: number[] = []
  const phase = [r() * 6, r() * 6, r() * 6], tone = new T.Color()
  for (let k = 0; k <= rings; k++) for (let i = 0; i <= around; i++) {
    const a = i % around / around * Math.PI * 2, t = k / rings, grit = k && k < rings && i % around ? r() - .5 : 0
    const wide = radius * (1.85 + .25 * Math.sin(a * 2 + phase[0]) + .16 * Math.sin(a * 5 + phase[1]) + .09 * Math.sin(a * 13 + phase[2]))
    const out = T.MathUtils.lerp(radius * 1.02, wide, t)
    // Heaped against the iron, feathering out onto the wall, broken low on one side.
    const proud = .004 + .009 * (1 - t ** 1.6) * (.75 + .25 * Math.sin(a * 3 + phase[1])) + grit * .0035
    points.push(Math.cos(a) * out, proud, Math.sin(a) * out)
    tone.set('#787263').multiplyScalar(.82 + r() * .36 - t * .08)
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
  return made
}

// A lime icicle: knobbly, ringed, tapering to a wet rusty point.
function drip(long: number, wide: number, r: () => number) {
  const steps = 12
  const profile = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    return new T.Vector2(i === steps ? 0 : wide * (1 - .7 * t) * (.88 + r() * .24), -long * t)
  }).reverse()
  const made = new T.LatheGeometry(profile, 9)
  const at = made.attributes.position, colours: number[] = []
  const pale = new T.Color('#a49b80'), stained = new T.Color('#6e4a28'), tone = new T.Color()
  for (let i = 0; i < at.count; i++) {
    const t = -at.getY(i) / long
    // It grew crooked as the water found new sides.
    at.setX(i, at.getX(i) + Math.sin(t * 5) * wide * .35 * t)
    tone.lerpColors(pale, stained, t * t)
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
    transparent: true, depthWrite: false, roughness: 1, emissive: '#ffffff', emissiveMap: sheet.map, emissiveIntensity: .14 }))
  wet.position.set(side * 1.5, TOP / 2, z)
  wet.rotation.y = -side * Math.PI / 2
  add(wet)

  // The stub: a cast-iron branch sagging out of the wall, its socket cracked away to a jagged mouth.
  const iron = aged('#5d4636'), radius = .033, long = .115, r = random(734)
  const pipe = new T.Group()
  pipe.position.set(side * 1.5, STUB, z)
  // Local y runs out of the wall and a little down.
  pipe.rotation.z = side * (Math.PI / 2 + .2)
  add(pipe)
  // Its own faint light, or the shade lift below would wash the mortar's colours out to white.
  const cement = new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, emissive: '#15130f' })
  const collar = new T.Mesh(makeGood(radius, r), cement)
  // Stood a little out along the branch, so its tilted lower edge stays clear of the wall.
  collar.position.y = .016
  pipe.add(collar)
  // What is left of the socket: a round hub with a bead at its mouth, short of the break.
  rod(pipe, [0, .02, 0], [0, .05, 0], radius * 1.2, iron, 28)
  rod(pipe, [0, .046, 0], [0, .056, 0], radius * 1.3, iron, 28)
  const bored = iron.clone() as T.MeshStandardMaterial
  bored.side = T.DoubleSide
  pipe.add(new T.Mesh(brokenEnd(radius, long, r), bored))
  // Black bore, set back inside the broken end.
  rod(pipe, [0, .058, 0], [0, .06, 0], radius * .77, new T.MeshStandardMaterial({ color: '#0b0907', roughness: .35 }), 18)
  // Scabs of rust lifting off the iron, thickest on its underside.
  const scale = new T.MeshStandardMaterial({ color: '#6b3718', roughness: .9, flatShading: true })
  for (let i = 0; i < 60; i++) {
    const a = r() * 6.3, y = .06 + r() * .03, size = .0018 + r() ** 2 * .0038
    const scab = new T.Mesh(new T.IcosahedronGeometry(size, 0), scale)
    scab.position.set(Math.cos(a) * radius, y, Math.sin(a) * radius)
    scab.rotation.y = -a
    scab.scale.set(.35, 1 + r(), 1)
    pipe.add(scab)
  }
  shadeLift(pipe, .12)

  pipe.updateMatrixWorld(true)
  const lime = new T.MeshStandardMaterial({ vertexColors: true, roughness: .3, emissive: '#17140d' })
  // Lime icicles hang unevenly from the underside of the broken lip.
  for (const [along, length, wide, across] of [[.092, .062, .0062, -.006], [.086, .026, .0048, .012], [.08, .014, .0052, -.017],
    [.068, .034, .0038, .006], [.033, .017, .0058, -.012]]) {
    const under = pipe.localToWorld(new T.Vector3(0, along, 0))
    const nub = new T.Mesh(drip(length, wide, r), lime)
    nub.position.set(under.x, under.y - radius * (along < .06 ? 1.2 : .94), z + across)
    add(nub)
  }

  const fewer = lightGraphics ? .4 : 1
  add(new T.Mesh(grains(sheet, side, z, Math.round(900 * fewer)),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#3b382f' })))
  add(new T.Mesh(moss(side, z, Math.round(330 * fewer), lightGraphics ? 8 : 20),
    new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: T.DoubleSide, emissive: '#090d04' })))

  const mouth = pipe.localToWorld(new T.Vector3(0, long - .012, 0))
  mouth.y -= radius
  return mouth
}
