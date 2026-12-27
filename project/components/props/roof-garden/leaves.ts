import * as T from 'three'
import { random, rod, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Strap, broad and flower foliage for a roof garden: dracaenas with ringed canes, cordylines, broad-leaved
// clumps, small flowers and fruit. Metres. Every leaf is cupped on a midrib and has its own painted skin.

type Rand = () => number
const skins = new Map<string, T.MeshStandardMaterial>()

// A leaf skin: parallel veins along V, a paler midrib, dust, and a browned or yellowed tip on a few.
export function skin(tone: string, rib: string, seed: number, scorch = .15) {
  const key = tone + rib + scorch
  let material = skins.get(key)
  if (!material) {
    const r = random(seed)
    material = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .6, map: canvasMap(64, 256, c => {
      c.fillStyle = tone
      c.fillRect(0, 0, 64, 256)
      for (let i = 0; i < 46; i++) {
        c.strokeStyle = r() < .5 ? 'rgba(12,30,6,.22)' : 'rgba(214,224,150,.16)'
        c.lineWidth = .6 + r() * 1.4
        const x = r() * 64
        c.beginPath(); c.moveTo(x, 256); c.quadraticCurveTo(x + (r() - .5) * 6, 128, 32 + (x - 32) * .25, 0); c.stroke()
      }
      c.strokeStyle = rib
      c.lineWidth = 3
      c.beginPath(); c.moveTo(32, 256); c.lineTo(32, 20); c.stroke()
      // The tip is at the top of the canvas: brown, with a yellow band under it.
      const tip = c.createLinearGradient(0, 0, 0, 90)
      tip.addColorStop(0, `rgba(122,84,36,${scorch * 4})`)
      tip.addColorStop(.45, `rgba(176,150,60,${scorch * 2})`)
      tip.addColorStop(1, 'rgba(176,150,60,0)')
      c.fillStyle = tip
      c.fillRect(0, 0, 64, 90)
      for (let i = 0; i < 260; i++) {
        c.fillStyle = r() < .7 ? 'rgba(160,145,112,.16)' : 'rgba(70,45,18,.35)'
        c.fillRect(r() * 64, r() * 256, 1 + r() * 2.5, 1 + r() * 2.5)
      }
    }) })
    skins.set(key, material)
  }
  return material
}

const flats = new Map<string, T.MeshStandardMaterial>()
export function flat(color: string, roughness = .7) {
  const key = color + roughness
  if (!flats.has(key)) flats.set(key, new T.MeshStandardMaterial({ color, roughness, side: T.DoubleSide }))
  return flats.get(key)!
}

