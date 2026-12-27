import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'

let glaze: T.CanvasTexture | undefined

// Lacquered roast skin: amber and mahogany mottling with blackened, blistered patches.
function glazeMap() {
  return glaze ??= canvasMap(512, 512, c => {
    let seed = 9137
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    c.fillStyle = '#93390f'; c.fillRect(0, 0, 512, 512)
    // Each blot is drawn again across the edges so the tile repeats without a seam.
    const blot = (size: number, ink: string, alpha: number) => {
      const x = r() * 512, y = r() * 512
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
        const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, size)
        g.addColorStop(0, `rgba(${ink},${alpha})`); g.addColorStop(1, `rgba(${ink},0)`)
        c.fillStyle = g; c.fillRect(x + dx - size, y + dy - size, size * 2, size * 2)
      }
    }
    for (let i = 0; i < 90; i++) blot(20 + r() * 70, '196,104,28', .55)
    for (let i = 0; i < 110; i++) blot(12 + r() * 50, '82,22,6', .65)
    for (let i = 0; i < 26; i++) blot(5 + r() * 30, '30,10,4', .55)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = r() < .6 ? 'rgba(40,12,4,.55)' : 'rgba(235,160,70,.5)'
      c.beginPath(); c.arc(r() * 512, r() * 512, .6 + r() * r() * 3, 0, 7); c.fill()
    }
  })
}

export const roastSkin = (normalMap: T.Texture | null = null) => new T.MeshPhysicalMaterial({
  map: glazeMap(), normalMap, roughness: .34, clearcoat: .7, clearcoatRoughness: .22,
})

const hookWire = () => new T.MeshStandardMaterial({ color: '#8f9290', roughness: .35, metalness: .8 })

let crackle: T.CanvasTexture | undefined
// Crisp crackling: golden rind raised in small blisters.
function crackleMap() {
  return crackle ??= canvasMap(256, 512, c => {
    let seed = 4211
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    c.fillStyle = '#a85a16'; c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 2600; i++) {
      const x = r() * 256, y = r() * 512, s = 1 + r() * r() * 6
      c.fillStyle = 'rgba(70,28,6,.6)'; c.beginPath(); c.arc(x, y + s * .35, s, 0, 7); c.fill()
      c.fillStyle = ['#d8922f', '#c4761f', '#e3a947', '#8e430f'][i % 4]; c.beginPath(); c.arc(x, y, s * .85, 0, 7); c.fill()
    }
  })
}

// A hung strip or slab: thickness along z, hook at the origin, meat below it.
function hung(w: number, length: number, t: number, turn: number, skin: T.Material, waist: number, strip = false) {
  const g = new T.Group()
  // A strip needs rings down its whole length to take an uneven outline; a slab keeps square corners.
  const rings = [[0, -.5], [.55, -.488], [.85, -.465], ...Array.from({ length: 27 }, (_, i) => [1, -.44 + i * .0338]), [.8, .47], [.5, .49], [0, .5]]
  const geometry = strip ? new T.LatheGeometry(rings.map(([r, y]) => new T.Vector2(r * w / 2, y * length)), 16).scale(1, 1, t / w)
    : new RoundedBoxGeometry(w, length, t, 5, t * .46)
  const at = geometry.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), v = y / length + .5
    const wide = 1 - waist * (v - .55) ** 2 * 3 + waist * .35 * Math.sin(y * 31 + turn)
    at.setXYZ(i, x * wide + Math.sin(y * 9 + turn) * w * waist * .3, y, z * (1 + waist * Math.sin(x * 70 + y * 23 + turn)) + Math.sin(y * 7 + turn) * t * waist)
  }
  geometry.computeVertexNormals()
  const meat = new T.Mesh(geometry, skin)
  meat.position.y = -.05 - length / 2
  meat.castShadow = true
  g.add(meat)
  const hook = new T.CatmullRomCurve3([[0, -.075, t * .7], [0, -.06, -t * .2], [0, -.025, 0], [0, 0, .012], [0, .018, 0], [0, .006, -.014]].map(p => new T.Vector3(...p)))
  g.add(new T.Mesh(new T.TubeGeometry(hook, 24, .0028, 6), hookWire()))
  return g
}

// Char siu: a long glazed strip of shoulder, about 0.4 m.
export const charSiu = (length: number, turn: number) => hung(.07, length, .036, turn, roastSkin(), .4, true)

// Siu yuk: a square-cut belly slab with blistered crackling.
export const siuYuk = (turn: number) => hung(.21, .4, .065, turn, new T.MeshPhysicalMaterial({ map: crackleMap(), roughness: .42, clearcoat: .35 }), .05)

// A Cantonese roast duck hung by the neck. Origin at the hook; about 0.55 m long, breast towards +z.
export function roastDuck() {
  const g = new T.Group(), skin = roastSkin()
  const add = (geometry: T.BufferGeometry) => {
    const m = new T.Mesh(geometry, skin)
    m.castShadow = true
    g.add(m)
    return m
  }
  // The plump body, fuller at the breast, turned about the hanging line.
  const profile = [[0, -.5], [.022, -.495], [.052, -.47], [.082, -.42], [.098, -.36], [.095, -.3], [.074, -.235], [.046, -.19], [.028, -.155], [.019, -.11], [.017, -.06], [.02, -.04], [0, -.03]]
  const body = add(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 28))
  body.scale.set(1, 1, .82)
  // Head and flat bill, bent over the hook.
  add(new T.SphereGeometry(.027, 16, 12).scale(.9, .85, 1.25).translate(0, -.03, .018))
  add(new T.SphereGeometry(.018, 12, 8).scale(.9, .42, 1.9).translate(0, -.042, .064))
  const limb = (points: number[][], radius: number) => {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    add(new T.TubeGeometry(path, 16, radius, 8))
    add(new T.SphereGeometry(radius, 8, 6).translate(...path.getPoint(1).toArray()))
  }
  for (const s of [-1, 1]) {
    // Folded wings along the flanks, and drumsticks tucked under the tail.
    limb([[s * .06, -.235, -.005], [s * .1, -.31, .01], [s * .098, -.39, -.01], [s * .085, -.43, -.03]], .017)
    limb([[s * .045, -.44, .025], [s * .06, -.49, .045], [s * .05, -.55, .04]], .016)
    limb([[s * .05, -.54, .04], [s * .048, -.585, .048]], .007)
  }
  const hook = new T.Mesh(new T.TorusGeometry(.016, .0022, 6, 16, Math.PI * 1.6), hookWire())
  hook.position.y = .012
  g.add(hook)
  return g
}
