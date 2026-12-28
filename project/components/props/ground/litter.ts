import * as T from 'three'
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random, rod } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { noise, stone } from '.'
import { crushedPacket, foldOver } from './folds'
import { soddenSheet } from './sodden'

// Litter: folded paper, crimped wrappers, film, torn card, dented tins, bottles and grit, and the drifts they
// lie in. Invented wrappers and papers; no real brand or copied print. Metres, floor at y = 0.

type Rand = () => number
// How a piece behaves in a pile: soft things drape over what is there, hard things sit on it and are not
// draped over, loose bits only rest on it.
type Lie = 'soft' | 'hard' | 'loose'

// ---- Sheets ----

type Fold = { cuts?: number, crumple: number, folds: number, lift: number, torn?: number, crimp?: boolean, creases?: number, relief?: number }

// A sheet w by d, its edges torn, ridged where it was crushed and turned up along straight folds. The folds
// turn the paper about a line without stretching it, so flaps stand off the floor as real ones do. `creases`
// bends it back and forth along lines right across it, as a sheet that was balled up and has half opened;
// it is then pressed down to stand no higher than `relief`.
export function crumpledSheet(w: number, d: number, r: Rand, { cuts = 10, crumple, folds, lift, torn = .2, crimp = false, creases = 0, relief = .03 }: Fold) {
  const n = lightGraphics ? Math.max(4, Math.round(cuts * .6)) : cuts
  const geo = new T.PlaneGeometry(1, 1, n, n)
  geo.rotateX(-Math.PI / 2)
  const p = geo.attributes.position, s = r() * 90
  // How far each of the four edges is eaten in, and the one corner torn off.
  const bite = (along: number, side: number) => torn * noise(along * 4 + s + side * 17, side * 3.1) * (.55 + .45 * noise(along * 9 + s, side))
  const cx = r() < .5 ? -1 : 1, cz = r() < .5 ? -1 : 1, gone = torn * (.6 + r() * 1.6)
  const ridges = Array.from({ length: 7 }, (_, i) => {
    const a = r() * Math.PI
    return { x: Math.cos(a), z: Math.sin(a), at: (r() - .5) * .8 * Math.min(w, d), wide: (.12 + r() * .2) * Math.max(w, d), high: (i % 3 ? 1 : -.8) * (.4 + r() * .6) }
  })
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getZ(i)
    let x = -.5 + bite(v, 0) + (u + .5) * (1 - bite(v, 0) - bite(v, 1))
    let z = -.5 + bite(u, 2) + (v + .5) * (1 - bite(u, 2) - bite(u, 3))
    const corner = Math.max(0, x * cx + z * cz - (1 - gone))
    x -= corner * cx / 2; z -= corner * cz / 2
    // The crimped seals at the two ends of a packet are cut in small teeth.
    const seal = crimp && Math.abs(u) > .36
    if (crimp && Math.abs(u) > .49) x += (Math.round((v + .5) * n) % 2 ? .02 : -.012) * Math.sign(u)
    x *= w; z *= d
    let y = 0
    for (const ridge of ridges) y += ridge.high * Math.max(0, 1 - Math.abs(x * ridge.x + z * ridge.z - ridge.at) / ridge.wide)
    y = y * crumple * .55 + (noise(x * 70 + s, z * 70) - .5) * crumple * .3
    if (seal) y = y * .2 + (Math.round((v + .5) * n) % 2) * .0022
    p.setXYZ(i, x, y, z)
  }
  for (let f = 0; f < creases; f++) {
    const a = r() * Math.PI, nx = Math.cos(a), nz = Math.sin(a), at = (r() - .5) * .7 * Math.min(w, d)
    const turn = (f % 2 ? 1 : -1) * (.3 + r() * .65), c = Math.cos(turn), q = Math.sin(turn)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), over = x * nx + z * nz - at
      if (over <= 0) continue
      const move = over * c - y * q - over
      p.setXYZ(i, x + nx * move, over * q + y * c, z + nz * move)
    }
  }
  if (creases) {
    let low = Infinity, top = -Infinity
    for (let i = 0; i < p.count; i++) { low = Math.min(low, p.getY(i)); top = Math.max(top, p.getY(i)) }
    const press = Math.min(1, relief / (top - low))
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * press)
  }
  for (let f = 0; f < folds; f++) {
    const a = r() * Math.PI * 2, nx = Math.cos(a), nz = Math.sin(a), at = (.12 + r() * .22) * Math.min(w, d)
    let far = 0
    for (let i = 0; i < p.count; i++) far = Math.max(far, p.getX(i) * nx + p.getZ(i) * nz - at)
    if (far <= 0) continue
    // No flap rises further than `lift`.
    const turn = Math.min(2.4, Math.asin(Math.min(1, lift / far)) * (.5 + r() * .5)), c = Math.cos(turn), q = Math.sin(turn)
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), over = x * nx + z * nz - at
      if (over <= 0) continue
      const move = over * c - y * q - over
      p.setXYZ(i, x + nx * move, over * q + y * c, z + nz * move)
    }
  }
  geo.computeBoundingBox()
  geo.translate(0, .0012 - geo.boundingBox!.min.y, 0)
  geo.computeVertexNormals()
  return geo
}

