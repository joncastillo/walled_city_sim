import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { lightGraphics } from '../../../../engine/quality'
import { lampSmears, puddle, scrap } from './index'

// A heavy black rubber standing mat (P26): moulded coin studs inside a plain border, the crowns rubbed grey
// where people stand, silt caught round their feet, water lying in the hollows, one corner torn off and one
// curled up. Metres, origin on the floor at the middle.

const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x: number, z: number) => {
  const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, k), hash(i + 1, k), a), T.MathUtils.lerp(hash(i, k + 1), hash(i + 1, k + 1), a), b)
}
const fbm = (x: number, z: number) => noise(x, z) * .55 + noise(x * 2.3 + 7, z * 2.3 + 3) * .3 + noise(x * 5.1 + 1, z * 5.1 + 9) * .15
const smooth = T.MathUtils.smoothstep
const { lerp, clamp } = T.MathUtils

const THICK = .013, PITCH = .042, STUD = .0128, TALL = .0038, BORDER = .046

// The stud's section from its filleted foot to its flat crown: distance out from the axis, then height as a
// share of TALL.
const SECTION: [number, number][] = [[STUD + .0022, -.16], [STUD + .0008, .06], [STUD + .0001, .32], [STUD - .0005, .72],
  [STUD - .0014, .93], [STUD - .0028, 1], [STUD * .5, .99], [0, .98]]

// Reflections for a lane lit by bare bulbs and tubes: warm and neutral, with no sky in it.
let glints: T.Texture | undefined
function lampRoom() {
  if (glints) return glints
  glints = canvasMap(512, 256, c => {
    const r = random(47)
    c.fillStyle = '#100e0c'; c.fillRect(0, 0, 512, 256)
    c.fillStyle = '#4a453d'; c.fillRect(0, 0, 512, 40)
    for (let i = 0; i < 34; i++) {
      c.fillStyle = i % 4 ? 'rgba(214,204,184,.6)' : 'rgba(255,190,118,.85)'
      c.fillRect(r() * 512, 36 + r() * 76, 4 + r() * 16, 3 + r() * 18)
    }
  })
  glints.mapping = T.EquirectangularReflectionMapping
  return glints
}

