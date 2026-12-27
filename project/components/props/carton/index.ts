import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { handled } from './handling'

// A used corrugated carton: soft bellied sides, two top flaps with a real gap and lift, and parcel tape
// that turns down the ends. Metres; origin at the middle of the base, the flaps' seam along X.
// Print is painted in code; see components/props/carton/README.md.
const tones = ['#a5815a', '#8d6c49', '#b59870']
const marks = ['\u5148\u65bd', '\u6c38\u5b89', '\u7f8e\u548c', '']
const made = new Map<string, T.MeshStandardMaterial>()

function art(tone: number, mark: number, dirt: number) {
  const key = [tone, mark, dirt].join()
  let material = made.get(key)
  if (material) return material
  const r = random(tone * 31 + mark * 7 + dirt * 101 + 5)
  const paint = (c: CanvasRenderingContext2D, relief: boolean) => {
    c.fillStyle = relief ? '#808080' : tones[tone]
    c.fillRect(0, 0, 512, 256)
    // Flutes show through the liner as faint ribs; fibres speckle it.
    for (let x = 0; x < 512; x += 7) { c.fillStyle = relief ? '#9a9a9a' : '#3a22100d'; c.fillRect(x, 0, 3, 256) }
    for (let i = 0; i < 5000; i++) { c.fillStyle = r() < .5 ? '#2a180a22' : '#f4e2c020'; c.fillRect(r() * 512, r() * 256, 1 + r() * 2, 1) }
    // Dents and creases.
    for (let i = 0; i < 26; i++) {
      const x = r() * 512, y = r() * 256, a = r() * 3, n = 12 + r() * 50
      c.strokeStyle = relief ? '#404040' : i % 2 ? '#2c1a0a55' : '#ead2a655'
      c.lineWidth = relief ? 3 : 1.4
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * n, y + Math.sin(a) * n); c.stroke()
    }
    if (relief) return
    for (let i = 0; i < 70 * dirt; i++) {
      const x = r() * 512, y = i % 3 ? 256 - r() ** 2 * 90 : r() * 256, rad = 5 + r() * 28
      const stain = c.createRadialGradient(x, y, 1, x, y, rad)
      stain.addColorStop(0, '#24140648'); stain.addColorStop(1, '#24140600')
      c.fillStyle = stain
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2)
    }
    // Rubbed pale corners and edges, in each half.
    c.strokeStyle = '#e6cfa470'
    c.lineWidth = 7
    for (const x of [3, 259]) c.strokeRect(x, 3, 250, 250)
    // The printed face is the left half.
    const ink = mark % 2 ? '#7a2418' : '#22344a'
    c.globalAlpha = .78
    c.strokeStyle = c.fillStyle = ink
    c.lineWidth = 4
    c.strokeRect(30, 52, 196, 112)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 56px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText(marks[mark], 128, 92)
    c.font = 'bold 22px sans-serif'
    c.fillText(['24 x 1 LB', '48 TINS', '12 x 2 KG', 'HONG KONG'][mark], 128, 141)
    // This way up, and fragile.
    for (const x of [62, 100]) {
      c.fillRect(x, 188, 5, 38)
      c.beginPath(); c.moveTo(x - 10, 200); c.lineTo(x + 2.5, 180); c.lineTo(x + 15, 200); c.fill()
    }
    c.fillRect(48, 230, 76, 5)
    c.font = 'bold 20px sans-serif'
    c.fillText('FRAGILE', 176, 212)
    c.globalAlpha = 1
    handled(c, r)
  }
  const map = canvasMap(512, 256, c => paint(c, false))
  const bumpMap = canvasMap(512, 256, c => paint(c, true))
  bumpMap.colorSpace = T.NoColorSpace
  material = new T.MeshStandardMaterial({ map, bumpMap, bumpScale: 1.2, roughness: .88, envMapIntensity: .2 })
  made.set(key, material)
  return material
}
const tape = new T.MeshStandardMaterial({ color: '#8a6636', roughness: .32, metalness: .05 })
const strap = new T.MeshStandardMaterial({ color: '#a89c78', roughness: .4 })