// Card has an edge: a lower face, the same face `thick` above it, and the fluted side between them.
function slabOf(top: T.BufferGeometry, thick: number) {
  const upper = top.clone().translate(0, thick, 0), low = top.clone(), index = top.index!
  for (let i = 0; i < index.count; i += 3) {
    const a = low.index!.getX(i + 1)
    low.index!.setX(i + 1, low.index!.getX(i + 2)); low.index!.setX(i + 2, a)
  }
  const n = Math.round(Math.sqrt(top.attributes.position.count)) - 1, ring: number[] = []
  for (let i = 0; i < n; i++) ring.push(i)
  for (let i = 0; i < n; i++) ring.push(i * (n + 1) + n)
  for (let i = n; i > 0; i--) ring.push(n * (n + 1) + i)
  for (let i = n; i > 0; i--) ring.push(i * (n + 1))
  const p = top.attributes.position, position: number[] = [], uv: number[] = []
  let run = 0
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    const step = Math.hypot(p.getX(b) - p.getX(a), p.getZ(b) - p.getZ(a))
    for (const [k, up, u] of [[a, 0, run], [b, 1, run + step], [b, 0, run + step], [a, 0, run], [a, 1, run], [b, 1, run + step]]) {
      position.push(p.getX(k), p.getY(k) + up * thick, p.getZ(k)); uv.push(u * 90, up)
    }
    run += step
  })
  const edge = new T.BufferGeometry()
  edge.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  edge.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  edge.computeVertexNormals()
  return { face: mergeGeometries([upper, low])!, edge }
}

// ---- Skins ----

// Creases rubbed pale on one side and dark on the other, water rings and grit, on any printed base.
function soil(c: CanvasRenderingContext2D, w: number, h: number, r: Rand) {
  for (let k = 0; k < 8; k++) {
    const x = r() * w, y = r() * h, far = 10 + r() * r() * 80, stain = c.createRadialGradient(x, y, far * .55, x, y, far)
    stain.addColorStop(0, 'rgba(96,72,38,.2)'); stain.addColorStop(.85, 'rgba(84,60,30,.34)'); stain.addColorStop(1, 'rgba(84,60,30,0)')
    c.fillStyle = stain; c.fillRect(x - far, y - far, far * 2, far * 2)
  }
  c.lineWidth = 1
  for (let k = 0; k < 46; k++) {
    const x = r() * w, y = r() * h, dx = (r() - .5) * 90, dy = (r() - .5) * 70
    for (const [off, ink] of [[0, 'rgba(62,48,30,.3)'], [1.2, 'rgba(255,252,240,.4)']] as const) {
      c.strokeStyle = ink
      c.beginPath(); c.moveTo(x, y + off); c.lineTo(x + dx, y + dy + off); c.stroke()
    }
  }
  for (let k = 0; k < 900; k++) { c.fillStyle = `rgba(32,24,14,${.15 + r() * .4})`; c.fillRect(r() * w, r() * h, .6 + r() * r() * 3, .6 + r() * r() * 2) }
  // Soaked in from the floor: the whole print is dulled, then mud is trodden on in patches with spatter round them.
  c.fillStyle = 'rgba(104,90,66,.2)'; c.fillRect(0, 0, w, h)
  for (let k = 0; k < 7; k++) {
    const x = r() * w, y = r() * h, far = 14 + r() * r() * 60, mud = c.createRadialGradient(x, y, 0, x, y, far)
    mud.addColorStop(0, 'rgba(52,40,24,.6)'); mud.addColorStop(.6, 'rgba(58,45,28,.3)'); mud.addColorStop(1, 'rgba(58,45,28,0)')
    c.fillStyle = mud; c.fillRect(x - far, y - far, far * 2, far * 2)
    for (let j = 0; j < 22; j++) {
      c.fillStyle = 'rgba(46,35,20,.32)'
      c.beginPath(); c.arc(x + (r() - .5) * far * 2.4, y + (r() - .5) * far * 1.6, .4 + r() * r() * 2, 0, 7); c.fill()
    }
  }
}