export function wetMat(wide = 1.1, long = .6, seed = 14) {
  const g = new T.Group(), r = random(seed)
  const wetAt = (x: number, z: number) => smooth(fbm(x * 4.2 + seed, z * 4.2) + (noise(x * 38, z * 38) - .5) * .1, .53, .61)
  const lift = (x: number, z: number) => Math.max(0, x / wide + z / long - .72) ** 2 * .55
  // Above zero past the torn line across one corner. Its jag changes only along the tear, so every vertex
  // pulled back to it lands on the one line and no faces fold over each other.
  const tear = (x: number, z: number) => -x / wide - z / long - .86 - (noise((x / wide - z / long) * 26, seed) - .5) * .05
  const edgeIn = (x: number, z: number) => Math.min(wide / 2 - Math.abs(x), long / 2 - Math.abs(z))
  // The top of the flat rubber: a rounded shoulder at the edge, then a narrow raised lip inside the border.
  const surface = (x: number, z: number) => {
    const inside = edgeIn(x, z), bevel = Math.sqrt(clamp(1 - (1 - inside / .012) ** 2, 0, 1))
    const lip = smooth(inside, BORDER - .022, BORDER - .014) * (1 - smooth(inside, BORDER - .009, BORDER - .001))
    return THICK * (.55 + .45 * (inside < .012 ? bevel : 1)) + lip * .003 + lift(x, z) + noise(x * 7, z * 7) * .0016
  }
  // Where people stand the crowns are flattened and polished.
  const walkedAt = (x: number, z: number) => clamp(smooth(1 - Math.hypot((x + wide * .08) / (wide * .36), z / (long * .44)), 0, .55) * (.5 + fbm(x * 9, z * 9)), 0, 1)
  // Staggered rows of studs, none in the border or across the tear.
  const studded = (x: number, z: number) => edgeIn(x, z) > BORDER + STUD && tear(x, z) < -.035
  const studNear = (x: number, z: number) => {
    const row = Math.round(z / PITCH), shift = (row & 1) * PITCH / 2
    const cx = Math.round((x - shift) / PITCH) * PITCH + shift, cz = row * PITCH
    return studded(cx, cz) ? { far: Math.hypot(x - cx, z - cz), worn: walkedAt(cx, cz) } : { far: 1, worn: 0 }
  }
  // One sheet of each map covers the whole mat, seen from above. Canvas rows run from -Z to +Z.
  const u = (x: number) => x / wide + .5, v = (z: number) => .5 - z / long

  const step = lightGraphics ? .012 : .006
  const geo = new T.PlaneGeometry(wide, long, Math.round(wide / step), Math.round(long / step))
  geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i)
    const inside = edgeIn(x, z)
    // Edges nibbled by a few millimetres, and the far left corner torn away.
    if (inside < .002) { x *= 1 - noise(z * 31, seed) * .007; z *= 1 - noise(x * 31, seed) * .012 }
    const torn = tear(x, z)
    if (torn > 0) { x += torn * wide / 2; z += torn * long / 2 }
    p.setXYZ(i, x, surface(x, z), z)
    uv.setXY(i, u(x), v(z))
  }
  geo.computeVertexNormals()

  // The studs: true round mouldings with a crisp shoulder, one merged mesh.
  const around = lightGraphics ? 10 : 20
  const points: number[] = [], coords: number[] = [], faces: number[] = []
  const rows = Math.ceil(long / 2 / PITCH), cols = Math.ceil(wide / 2 / PITCH) + 1
  for (let row = -rows; row <= rows; row++) for (let col = -cols; col <= cols; col++) {
    const cx = col * PITCH + (row & 1) * PITCH / 2, cz = row * PITCH
    if (!studded(cx, cz)) continue
    const tall = TALL * (1 - .45 * walkedAt(cx, cz)) * (.93 + .14 * hash(col, row))
    const first = points.length / 3
    for (const [out, up] of SECTION) for (let k = 0; k < around; k++) {
      const a = k / around * Math.PI * 2, x = cx + Math.cos(a) * out, z = cz + Math.sin(a) * out
      points.push(x, surface(x, z) + up * tall, z)
      coords.push(u(x), v(z))
    }
    for (let ring = 0; ring < SECTION.length - 1; ring++) for (let k = 0; k < around; k++) {
      const a = first + ring * around + k, b = first + ring * around + (k + 1) % around
      // The last ring closes to a point, so one triangle each is enough there.
      faces.push(a, a + around, b)
      if (ring < SECTION.length - 2) faces.push(b, a + around, b + around)
    }
  }
  const studs = new T.BufferGeometry()
  studs.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  studs.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  studs.setIndex(faces)
  studs.computeVertexNormals()

  // Colour, gloss and grain, painted together at about a millimetre to the pixel.
  const W = lightGraphics ? 512 : 1024, H = Math.round(W * long / wide)
  const gloss = new Uint8ClampedArray(W * H * 4), grain = new Uint8ClampedArray(W * H * 4)
  const rubber = new T.Color('#232220'), dusty = new T.Color('#3d3a34'), rubbed = new T.Color('#625e55'),
    silt = new T.Color('#4c4436'), tide = new T.Color('#6a6152')
  const colour = canvasMap(W, H, k => {
    const img = k.createImageData(W, H), c = new T.Color()
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = ((i + .5) / W - .5) * wide, z = ((j + .5) / H - .5) * long
      const { far, worn } = studNear(x, z), inside = edgeIn(x, z)
      const crown = 1 - smooth(far, STUD - .0035, STUD - .0005)
      const rim = smooth(far, STUD - .0045, STUD - .0025) * (1 - smooth(far, STUD - .0018, STUD))
      // Water drains off the crowns and stands in the hollows between them.
      const wet = wetAt(x, z) * (1 - .75 * crown)
      const fine = noise(x * 420, z * 420), mottle = fbm(x * 26, z * 26)
      // Silt packs round the foot of each stud and against the lip, in clots rather than an even wash.
      const foot = smooth(far, STUD, STUD + .002) * (1 - smooth(far, STUD + .003, STUD + .009))
      const lipFoot = 1 - smooth(Math.abs(inside - BORDER), .002, .014)
      const dirt = smooth(fbm(x * 15 + 3, z * 15 + seed) + Math.max(foot * noise(x * 24 + 5, z * 24), lipFoot * .8) * .2 + (fine - .5) * .1, .55, .86) * (1 - crown)
      // A pale scum line where a pool has drawn back.
      const level = fbm(x * 4.2 + seed, z * 4.2) - .03 + (noise(x * 38, z * 38) - .5) * .1
      const scum = smooth(level, .455, .485) * (1 - smooth(level, .49, .505)) * smooth(noise(x * 90, z * 90), .5, .85) * smooth(noise(x * 13, z * 13), .45, .7) * (1 - crown)
      c.copy(rubber).lerp(dusty, smooth(mottle, .35, .75))
      c.lerp(rubbed, clamp(worn * (crown * .55 + rim * .5) * (.5 + mottle) + rim * .12, 0, 1))
      // The shoulder of the border is scuffed by boots and pails.
      c.lerp(rubbed, (1 - smooth(inside, .006, .016)) * smooth(noise(x * 34, z * 34), .4, .8) * .6)
      // The lip's crest is rubbed pale and a moulded groove runs just outside it.
      c.lerp(rubbed, (1 - smooth(Math.abs(inside - BORDER + .0115), .001, .004)) * smooth(mottle, .25, .65) * .65)
      c.multiplyScalar(1 - .45 * (1 - smooth(Math.abs(inside - BORDER + .024), .001, .0028)))
      c.lerp(silt, dirt * .75).lerp(tide, scum * .28)
      c.multiplyScalar((.88 + .24 * fine) * (1 - .24 * wet))
      c.convertLinearToSRGB()
      const at = (j * W + i) * 4
      img.data.set([c.r * 255, c.g * 255, c.b * 255, 255], at)
      const dry = .68 + .2 * noise(x * 70, z * 70) - .24 * worn * crown + .2 * dirt
      const shine = 255 * lerp(dry, .1, wet)
      gloss.set([shine, shine, shine, 255], at)
      // Pebbled mould grain, rubbed off the walked crowns and drowned under water.
      const bump = 128 + ((noise(x * 260, z * 260) - .5) * 150 * (1 - .7 * worn * crown) + (noise(x * 90, z * 90) - .5) * 60 + dirt * fine * 90) * (1 - wet)
      grain.set([bump, bump, bump, 255], at)
    }
    k.putImageData(img, 0, 0)
    // Grit scratches and heel drags, mostly where people stand.
    k.lineCap = 'round'
    const s = random(seed + 3)
    for (let i = 0; i < 260; i++) {
      const x = (i % 3 ? .42 + (s() - .5) * .6 : s()) * W, y = (i % 3 ? .5 + (s() - .5) * .7 : s()) * H
      const a = (s() - .5) * 1.1 + Math.PI / 2, far = 5 + s() * s() * 46
      k.strokeStyle = `rgba(146,137,120,${.06 + s() * .16})`
      k.lineWidth = .6 + s() * 1.4
      k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); k.stroke()
    }
  })
  const data = (pixels: Uint8ClampedArray) => {
    const map = canvasMap(W, H, k => { const img = k.createImageData(W, H); img.data.set(pixels); k.putImageData(img, 0, 0) })
    map.colorSpace = T.NoColorSpace
    return map
  }
  const skin = new T.MeshStandardMaterial({ map: colour, roughness: 1, roughnessMap: data(gloss), bumpMap: data(grain), bumpScale: .9, envMap: lampRoom(), envMapIntensity: .5 })
  const top = new T.Mesh(geo, skin), coins = new T.Mesh(studs, skin)
  for (const m of [top, coins]) { m.castShadow = m.receiveShadow = true; g.add(m) }
  // The cut sides, down to the floor.
  const edge = new T.MeshStandardMaterial({ color: '#211f1c', roughness: .7, side: T.DoubleSide })
  const across = geo.parameters.widthSegments + 1, down = geo.parameters.heightSegments + 1
  for (const [from, by, n] of [[0, 1, across], [across * (down - 1), 1, across], [0, across, down], [across - 1, across, down]]) {
    const points: number[] = [], index: number[] = []
    for (let i = 0; i < n; i++) {
      const v = from + by * i, x = p.getX(v), z = p.getZ(v)
      points.push(x, p.getY(v), z, x, lift(x, z), z)
      if (i) index.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1)
    }
    const side = new T.BufferGeometry()
    side.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    side.setAttribute('uv', new T.Float32BufferAttribute(points.length / 3 * 2, 2))
    side.setIndex(index); side.computeVertexNormals()
    g.add(new T.Mesh(side, edge))
  }
  // Water spilt round its foot, darkening the concrete.
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1
    const pool = puddle(.2 + r() * .24, .12 + r() * .14, seed + i * 5, .3)
    pool.traverse(o => { if (o instanceof T.Mesh) (o.material as T.MeshStandardMaterial).envMap = lampRoom() })
    pool.position.set((r() - .5) * wide * 1.05, -.003, side * long * (.44 + r() * .1))
    pool.rotation.y = r() * .6
    g.add(pool)
  }
  // Litter resting on the stud crowns, and crumbs caught on the flat border.
  for (let i = 0; i < 6; i++) {
    const bit = scrap(i % 3 ? 'crumbs' : 'paper', seed * 9 + i)
    bit.scale.setScalar(.3)
    let x = (r() - .4) * wide * .8, z = (r() - .3) * long * .7
    if (i % 3) { z = (i % 2 ? 1 : -1) * (long / 2 - .027); x = (r() - .5) * wide * .7 }
    bit.position.set(x, surface(x, z) + (studded(x, z) ? TALL : .0006), z)
    bit.rotation.y = r() * 6
    g.add(bit)
  }
  return g
}
