import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A thin plastic vest bag from the market, hung by its two flat handles from a nail. The nail is the origin, the
// bag hangs down -Y, is flattest front to back and stands clear of a wall at z = -depth / 2.

// Creased film: short bright ridges, each with a shaded side, running the way the bag hangs.
const films = new Map<string, T.MeshStandardMaterial>()
export function film(color: string, stripe?: string) {
  const key = stripe ? color + '/' + stripe : color
  let material = films.get(key)
  if (material) return material
  const map = canvasMap(256, 256, c => {
    const r = random(311)
    c.fillStyle = color
    c.fillRect(0, 0, 256, 256)
    // The print goes under the creases. Scuff the ink where the loaded bottom rubs.
    if (stripe) {
      const wear = random(127)
      c.fillStyle = stripe
      for (let x = 8; x < 256; x += 32) {
        c.fillRect(x, 0, 10, 256)
        c.fillRect(x + 13, 0, 2, 256)
      }
      c.globalAlpha = .38
      c.fillStyle = color
      for (let i = 0; i < 220; i++) c.fillRect(wear() * 256, 256 - wear() ** 2 * 68, 1 + wear() * 5, 1)
      c.globalAlpha = 1
    }
    // What is inside shows through the thin film as soft darker shapes low down.
    for (let i = 0; i < 14; i++) {
      const x = r() * 256, y = 150 + r() * 80, size = 14 + r() * 26, shadow = c.createRadialGradient(x, y, 0, x, y, size)
      shadow.addColorStop(0, 'rgba(48,40,20,.3)')
      shadow.addColorStop(1, 'rgba(48,40,20,0)')
      c.fillStyle = shadow
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 110; i++) {
      const x = r() * 256, y = r() * 256, dx = (r() - .5) * 20, dy = 8 + r() * 34
      for (const [shift, style, wide] of [[0, `rgba(255,250,235,${.04 + r() * .15})`, .6 + r() * 1.4], [2.5, 'rgba(36,10,6,.16)', 1.5 + r() * 2.5]] as const) {
        c.strokeStyle = style
        c.lineWidth = wide
        c.beginPath()
        c.moveTo(x + shift, y)
        c.lineTo(x + dx * .3 + shift, y + dy * .5)
        c.lineTo(x + dx + shift, y + dy)
        c.stroke()
      }
    }
  })
  map.wrapS = T.RepeatWrapping
  material = new T.MeshStandardMaterial({ map, roughness: .24, side: T.DoubleSide, emissive: color, emissiveIntensity: .06 })
  films.set(key, material)
  return material
}

function mesh(g: T.Object3D, points: number[], uvs: number[], columns: number, rows: number, material: T.Material) {
  const geometry = new T.BufferGeometry(), index: number[] = []
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    const a = j * (columns + 1) + i, b = a + columns + 1
    index.push(a, a + 1, b, b, a + 1, b + 1)
  }
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const made = new T.Mesh(geometry, material)
  g.add(made)
  return made
}

// The pouch: rounded and lumpy where the goods rest, drawn into deep pleats toward its mouth.
function pouch(g: T.Object3D, material: T.Material, top: number, tall: number, wide: number, depth: number, seed: number) {
  const columns = 72, rows = 34, points: number[] = [], uvs: number[] = [], r = random(seed)
  const phase = r() * 6, lumps = Array.from({ length: 6 }, () => ({ a: r() * 6.28, t: .08 + r() * .3, size: .08 + r() * .14 }))
  for (let j = 0; j <= rows; j++) {
    const t = j / rows
    // Girth up the bag: a sagging base, fullest a third of the way up, pinched in below the mouth.
    const girth = t < .3 ? Math.sin((.04 + t / .3 * .96) * Math.PI / 2) ** .6 : 1 - .56 * ((t - .3) / .7) ** 1.5
    for (let i = 0; i <= columns; i++) {
      const a = i / columns * Math.PI * 2
      const pleat = (Math.abs(Math.sin(a * 5 + phase + Math.sin(t * 4 + a) * .7)) - .62) * (.04 + .3 * t * t)
      const crinkle = .022 * Math.sin(a * 17 + t * 23 + phase) * Math.sin(a * 9 - t * 31)
      let bulge = 0
      for (const l of lumps) {
        const da = Math.atan2(Math.sin(a - l.a), Math.cos(a - l.a))
        bulge += l.size * Math.exp(-(da * da * 3 + ((t - l.t) / .1) ** 2))
      }
      const k = girth * (1 + pleat + crinkle + bulge * (1 - t))
      // A squarish plan, wider than it is deep; the mouth closes flat.
      const c = Math.cos(a), s = Math.sin(a), square = (Math.abs(c) ** 2.6 + Math.abs(s) ** 2.6) ** (-1 / 2.6)
      const flat = 1 - .45 * t ** 3
      points.push(c * square * k * wide / 2, top - tall * (1 - t) + .012 * pleat * (t > .9 ? 2.5 : 0) + bulge * .02, s * square * k * depth / 2 * flat)
      uvs.push(i / columns * 2, t)
    }
  }
  mesh(g, points, uvs, columns, rows, material)
  // The sagging bottom is closed with a fan.
  const base = [0, top - tall - .006, 0], baseUv = [.5, 0]
  const fan = new T.BufferGeometry(), all = [...base], allUv = [...baseUv], index: number[] = []
  for (let i = 0; i <= columns; i++) {
    all.push(...points.slice(i * 3, i * 3 + 3))
    allUv.push(.5 + Math.cos(i / columns * 6.28) * .3, .5 + Math.sin(i / columns * 6.28) * .3)
  }
  for (let i = 1; i <= columns; i++) index.push(0, i, i + 1)
  fan.setAttribute('position', new T.Float32BufferAttribute(all, 3))
  fan.setAttribute('uv', new T.Float32BufferAttribute(allUv, 2))
  fan.setIndex(index)
  fan.computeVertexNormals()
  g.add(new T.Mesh(fan, material))
  // Sample the finished lip so a handle can share its edge even at a deep pleat.
  return (side: number, offset: number) => {
    const i = side > 0 ? (columns + offset) % columns : columns / 2 - offset
    return new T.Vector3().fromArray(points, 3 * (rows * (columns + 1) + i))
  }
}