function newsSkin(base: string, seed: number) {
  return canvasMap(384, 288, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 384, 288)
    c.fillStyle = 'rgba(36,32,28,.62)'
    // A headline, a screened picture and narrow columns of small type.
    for (let x = 22; x < 250; x += 19) c.fillRect(x, 18, 14, 17)
    for (let y = 50; y < 128; y += 3) for (let x = 250; x < 362; x += 3) { c.fillStyle = `rgba(36,32,28,${.2 + noise(x * .06, y * .06) * .7})`; c.fillRect(x, y, 2, 2) }
    c.fillStyle = 'rgba(36,32,28,.55)'
    for (let col = 16; col < 370; col += 45) for (let y = col > 230 ? 136 : 46; y < 272; y += 5)
      for (let x = col; x < col + 37; x += 4) if (r() < .86) c.fillRect(x, y, 2 + r() * 1.4, 2.4)
    soil(c, 384, 288, r)
  })
}

function label(base: string, band: string, ink: string, words: number[], seed: number) {
  return canvasMap(256, 160, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 256, 160)
    c.fillStyle = band; c.fillRect(0, 34, 256, 68)
    c.fillStyle = ink
    c.font = 'bold 44px "KaiTi","Noto Serif CJK TC",serif'; c.textAlign = 'center'
    // Twice round, so a tin or bottle shows its name from either side.
    for (const x of [64, 192]) c.fillText(String.fromCharCode(...words), x, 84)
    for (let y = 114; y < 148; y += 7) for (let x = 14; x < 240; x += 6 + r() * 12) c.fillRect(x, y, 3 + r() * 7, 2.4)
    c.fillRect(0, 10, 256, 5); c.fillRect(0, 152, 256, 3)
    soil(c, 256, 160, r)
  })
}

function kraft(base: string, seed: number) {
  return canvasMap(256, 192, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 256, 192)
    // The flutes show through the soaked liner.
    for (let x = 0; x < 256; x += 9) { c.fillStyle = 'rgba(40,24,8,.07)'; c.fillRect(x, 0, 4, 192) }
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(40,26,10,.18)' : 'rgba(230,205,160,.14)'; c.fillRect(r() * 256, r() * 192, 1 + r() * 3, 1) }
    c.fillStyle = 'rgba(196,168,104,.55)'; c.fillRect(0, 70 + r() * 40, 256, 24)
    c.strokeStyle = 'rgba(120,34,24,.55)'; c.lineWidth = 5; c.strokeRect(36, 28, 90, 44)
    c.fillStyle = 'rgba(40,30,20,.5)'
    for (let y = 40; y < 68; y += 9) for (let x = 44; x < 116; x += 9 + r() * 6) c.fillRect(x, y, 6, 4)
    soil(c, 256, 192, r)
  })
}

// Fine wrinkles in thin plastic, as a height map.
function wrinkles() {
  const map = canvasMap(256, 256, c => {
    const r = random(61)
    c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 240; i++) {
      c.strokeStyle = i % 2 ? '#b4b4b4' : '#505050'; c.lineWidth = .6 + r() * 2
      const x = r() * 256, y = r() * 256
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 60, y + (r() - .5) * 60); c.stroke()
    }
  })
  map.colorSpace = T.NoColorSpace
  return map
}

