import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { lightGraphics } from '../../../../engine/quality'
import { matSheet } from './mat-sheet'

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

const THICK = .009, PITCH = .042, STUD = .0128, TALL = .0038, BORDER = .046

// The stud's section from its filleted foot to its flat crown: distance out from the axis, then height as a
// share of TALL.
const SECTION: [number, number][] = [[STUD + .0022, 0], [STUD + .0008, .06], [STUD + .0001, .32], [STUD - .0005, .72],
  [STUD - .0014, .93], [STUD - .0028, 1]]

// Reflections for a lane lit by bare bulbs and tubes: warm and neutral, with no sky in it.
let glints: T.Texture | undefined
function lampRoom() {
  if (glints) return glints
  glints = canvasMap(512, 256, c => {
    const r = random(47)
    c.fillStyle = '#100e0c'; c.fillRect(0, 0, 512, 256)
    c.fillStyle = '#4a453d'; c.fillRect(0, 0, 512, 40)
    // Broken tube reflections above the dimmer shop fronts.
    c.fillStyle = '#fff4dc'
    for (const [x, y, w] of [[32, 64, 70], [177, 95, 43], [260, 42, 88], [351, 77, 62], [418, 77, 31]]) {
      c.fillRect(x, y, w, 5)
    }
    for (let i = 0; i < 34; i++) {
      c.fillStyle = i % 4 ? 'rgba(214,204,184,.6)' : 'rgba(255,190,118,.85)'
      c.fillRect(r() * 512, 36 + r() * 76, 4 + r() * 16, 3 + r() * 18)
    }
  })
  glints.mapping = T.EquirectangularReflectionMapping
  return glints
}