// A handle: the film drawn from one side of the mouth up over the nail, twisting as it narrows.
function handle(g: T.Object3D, material: T.Material, from: T.Vector3, side: number, seed: number) {
  const curve = new T.CatmullRomCurve3([from, new T.Vector3(from.x * .72, from.y * .55, from.z * .7 + .004 * side),
    new T.Vector3(side * .012, -.022, side * .004), new T.Vector3(0, .004, 0)])
  const rows = 18, columns = 4, points: number[] = [], uvs: number[] = []
  for (let j = 0; j <= rows; j++) {
    const t = j / rows, p = curve.getPoint(t)
    const wide = .03 * (1 - t) ** 2 + .008, turn = Math.sin(t * 4 + seed) * .8 * t
    for (let i = 0; i <= columns; i++) {
      const u = i / columns - .5, cup = (.25 - u * u) * .03 * (1 - t)
      points.push(p.x + u * wide * Math.cos(turn), p.y, p.z + u * wide * Math.sin(turn) + cup * side)
      uvs.push(.2 + u * .25, t * .6)
    }
  }
  mesh(g, points, uvs, columns, rows, material)
}

/** Stems and leaves of choy sum standing out of the mouth. */
function greens(g: T.Object3D, y: number, seed: number) {
  const r = random(seed)
  const leaf = new T.MeshStandardMaterial({ color: '#3f6a2a', roughness: .55, side: T.DoubleSide })
  const shape = new T.SphereGeometry(1, 10, 6)
  for (let i = 0; i < 9; i++) {
    const x = (r() - .5) * .09, z = (r() - .5) * .03, lean = x * 1.1 + (r() - .5) * .04, h = .06 + r() * .06
    wire(g, [[x * .5, y - .05, z], [x, y + h * .5, z], [x + lean, y + h, z + (r() - .5) * .02]], .0032, '#b9c48a')
    const blade = new T.Mesh(shape, leaf)
    blade.scale.set(.012 + r() * .007, .038 + r() * .014, .0025)
    blade.position.set(x + lean * 1.3, y + h + .022, z)
    blade.rotation.set((r() - .5) * .8, (r() - .5) * 1.4, -lean * 7)
    g.add(blade)
  }
}

export type CarrierBag = { color: string, size?: number, seed?: number, greens?: boolean, depth?: number, nail?: boolean }

/** `size` 1 is a bag about 0.2 m wide whose foot hangs 0.42 m under the nail. Without `nail` it hangs on the
 *  caller's hook. */
export function carrierBag({ color, size = 1, seed = 1, greens: leaves = false, depth = .13, nail = true }: CarrierBag) {
  const g = new T.Group(), material = film(color), top = -.17, tall = .25, wide = .2
  pouch(g, material, top, tall, wide, depth, seed)
  for (const side of [-1, 1]) handle(g, material, new T.Vector3(side * wide * .15, top - .028, side * .008), side, seed + side)
  // The turn of film round the nail, and the nail's head in front of it.
  const loop = new T.Mesh(new T.TorusGeometry(.0065, .0035, 6, 12), material)
  g.add(loop)
  if (nail) {
    rod(g, [0, 0, -depth / 2], [0, 0, .01], .0028, '#4c3c2e', 8)
    box(g, [0, 0, .011], [.008, .008, .003], '#5a4432')
  }
  if (leaves) greens(g, top + .02, seed + 40)
  g.scale.setScalar(size)
  return g
}


/** A loaded carrier hanging from closed fingers. Origin at the grip, drop 0.426 m at size 1. */
export function handCarrier(color: string, size: number, seed: number, stripe?: string) {
  const g = new T.Group(), material = film(color, stripe)
  const lip = pouch(g, material, -.17, .25, .2, .13, seed)
  // The handles bunch into one strip across the fingers. Follow the folds from one lip to the other.
  const points: number[] = [], uvs: number[] = [], rows = 40, columns = 8
  for (let j = 0; j <= rows; j++) {
    const t = j / rows, side = t < .5 ? 1 : -1
    const rise = Math.min(t, 1 - t) / .4
    const pull = Math.min(1, rise)
    const bend = Math.max(0, rise - 1) * Math.PI * 2
    for (let i = 0; i <= columns; i++) {
      const u = i / columns - .5, start = lip(side, i - columns / 2)
      const fold = Math.sin(i * 2.4 + seed + t * 5) * .0012 * pull
      const x = start.x * (1 - pull) + side * .024 * pull * Math.cos(bend)
      const y = start.y * (1 - pull) - .01 * pull * (1 - Math.sin(bend))
      const z = start.z * (1 - pull) + u * .009 * pull
      points.push(x + side * fold * Math.cos(bend), y + fold * Math.sin(bend), z)
      uvs.push(u * .22, .4 + t * 1.2)
    }
  }
  mesh(g, points, uvs, columns, rows, material)
  g.scale.setScalar(size)
  return g
}