// Colour and roughness for a muddied gloss surface: clean where the map is pale and shiny, matt where caked.
function muddy(seed: number) {
  const paint = (clean: string, caked: string) => canvasMap(128, 128, c => {
    const r = random(seed)
    c.fillStyle = clean; c.fillRect(0, 0, 128, 128)
    c.fillStyle = caked
    for (let i = 0; i < 420; i++) { c.beginPath(); c.arc(r() * 128, r() ** 1.6 * 128, .5 + r() * r() * r() * 13, 0, 7); c.fill() }
  })
  const roughnessMap = paint('#2c2c2c', 'rgba(225,225,225,.6)')
  roughnessMap.colorSpace = T.NoColorSpace
  return { map: paint('#ffffff', 'rgba(150,122,84,.55)'), roughnessMap, roughness: 1 }
}

let skins: ReturnType<typeof makeSkins> | undefined
function makeSkins() {
  // Flat facets, so every crease catches the light sharply.
  const lit = (p: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial({ side: T.DoubleSide, flatShading: true, ...p })
  const bump = wrinkles()
  const film = (color: string, roughness: number, opacity: number) => lit({ color, roughness, bumpMap: bump, bumpScale: 1.4, transparent: opacity < 1, opacity, depthWrite: opacity === 1 })
  const packs: [string, string, string, number[]][] = [
    ['#b79a34', '#8c2a1c', '#eadc9c', [0x91d1, 0x9999]], ['#cfcabb', '#27507c', '#e4e0d2', [0x6c38, 0x5802]],
    ['#557a39', '#d6c558', '#2f4a22', [0x9752, 0x8c46]], ['#91395a', '#e9d8dc', '#6f2a52', [0x548c, 0x6885]]]
  const printed = packs.map(([base, band, ink, words], i) => label(base, band, ink, words, 3 + i))
  return {
    paper: [['#a39a82', .66], ['#86734f', .7], ['#aba799', .58], ['#645539', .72]].map(([base, rough], i) => lit({ map: newsSkin(base as string, 40 + i), roughness: rough as number })),
    wrapper: printed.map(map => lit({ map, roughness: .34, metalness: .12, bumpMap: bump, bumpScale: .8 })),
    film: [film('#b9bdbd', .12, .55), film('#998d88', .16, .6), film('#aaa697', .34, 1)],
    card: [lit({ map: kraft('#705537', 71), roughness: .86 }), lit({ map: kraft('#8a6e4a', 72), roughness: .8 })],
    cardEdge: lit({ roughness: .9, map: canvasMap(64, 16, c => {
      c.fillStyle = '#4a3720'; c.fillRect(0, 0, 64, 16)
      c.strokeStyle = '#a08660'; c.lineWidth = 2; c.beginPath()
      for (let x = 0; x <= 64; x++) c.lineTo(x, 8 + 5 * Math.sin(x / 64 * Math.PI * 8))
      c.stroke(); c.fillStyle = '#8f744e'; c.fillRect(0, 0, 64, 3); c.fillRect(0, 13, 64, 3)
    }) }),
    tin: printed.map(map => new T.MeshStandardMaterial({ map, roughness: .42, metalness: .35 })),
    // Dropped bags: the same prints faded and browned, and two plain ones, foil inside out and brown paper film.
    packet: [...printed.map((map, i) => lit({ map, color: ['#a9a08c', '#b4ae9e', '#948a76', '#a39b90'][i], roughness: .38, metalness: .12, bumpMap: bump, bumpScale: 1.6 })),
      lit({ color: '#8d8c84', roughness: .3, metalness: .7, bumpMap: bump, bumpScale: 2 }),
      lit({ color: '#77654a', roughness: .46, bumpMap: bump, bumpScale: 2 })],
    steel: new T.MeshStandardMaterial({ color: '#85857c', roughness: .36, metalness: .75, map: canvasMap(128, 128, c => {
      const r = random(83)
      c.fillStyle = '#d8d8d2'; c.fillRect(0, 0, 128, 128)
      for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? 'rgba(120,62,24,.4)' : 'rgba(40,34,26,.35)'; c.beginPath(); c.arc(r() * 128, r() * 128, .5 + r() * r() * 9, 0, 7); c.fill() }
    }) }),
    // Bottles off the floor: a film of dried mud dulls the glass in patches.
    glass: ['#4a6250', '#6b4a24', '#8a968c'].map((color, i) => new T.MeshStandardMaterial({ color, metalness: .15, transparent: true, opacity: .84, ...muddy(91 + i) })),
    grit: [stone('#aaa492', .75, 31), stone('#7c735f', .6, 33)],
    bamboo: ['#8a6c40', '#948a70', '#5f5138'].map(color => new T.MeshStandardMaterial({ color, roughness: .7 })),
    butt: new T.MeshStandardMaterial({ color: '#bcb6a4', roughness: .85 }),
    filter: new T.MeshStandardMaterial({ color: '#9a6a34', roughness: .8 }),
  }
}
export const litterSkins = () => skins ??= makeSkins()