// A strap leaf from its base at the origin: it leaves at 'rise' above level toward +Z and arches over by 'droop'.
function strap(long: number, wide: number, rise: number, droop: number, fold: number, twist: number) {
  const rows = 9, position: number[] = [], uv: number[] = [], index: number[] = []
  let y = 0, z = 0
  for (let i = 0; i <= rows; i++) {
    const t = i / rows, angle = rise - droop * t * t
    if (i) { y += Math.sin(angle) * long / rows; z += Math.cos(angle) * long / rows }
    const half = wide / 2 * Math.min(1, .35 + t * 2.6) * (1 - t ** 2.4) + .0006
    const roll = twist * t
    for (const s of [-1, 0, 1]) {
      const lift = s ? fold * half : 0
      position.push(s * half * Math.cos(roll), y + lift * Math.cos(angle) + s * half * Math.sin(roll), z - lift * Math.sin(angle))
      uv.push(.5 + s * .48, t)
    }
  }
  for (let i = 0; i < rows; i++) for (const k of [0, 1]) {
    const a = i * 3 + k
    index.push(a, a + 1, a + 4, a, a + 4, a + 3)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function blade(p: T.Object3D, at: XYZ, yaw: number, long: number, wide: number, rise: number, droop: number,
  material: T.Material, fold = .45, twist = 0) {
  const mesh = new T.Mesh(strap(long, wide, rise, droop, fold, twist), material)
  mesh.position.set(...at)
  mesh.rotation.y = yaw
  p.add(mesh)
}

export const greens: [string, string][] = [['#3f6a2c', '#a9bd68'], ['#56792f', '#c3cc7a'], ['#2f5426', '#86a45a'], ['#7c8a34', '#d8d488']]

// A head of strap leaves: the young ones stand, the old ones arch and hang.
export function rosette(p: T.Object3D, at: XYZ, size: number, count: number, seed: number, tones = greens) {
  const r = random(seed)
  for (let i = 0; i < count; i++) {
    const age = (i + .5) / count, [tone, rib] = tones[(i * 7 + seed) % tones.length]
    const rise = 1.42 - age * 1.5 + (r() - .5) * .3
    blade(p, [at[0], at[1] - age * size * .28, at[2]], i * 2.39996 + r() * .4, size * (.55 + .45 * Math.sin(age * 2.6 + .3)) * (.85 + r() * .3),
      size * (.1 + r() * .04), rise, .5 + age * 1.2 + r() * .4, skin(tone, rib, 21 + seed % 5, i % 5 ? .1 : .25), .42, (r() - .5) * .9)
  }
}

// Spent leaves hanging brown against the cane under a head.
export function deadSkirt(p: T.Object3D, at: XYZ, size: number, count: number, seed: number) {
  const r = random(seed)
  const tones: [string, string][] = [['#96773f', '#c8ae72'], ['#6f5230', '#a58a5a'], ['#b09a5c', '#d8c890']]
  for (let i = 0; i < count; i++) {
    const [tone, rib] = tones[i % 3]
    blade(p, [at[0], at[1] - r() * size * .45, at[2]], i * 2.39996 + r(), size * (.5 + r() * .45), size * (.05 + r() * .03),
      -.75 - r() * .5, .55 + r() * .3, skin(tone, rib, 61 + i % 3, .3), .7, (r() - .5) * 2.5)
  }
}

// A thin bare cane ringed with old leaf scars.
export function cane(p: T.Object3D, points: XYZ[], radius: number, seed: number) {
  const curve = new T.CatmullRomCurve3(points.map(v => new T.Vector3(...v))), length = curve.getLength()
  const steps = Math.ceil(length / .011), sides = 9
  const g = new T.TubeGeometry(curve, steps, radius, sides, false), at = g.attributes.position, centre = new T.Vector3(), v = new T.Vector3()
  const r = random(seed)
  for (let i = 0; i <= steps; i++) {
    curve.getPointAt(i / steps, centre)
    const swell = (i % 4 ? 1 : 1.17) * (1.12 - .3 * i / steps) * (1 + (r() - .5) * .06)
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j
      v.fromBufferAttribute(at, k).sub(centre).multiplyScalar(swell).add(centre)
      at.setXYZ(k, v.x, v.y, v.z)
    }
  }
  g.computeVertexNormals()
  p.add(new T.Mesh(g, caneSkin()))
}

let bark: T.MeshStandardMaterial | undefined
function caneSkin() {
  if (!bark) {
    const r = random(77)
    const map = canvasMap(64, 256, c => {
      c.fillStyle = '#7d6748'
      c.fillRect(0, 0, 64, 256)
      for (let y = 0; y < 256; y += 6 + r() * 8) { c.fillStyle = 'rgba(38,24,10,.8)'; c.fillRect(0, y, 64, 2 + r() * 2.5); c.fillStyle = 'rgba(206,186,140,.45)'; c.fillRect(0, y + 4, 64, 1.5) }
      for (let i = 0; i < 500; i++) { c.fillStyle = r() < .5 ? 'rgba(30,22,12,.3)' : 'rgba(206,194,160,.25)'; c.fillRect(r() * 64, r() * 256, 1 + r() * 3, 1 + r() * 4) }
    })
    map.repeat.set(1, 6)
    bark = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .9 })
  }
  return bark
}

