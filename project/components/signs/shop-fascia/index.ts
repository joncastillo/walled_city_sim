import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A wide painted shop board over a door: the name in red on cream, a blue side panel read downwards,
// a Latin line below, in a moulded frame with bolt heads. Origin at the middle, facing +Z, about 6 cm deep.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'
export type ShopFascia = { name: string, side: string, latin: string, width: number, height: number, seed?: number }

function face({ name, side, latin, width, height, seed = 1 }: ShopFascia) {
  return canvasMap(1024, Math.round(1024 * height / width), c => {
    const w = 1024, h = c.canvas.height, r = random(seed)
    c.fillStyle = '#cfc4a2'; c.fillRect(0, 0, w, h)
    c.textAlign = 'center'; c.textBaseline = 'middle'
    const panel = w * .15
    c.fillStyle = '#1d4257'; c.fillRect(34, 34, panel, h - 68)
    c.fillStyle = '#e7dfc4'; c.font = 'bold ' + Math.min(78, (h - 100) / side.length) + 'px ' + han
    ;[...side].forEach((t, i) => c.fillText(t, 34 + panel / 2, 50 + (h - 100) * (i + .5) / side.length))
    const from = panel + 60, step = (w - from - 46) / name.length, size = Math.min(step * .94, h * .52)
    c.font = 'bold ' + size + 'px ' + han
    ;[...name].forEach((t, i) => {
      const x = from + step * (i + .5), y = h * .42
      c.fillStyle = '#3a0d08'; c.fillText(t, x + 4, y + 5)
      c.fillStyle = '#a81f14'; c.fillText(t, x, y)
    })
    c.fillStyle = '#1d4257'; c.fillRect(from, h * .73, w - from - 46, 5)
    c.font = 'bold 52px Arial, sans-serif'; c.fillText(latin, (from + w - 46) / 2, h * .85, w - from - 80)
    // Grime, peeled paint and rust running down from the bolts.
    for (let i = 0; i < 130; i++) {
      const x = r() * w, y = r() * h, R = 10 + r() * r() * 130, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 4 ? 'rgba(70,52,30,.17)' : 'rgba(236,230,208,.2)'); g.addColorStop(1, 'rgba(80,60,40,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(96,52,24,' + r() * .3 + ')'; c.fillRect(r() * w, r() < .6 ? 0 : r() * h * .5, 1 + r() * 4, 20 + r() * h * .4) }
    for (let i = 0; i < 240; i++) {
      const x = r() * w, y = r() < .5 ? h - r() * r() * h * .25 : r() * h, s = 1 + r() * r() * 9
      c.fillStyle = i % 3 ? '#7d6a4c' : '#4c2e1a'; c.fillRect(x, y, s, s * (.4 + r()))
    }
  })
}

export function shopFascia(spec: ShopFascia) {
  const g = new T.Group(), { width, height } = spec, map = face(spec)
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(x, y, z); g.add(m)
    return m
  }
  const wood = new T.MeshStandardMaterial({ color: '#4a1a12', roughness: .5 })
  const iron = new T.MeshStandardMaterial({ color: '#6a4a32', roughness: .55, metalness: .5 })
  const bar = (w: number, h: number, d: number, x: number, y: number, z: number) =>
    add(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .35), wood, x, y, z)
  bar(width, height, .044, 0, 0, 0)
  add(new T.PlaneGeometry(width - .04, height - .04),
    new T.MeshStandardMaterial({ map, roughness: .65, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .03 }), 0, 0, .0235)
  const rim = .03
  for (const s of [-1, 1]) {
    bar(rim, height, .03, s * (width - rim) / 2, 0, .03)
    bar(width, rim, .03, 0, s * (height - rim) / 2, .03)
    for (const x of [-.46, 0, .46]) add(new T.SphereGeometry(.008, 10, 8), iron, x * width, s * (height - rim) / 2, .046).scale.z = .6
  }
  return g
}