// ---- Pieces ----

// Presses a few dents into a tin lying along its own Y, and flattens it if it has been trodden on.
function dent(geo: T.BufferGeometry, dents: [number, number, number][], flat: number) {
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x)
    let k = 1
    for (const [at, along, deep] of dents) k -= deep * Math.max(0, 1 - Math.hypot(Math.atan2(Math.sin(a - at), Math.cos(a - at)) / .9, (y - along) / .032))
    p.setXYZ(i, x * k, y, z * k * flat)
  }
  geo.computeVertexNormals()
  return geo
}

// Lays a shape turned about Y on its side along X, resting on the floor.
function laid(geo: T.BufferGeometry) {
  geo.rotateZ(-Math.PI / 2)
  geo.computeBoundingBox()
  return geo.translate(0, .0008 - geo.boundingBox!.min.y, 0)
}

const lathe = (profile: number[][], sides: number) => new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), sides)

// A ball of paper or a slumped bag: a sphere crushed in from many sides, so that it is all flat facets
// meeting in sharp creases, then left to settle on its flat. Its underside rests on y = 0.
function crushed(size: number, r: Rand, squat: number) {
  let geo: T.BufferGeometry = new T.IcosahedronGeometry(size, lightGraphics ? 3 : 6)
  geo.deleteAttribute('normal')
  geo = mergeVertices(geo)
  const p = geo.attributes.position, v = new T.Vector3()
  const presses = Array.from({ length: 16 }, () => ({ n: new T.Vector3(r() - .5, r() - .5, r() - .5).normalize(), at: size * (.42 + r() * .45), deep: 1 + r() * .5 }))
  const long = 1 + r() * .5, s = r() * 50
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    for (const { n, at, deep } of presses) {
      const past = v.dot(n) - at
      if (past > 0) v.addScaledVector(n, -past * deep)
    }
    v.multiplyScalar(1 + (noise(v.x / size * 3 + s, (v.y - v.z) / size * 3) - .5) * .35)
    p.setXYZ(i, v.x * long, v.y * squat, v.z)
  }
  geo.computeBoundingBox()
  geo.translate(0, .001 - geo.boundingBox!.min.y, 0)
  geo.computeVertexNormals()
  return geo
}

export function paperBall(size: number, seed: number) {
  const g = new T.Group(), r = random(seed), papers = litterSkins().paper
  g.add(new T.Mesh(crushed(size, r, .55 + r() * .3), papers[Math.floor(r() * papers.length)]))
  g.userData.lie = 'loose' satisfies Lie
  return g
}

const bagSkins = new Map<string, T.MeshStandardMaterial>()
// A thin plastic carrier, slumped, its two handles knotted and lying out to one side.
export function carrierBag(size: number, seed: number, tint: string) {
  const g = new T.Group(), r = random(seed)
  let skin = bagSkins.get(tint)
  if (!skin) {
    skin = litterSkins().film[2].clone()
    skin.color.set(tint); skin.roughness = .34
    bagSkins.set(tint, skin)
  }
  g.add(new T.Mesh(crushed(size, r, .5 + r() * .2), skin))
  const turn = r() * 6.3
  for (const side of [-1, 1]) {
    const tail = crumpledSheet(size * 1.3, size * .42, r, { cuts: 7, crumple: .008, folds: 1, lift: .012, torn: .15, creases: 3, relief: size * .35 })
    tail.rotateY(turn + side * .4).translate(Math.cos(turn + side * .4) * size * 1.2, size * .12, -Math.sin(turn + side * .4) * size * 1.2)
    g.add(new T.Mesh(tail, skin))
  }
  g.userData.lie = 'loose' satisfies Lie
  return g
}