// Broad leaves on short stalks out of one crown: the big ones at the outside, lying lower.
export function broadClump(p: T.Object3D, at: XYZ, size: number, count: number, seed: number, tones = greens) {
  const r = random(seed), stalk = flat('#58702f')
  for (let i = 0; i < count; i++) {
    const age = (i + .5) / count, yaw = i * 2.39996 + r() * .5, reach = size * (.12 + age * .5), high = size * (.95 - age * .6) * (.8 + r() * .35)
    const end: XYZ = [at[0] + Math.sin(yaw) * reach, at[1] + high, at[2] + Math.cos(yaw) * reach]
    rod(p, at, end, .004 + size * .004, stalk, 5)
    const [tone, rib] = tones[(i + seed) % tones.length]
    blade(p, end, yaw, size * (.42 + r() * .2), size * (.17 + r() * .07), .65 - age * .6, .9 + r() * .7, skin(tone, rib, 31 + seed % 4, i % 4 ? .08 : .22), .22, (r() - .5) * .7)
  }
}

// Little five-petalled heads scattered through an ellipsoid, on the skin of a shrub.
export function blooms(p: T.Object3D, at: XYZ, wide: number, high: number, count: number, tone: string, seed: number, size = .022) {
  const r = random(seed), petal = new T.CircleGeometry(size * .55, 7).scale(1, 1.25, 1).translate(0, size * .6, 0)
  const colour = flat(tone, .6), eye = flat('#e3b52a', .6), up = new T.Vector3(0, 0, 1)
  for (let i = 0; i < count; i++) {
    const a = r() * 6.3, y = r() * 1.7 - .7, ring = Math.sqrt(Math.max(0, 1 - y * y))
    const out = new T.Vector3(Math.cos(a) * ring, y, Math.sin(a) * ring)
    const head = new T.Group()
    head.position.set(at[0] + out.x * wide, at[1] + out.y * high, at[2] + out.z * wide)
    head.quaternion.setFromUnitVectors(up, out.add(new T.Vector3(r() - .5, .6, r() - .5)).normalize())
    for (let k = 0; k < 5; k++) {
      const hinge = new T.Group()
      hinge.rotation.z = k * Math.PI * .4
      const one = new T.Mesh(petal, colour)
      one.rotation.x = .28
      hinge.add(one)
      head.add(hinge)
    }
    const centre = new T.Mesh(new T.SphereGeometry(size * .25, 6, 4), eye)
    centre.position.z = size * .14
    head.add(centre)
    p.add(head)
  }
}

let rind: T.MeshStandardMaterial | undefined
// Small ripe citrus: dimpled skin and a green calyx, each hung at a given point.
export function citrus(p: T.Object3D, points: XYZ[], size: number) {
  rind ??= (() => {
    const r = random(88)
    const map = canvasMap(128, 64, c => {
      c.fillStyle = '#e2821c'
      c.fillRect(0, 0, 128, 64)
      for (let i = 0; i < 700; i++) { c.fillStyle = r() < .5 ? 'rgba(160,70,8,.45)' : 'rgba(255,196,90,.5)'; c.fillRect(r() * 128, r() * 64, 1.5, 1.5) }
      for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(120,130,30,.3)'; c.beginPath(); c.arc(r() * 128, r() * 64, 4 + r() * 8, 0, 7); c.fill() }
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .4, roughness: .45 })
  })()
  const ball = new T.SphereGeometry(size, 14, 10).scale(1, .92, 1), cap = new T.CylinderGeometry(size * .22, size * .3, size * .2, 6)
  for (const [x, y, z] of points) {
    const fruit = new T.Mesh(ball, rind)
    fruit.position.set(x, y, z)
    fruit.rotation.set(x * 31, z * 17, 0)
    const stem = new T.Mesh(cap, flat('#47602a'))
    stem.position.set(x, y + size * .95, z)
    p.add(fruit, stem)
  }
}