// Pool centres and spans are local to the mat, in metres.
type Pool = [number, number, number, number]
export function wetMat(wide = 1.1, long = .6, seed = 14, pools: Pool[] = []) {
  const g = new T.Group()
  const lift = (x: number, z: number) => Math.max(0, x / wide - z / long - .78) ** 2 * .34
  const left = (z: number) => {
    const bite = .14 - (z / long + .5) + (noise(z * 175, seed) - .5) * .023
    return wide * (Math.max(0, bite) - .5)
  }
  const edgeIn = (x: number, z: number) => Math.min(wide / 2 - Math.abs(x), long / 2 - Math.abs(z))
  // The top of the flat rubber: a rounded shoulder at the edge, then a narrow raised lip inside the border.
  const surface = (x: number, z: number) => {
    const inside = edgeIn(x, z), bevel = Math.sqrt(clamp(1 - (1 - inside / .012) ** 2, 0, 1))
    const lip = smooth(inside, BORDER - .022, BORDER - .014) * (1 - smooth(inside, BORDER - .009, BORDER - .001))
    return THICK * (.55 + .45 * (inside < .012 ? bevel : 1)) + lip * .003 + lift(x, z) + noise(x * 7, z * 7) * .0016
  }
  // Where people stand the crowns are flattened and polished.
  const walkedAt = (x: number, z: number) => {
    const distance = Math.hypot((x + wide * .08) / (wide * .36), z / (long * .44))
    return clamp(smooth(1 - distance, 0, .55) * (.5 + fbm(x * 9, z * 9)), 0, 1)
  }
  const studded = (x: number, z: number) => edgeIn(x, z) > BORDER + STUD && x - left(z - PITCH / 2) > .058
  const height = (x: number, z: number) => {
    if (!studded(x, z)) return 0
    return TALL * (1 - .45 * walkedAt(x, z)) * (.93 + .14 * hash(x / PITCH, z / PITCH))
  }
  const studNear = (x: number, z: number) => {
    const row = Math.round(z / PITCH), shift = (row & 1) * PITCH / 2
    const cx = Math.round((x - shift) / PITCH) * PITCH + shift, cz = row * PITCH
    return studded(cx, cz) ? { far: Math.hypot(x - cx, z - cz), worn: walkedAt(cx, cz) } : { far: 1, worn: 0 }
  }
  const section = lightGraphics ? [SECTION[0], SECTION[1], SECTION[2], SECTION[3], SECTION[5]] : SECTION

  // Break up the pool margins with the same grain that leaves a tide mark as they recede.
  function waterLevel(x: number, z: number) {
    let depth = 0
    for (const [cx, cz, w, h] of pools) {
      const dx = (x - cx) / w, dz = (z - cz) / h
      depth = Math.max(depth, 1 - 4 * (dx * dx + dz * dz))
    }
    return fbm(x * 4.2 + seed, z * 4.2) + (noise(x * 38, z * 38) - .5) * .1 + depth * .32
      - lift(x, z) * 80 - noise(x * 7, z * 7) * .12
  }

  function basinAt(x: number, z: number) {
    return smooth(edgeIn(x, z), BORDER - .007, BORDER + .002) * smooth(x - left(z), .002, .018)
  }
  function wetness(basin: number, far: number, level: number) {
    return smooth(level, .46, .56) * basin * smooth(far, STUD - .001, STUD + .001)
  }

  // Let the film climb the fillet, using the existing rings so there is only one visible surface.
  const skinHeight = (x: number, z: number) => {
    const { far } = studNear(x, z)
    const wet = wetness(basinAt(x, z), far, waterLevel(x, z))
    const meniscus = 1 - smooth(far, STUD + .0008, STUD + .003)
    return surface(x, z) + wet * (.00035 + .00048 * meniscus)
  }
  const geo = matSheet({ wide, long, pitch: PITCH, surface: skinHeight, lift, left, height, section })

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
      const level = waterLevel(x, z)
      const basin = basinAt(x, z)
      const wet = wetness(basin, far, level)
      const fine = noise(x * 420, z * 420), mottle = fbm(x * 26, z * 26)
      // Silt packs round the foot of each stud and against the lip, in clots rather than an even wash.
      const foot = smooth(far, STUD, STUD + .002) * (1 - smooth(far, STUD + .003, STUD + .009))
      const lipFoot = 1 - smooth(Math.abs(inside - BORDER), .002, .014)
      const packed = Math.max(foot * noise(x * 24 + 5, z * 24), lipFoot * .8)
      const dirt = smooth(fbm(x * 15 + 3, z * 15 + seed) + packed * .2 + (fine - .5) * .1, .55, .86) * (1 - crown)
      const deposit = smooth(noise(x * 90, z * 90), .5, .85) * smooth(noise(x * 13, z * 13), .45, .7)
      const scum = smooth(level, .405, .44) * (1 - smooth(level, .45, .475)) * deposit * basin * (1 - crown)
      c.copy(rubber).lerp(dusty, smooth(mottle, .35, .75))
      c.lerp(rubbed, clamp(worn * (crown * .55 + rim * .5) * (.5 + mottle) + rim * .12, 0, 1))
      // The shoulder of the border is scuffed by boots and pails.
      c.lerp(rubbed, (1 - smooth(inside, .006, .016)) * smooth(noise(x * 34, z * 34), .4, .8) * .6)
      // The lip's crest is rubbed pale and a moulded groove runs just outside it.
      c.lerp(rubbed, (1 - smooth(Math.abs(inside - BORDER + .0115), .001, .004)) * smooth(mottle, .25, .65) * .65)
      c.multiplyScalar(1 - .45 * (1 - smooth(Math.abs(inside - BORDER + .024), .001, .0028)))
      c.lerp(silt, dirt * .75).lerp(tide, scum * .28)
      const grit = hash(i, j)
      const polish = worn * crown * smooth(mottle + .2 * fine, .31, .79)
      c.multiplyScalar((.78 + .25 * fine + .19 * grit) * (1 - .34 * wet - .3 * foot))
      c.convertLinearToSRGB()
      const at = (j * W + i) * 4
      img.data.set([c.r * 255, c.g * 255, c.b * 255, 255], at)
      const dry = .62 + .22 * noise(x * 70, z * 70) - .32 * polish + .2 * dirt
      const shine = 255 * lerp(dry, .145 + .16 * dirt + .045 * fine, wet)
      gloss.set([shine, shine, shine, 255], at)
      // Pebbled mould grain, rubbed off the walked crowns and drowned under water.
      const pebble = ((noise(x * 260, z * 260) - .5) * 150 + (grit - .5) * 65) * (1 - .75 * polish)
      const bump = 128 + (pebble + (noise(x * 90, z * 90) - .5) * 60 + dirt * fine * 90) * (1 - wet)
      grain.set([bump, bump, bump, 255], at)
    }
    k.putImageData(img, 0, 0)
    // Grit scratches and heel drags, mostly where people stand.
    k.beginPath()
    for (let row = -Math.ceil(long / (2 * PITCH)); row * PITCH < long / 2; row++) {
      for (let col = -Math.ceil(wide / (2 * PITCH)); col * PITCH < wide / 2; col++) {
        const x = (col + (row & 1) / 2) * PITCH, z = row * PITCH
        if (!studded(x, z)) continue
        const u = (x / wide + .5) * W, v = (z / long + .5) * H, radius = (STUD - .001) * W / wide
        k.moveTo(u + radius, v)
        k.arc(u, v, radius, 0, Math.PI * 2)
      }
    }
    k.clip()
    k.lineCap = 'round'
    const s = random(seed + 3)
    for (let i = 0; i < 260; i++) {
      const x = (i % 3 ? .42 + (s() - .5) * .6 : s()) * W, y = (i % 3 ? .5 + (s() - .5) * .7 : s()) * H
      const a = (s() - .5) * 1.1 + Math.PI / 2, far = 5 + s() * s() * 46
      k.strokeStyle = `rgba(146,137,120,${.06 + s() * .16})`
      k.lineWidth = .6 + s() * 1.4
      k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far); k.stroke()
    }
  }, false, 384)
  const data = (pixels: Uint8ClampedArray) => {
    const map = canvasMap(W, H, k => { const img = k.createImageData(W, H); img.data.set(pixels); k.putImageData(img, 0, 0) }, false, 384)
    map.colorSpace = T.NoColorSpace
    return map
  }
  const roughnessMap = data(gloss), bumpMap = data(grain)
  for (const map of [colour, roughnessMap, bumpMap]) map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const skin = new T.MeshStandardMaterial({
    map: colour, vertexColors: true, roughness: 1, roughnessMap, bumpMap, bumpScale: .32,
    envMap: lampRoom(), envMapIntensity: 1.45
  })
  const mat = new T.Mesh(geo, skin)
  mat.castShadow = mat.receiveShadow = true
  g.add(mat)
  return g
}