export type Scrap = 'paper' | 'wrapper' | 'film' | 'card' | 'can' | 'bottle' | 'stick' | 'crumbs'
export function scrap(kind: Scrap, seed: number) {
  const g = new T.Group(), r = random(seed), s = litterSkins()
  const one = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const add = (geo: T.BufferGeometry, material: T.Material) => g.add(new T.Mesh(geo, material))
  // Grit has no `lie`: it stays on the floor, under whatever falls on it.
  if (kind !== 'crumbs') g.userData.lie = (kind === 'can' || kind === 'bottle' ? 'hard' : kind === 'stick' ? 'loose' : 'soft') satisfies Lie
  if (kind === 'paper') add(foldOver(crumpledSheet(.11 + r() * .14, .09 + r() * .11, r, { cuts: 16, crumple: .008 + r() * .012, folds: 1, lift: .012 + r() * r() * .03, creases: 4 + Math.floor(r() * 5), relief: .014 + r() * r() * .04 }), r, 1 + Math.floor(r() * 2)), one(s.paper))
  else if (kind === 'wrapper') add(crushedPacket(.1 + r() * .06, .055 + r() * .035, r), one(s.packet))
  else if (kind === 'film') add(crumpledSheet(.1 + r() * .11, .08 + r() * .07, r, { cuts: 14, crumple: .016 + r() * .016, folds: 3, lift: .008 + r() * .014, torn: .14, creases: 9, relief: .012 + r() * .018 }), one(s.film))
  else if (kind === 'card') {
    const { face, edge } = slabOf(crumpledSheet(.15 + r() * .18, .11 + r() * .12, r, { cuts: 7, crumple: .003, folds: 1, lift: .006 + r() * .016, torn: .16, creases: 2, relief: .006 + r() * .012 }), .0042)
    add(face, one(s.card))
    add(edge, s.cardEdge)
  } else if (kind === 'can') {
    const dents = Array.from({ length: 3 }, (): [number, number, number] => [r() * 6.3 - 3.15, (r() - .5) * .08, .12 + r() * .22]), flat = r() < .35 ? .55 + r() * .2 : 1
    const sides = lightGraphics ? 10 : 18
    // Rolled rims and sunk lids; the paper label stands a hair off the body.
    const body = lathe([[0, -.052], [.027, -.052], [.0285, -.0575], [.0318, -.0565], [.0305, -.052], [.0315, -.047], [.0315, -.028], [.0315, -.01], [.0315, .01], [.0315, .028], [.0315, .047], [.0305, .052], [.0318, .0565], [.0285, .0575], [.027, .052], [0, .052]], sides)
    const skin = new T.CylinderGeometry(.0321, .0321, .088, sides, 6, true)
    // Both are laid down by the same amount, so the label stays on the tin.
    for (const [geo, material] of [[body, s.steel], [skin, s.tin[seed % s.tin.length]]] as const) add(dent(geo, dents, flat).rotateZ(-Math.PI / 2).translate(0, .0325 * flat + .001, 0), material)
  } else if (kind === 'bottle') {
    const sides = lightGraphics ? 10 : 18
    add(laid(lathe([[0, -.096], [.028, -.1], [.0318, -.093], [.0318, .03], [.029, .048], [.015, .072], [.012, .084], [.0115, .11], [.0145, .113], [.0145, .122], [.0095, .124]], sides)), one(s.glass))
    add(new T.CylinderGeometry(.0324, .0324, .062, sides, 1, true).rotateZ(-Math.PI / 2).translate(-.035, .0326, 0), s.tin[(seed + 1) % s.tin.length])
  } else if (kind === 'stick') {
    // A thrown-away chopstick or a split sliver of bamboo, chopstick sized.
    const half = .05 + r() * .06, thick = .0018 + r() * .0016, tone = one(s.bamboo)
    const bend = (r() - .5) * .012
    rod(g, [-half, thick, 0], [0, thick, bend], thick, tone, 6)
    rod(g, [0, thick, bend], [half, thick, bend * .4], thick * .75, tone, 6)
  } else {
    // Grit and broken mortar, torn shreds and now and then a cigarette end.
    const bits = new Map<T.Material, T.BufferGeometry[]>()
    const strew = (geo: T.BufferGeometry, material: T.Material) => bits.set(material, [...bits.get(material) ?? [], geo])
    for (let i = 0; i < 12; i++) {
      const size = .002 + r() * r() * .007, geo = new T.DodecahedronGeometry(size, 0), p = geo.attributes.position
      // Corners at the same place move together, so the chip stays closed.
      for (let k = 0; k < p.count; k++) {
        const j = 1 + (noise(p.getX(k) * 900 + i * 7, (p.getY(k) + p.getZ(k) * 2) * 900) - .5) * .9
        p.setXYZ(k, p.getX(k) * j * 1.3, p.getY(k) * j * .5, p.getZ(k) * j)
      }
      geo.computeVertexNormals(); geo.rotateY(r() * 6); geo.computeBoundingBox()
      strew(geo.translate((r() - .5) * .2, .0006 - geo.boundingBox!.min.y, (r() - .5) * .2), one(s.grit))
    }
    for (let i = 0; i < 5; i++) strew(crumpledSheet(.008 + r() * .02, .006 + r() * .014, r, { cuts: 4, crumple: .002, folds: 1, lift: .004, torn: .4 }).translate((r() - .5) * .22, 0, (r() - .5) * .22), one(s.paper))
    for (const [material, list] of bits) add(mergeGeometries(list)!, material)
    if (r() < .45) {
      const x = (r() - .5) * .18, z = (r() - .5) * .18, a = r() * 6, dx = Math.cos(a) * .03, dz = Math.sin(a) * .03
      const at = (t: number): [number, number, number] => [x + dx * t, .0046, z + dz * t]
      rod(g, at(0), at(.62), .0038, s.butt, 8)
      rod(g, at(.62), at(1), .004, s.filter, 8)
    }
  }
  return g
}