// Map each face of a box-like shape to one half of the atlas: sides take print, top and bottom stay plain.
function wrap(geometry: T.BufferGeometry, w: number, h: number, d: number, plain: boolean) {
  const p = geometry.attributes.position, n = geometry.attributes.normal, uv = geometry.attributes.uv
  for (let i = 0; i < p.count; i += 3) {
    // Choose the face per triangle so no triangle straddles the two halves.
    const sum = [0, 1, 2].map(axis => Math.abs(n.getComponent(i, axis) + n.getComponent(i + 1, axis) + n.getComponent(i + 2, axis)))
    const face = sum.indexOf(Math.max(...sum))
    for (let k = i; k < i + 3; k++) {
      const x = p.getX(k) / w + .5, y = p.getY(k) / h + .5, z = p.getZ(k) / d + .5
      const [u, v] = face === 0 ? [n.getX(k) > 0 ? 1 - z : z, y] : face === 2 ? [n.getZ(k) > 0 ? x : 1 - x, y] : [x, z]
      uv.setXY(k, T.MathUtils.clamp(u, 0, 1) * .496 + (plain || face === 1 ? .502 : .002), T.MathUtils.clamp(v, 0, 1) * .99 + .005)
    }
  }
}

export function carton(w: number, h: number, d: number, seed = 1, { tone = seed % 3, mark = seed % 4, dirt = 1, open = 0 } = {}) {
  const g = new T.Group(), r = random(seed * 977 + 3), material = art(tone % 3, mark % 4, dirt)
  const add = (geometry: T.BufferGeometry, finish: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  const soft = Math.min(.012, Math.min(w, h, d) * .12), body = h - .008
  const shell = new RoundedBoxGeometry(w, body, d, 3, soft)
  const at = shell.attributes.position, lean = [r() - .5, r() - .5]
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), up = y / body + .5
    // Loaded sides belly out low down, and the whole box racks a little.
    const belly = 1 + .028 * Math.sin(Math.PI * Math.min(1, up * 1.25))
    at.setXYZ(i, x * (Math.abs(z) < d * .25 ? belly : 1) + lean[0] * .018 * up, y, z * (Math.abs(x) < w * .25 ? belly : 1) + lean[1] * .018 * up)
  }
  wrap(shell, w, body, d, false)
  add(shell, material, 0, body / 2, 0)
  for (const s of [-1, 1]) {
    const flap = new T.BoxGeometry(w - .006, .006, d / 2 - .004).toNonIndexed()
    wrap(flap, w, .006, d / 2, true)
    flap.translate(0, 0, -s * (d / 4 - .001))
    const lift = open ? open * (.6 + r() * .6) : .012 + r() * .045
    add(flap, material, lean[0] * .018, body + .003, s * (d / 2 - .003) + lean[1] * .018).rotation.x = s * lift
  }
  if (!open) {
    const top = body + .011, x = lean[0] * .018, z = lean[1] * .018 + (r() - .5) * .008
    add(new T.BoxGeometry(w + .004, .0015, .048), tape, x, top, z)
    for (const s of [-1, 1]) {
      const drop = .045 + r() * .05
      add(new T.BoxGeometry(.0015, drop, .048), tape, x + s * (w / 2 + .002), top - drop / 2, z)
    }
  }
  // Some have been strapped for carrying: a flat plastic band right round, with its crimped seal on top.
  if (!open && seed % 3 === 0) {
    const x = (r() < .5 ? -1 : 1) * w * .28, top = body + .013, wide = d * 1.028 + .004
    for (const z of [-1, 1]) add(new T.BoxGeometry(.014, top, .0015), strap, x, top / 2, z * wide / 2)
    for (const y of [.001, top]) add(new T.BoxGeometry(.014, .0015, wide), strap, x, y, 0)
    add(new T.BoxGeometry(.022, .004, .03), tape, x, top + .002, (r() - .5) * d * .4)
  }
  return g
}