// ---- Piles ----

// Lays pieces down one after another, each on what is already there, so that they rest on one another and do
// not run through. A piece says how it lies in userData.lie; one that does not is left alone.
export function settle(pile: T.Group, high = .045) {
  const cell = .02, heights = new Map<string, number>(), hard = new Set<string>()
  const at = (i: number, k: number) => heights.get(i + ',' + k) ?? 0
  const under = (x: number, z: number) => {
    const u = x / cell, v = z / cell, i = Math.floor(u), k = Math.floor(v), a = u - i, b = v - k
    return T.MathUtils.lerp(T.MathUtils.lerp(at(i, k), at(i + 1, k), a), T.MathUtils.lerp(at(i, k + 1), at(i + 1, k + 1), a), b)
  }
  // Paper is too stiff to follow every step under it, so it rides on the average of a hand's breadth.
  const over = (x: number, z: number) => (under(x, z) * 2 + under(x - .03, z) + under(x + .03, z) + under(x, z - .03) + under(x, z + .03)) / 6
  const v = new T.Vector3()
  for (const piece of pile.children) {
    const lie = piece.userData.lie as Lie | undefined
    if (!lie) continue
    const points = () => {
      const all: T.Vector3[] = [], seen = new Set<string>()
      piece.updateMatrixWorld(true)
      const back = pile.matrixWorld.clone().invert()
      piece.traverse(o => {
        if (!(o instanceof T.Mesh)) return
        const p = o.geometry.attributes.position, to = back.clone().multiply(o.matrixWorld)
        for (let i = 0; i < p.count; i++) {
          const key = p.getX(i).toFixed(4) + p.getY(i).toFixed(4) + p.getZ(i).toFixed(4)
          if (!seen.has(key)) { seen.add(key); all.push(new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(to)) }
        }
      })
      return all
    }
    let found = points()
    if (lie === 'soft') {
      // Paper does not lie through a tin or a bottle: it is nudged off to one side.
      const step = piece.position.z < 0 ? -.035 : .035
      for (let t = 0; t < 6 && found.some(q => hard.has(Math.round(q.x / cell) + ',' + Math.round(q.z / cell))); t++) {
        piece.position.z += step
        found = points()
      }
      piece.traverse(o => {
        if (!(o instanceof T.Mesh)) return
        o.updateMatrixWorld(true)
        const toPile = pile.matrixWorld.clone().invert().multiply(o.matrixWorld), from = toPile.clone().invert()
        const p = o.geometry.attributes.position
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(toPile)
          v.y += over(v.x, v.z)
          v.applyMatrix4(from)
          p.setXYZ(i, v.x, v.y, v.z)
        }
        if (o.userData.crease) toCreasedNormals(o.geometry, o.userData.crease)
        else o.geometry.computeVertexNormals()
      })
      found = points()
    } else {
      // A tin or a lump rests on the highest thing under its middle; a bit of grit drops where it is.
      let lift = 0, foot = Infinity
      for (const q of found) { lift = Math.max(lift, over(q.x, q.z)); foot = Math.min(foot, q.y) }
      // Nothing is left sunk in the floor.
      lift = Math.max(lift, .0008 - foot)
      piece.position.y += lift
      for (const q of found) q.y += lift
    }
    for (const q of found) {
      const i = Math.floor(q.x / cell), k = Math.floor(q.z / cell), top = Math.min(high, q.y + .0008)
      for (const [a, b] of [[i, k], [i + 1, k], [i, k + 1], [i + 1, k + 1]]) heights.set(a + ',' + b, Math.max(at(a, b), top))
      if (lie === 'hard') hard.add(Math.round(q.x / cell) + ',' + Math.round(q.z / cell))
    }
  }
  return pile
}

// A drift of litter over wide x long metres, thickest toward -X (put that side against a wall). `size` scales
// every piece; `wads` adds that many balls of paper and carrier bags, the bags in these tints.
export function litterDrift(wide: number, long: number, count: number, seed: number, { size = 1, wads = 0, sodden = false, tints = ['#837f72', '#5f5a4c', '#76684c', '#424750'] } = {}) {
  const g = new T.Group(), r = random(seed)
  const kinds: Scrap[] = ['paper', 'paper', 'paper', 'paper', 'paper', 'wrapper', 'wrapper', 'wrapper', 'film', 'film', 'card', 'stick', 'stick', 'crumbs', 'crumbs', 'crumbs', 'crumbs', 'crumbs']
  const rare: Scrap[] = ['can', 'bottle']
  const place = (thing: T.Object3D, x: number, z: number, y: number) => {
    thing.position.set(x, y, z)
    thing.rotation.y = r() * 6.3
    thing.scale.setScalar(size)
    // Nothing reaches past the wall it has drifted against.
    const reach = new T.Box3().setFromObject(thing).min.x
    thing.position.x += Math.max(0, -wide / 2 - reach)
    g.add(thing)
  }
  const pieces = Array.from({ length: count }, (_, i) => {
    const kind = r() < .04 ? rare[i % 2] : kinds[Math.floor(r() * kinds.length)]
    // `sodden` makes the paper and card soaked, creased and rolled sheets.
    if (!sodden || (kind !== 'paper' && kind !== 'card')) return scrap(kind, seed * 100 + i)
    return soddenSheet(.09 + noise(i, seed) * .12, .07 + noise(seed, i * 3) * .09, seed * 100 + i, i, { rolls: 1 + i % 2 })
  })
  // Tins and bottles go down first, then the paper lies round them.
  pieces.sort((a, b) => Number(b.userData.lie === 'hard') - Number(a.userData.lie === 'hard'))
  for (const thing of pieces) place(thing, -wide / 2 + r() ** 1.7 * wide, (r() - .5) * long * (.8 + r() * .2), .001)
  for (let k = 0; k < wads; k++) {
    const size = .024 + r() * .026
    const ball = k % 3 ? paperBall(size, seed * 10 + k) : carrierBag(size * 1.25, seed * 10 + k, tints[k % tints.length])
    place(ball, -wide / 2 + .05 + r() * r() * wide * .7, (r() - .5) * long * .9, .001)
  }
  return settle(g)
}
