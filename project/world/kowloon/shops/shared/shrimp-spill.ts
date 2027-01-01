import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { tier } from '../../../../../engine/quality'
import { canvasMap } from '../../../../materials/canvas-map'

// Inferred spill in cabinet metres. The shelf faces -X and the floor is at Y = 0.
type Spot = { x: number, z: number, radius: number }
let shell: T.MeshStandardMaterial | undefined
function driedShell() {
  // Short fibres follow the curl. The same broken grain dulls the highlights.
  const map = canvasMap(256, 128, ctx => {
    const r = random(721)
    ctx.fillStyle = '#f5eede'
    ctx.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 3600; i++) {
      const x = r() * 256, y = r() * 128
      ctx.strokeStyle = r() < .45 ? '#87371755' : '#ffffffbb'
      ctx.lineWidth = .5 + r() * 1.6
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + 1 + r() ** 3 * 11, y + r() * 3 - 1.5)
      ctx.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, roughnessMap: map, vertexColors: true, roughness: .87 })
}

const contact = new T.MeshBasicMaterial({
  color: 0x1e0e06, transparent: true, depthWrite: false, vertexColors: true,
})
const backs = ['#ae4823', '#cf7625', '#88351f']
const flesh = ['#efad80', '#f6ce80', '#da8861']

export function shrimpSpill(into: T.Object3D, seed: number, clear: (x: number, z: number) => boolean) {
  const r = random(seed * 911), phone = tier === 'low'
  const fleck = random(seed * 137)
  const occupied: Spot[] = []
  const position: number[] = [], color: number[] = [], index: number[] = []
  const uv: number[] = []
  const footprint: number[] = [], opacity: number[] = [], triangles: number[] = []
  const back = new T.Color(), belly = new T.Color(), tint = new T.Color()

  // The broom misses the foot. Crushed shell tends to stay near the larger pieces.
  function place(radius: number, near?: Spot) {
    const angle = r() * Math.PI * 2
    const distance = near ? near.radius + radius + .001 + r() ** 2 * .025 : 0
    const x = near ? near.x + distance * Math.cos(angle) : -.222 - r() ** 2 * .15
    const z = near ? near.z + distance * Math.sin(angle) : r() < .65 ? .06 + (r() + r() - 1) * .2 : (r() - .5) * .76
    if (x + radius > -.212 || Math.abs(z) + radius > .398 || !clear(x, z)) return
    for (const dx of [-radius, radius]) for (const dz of [-radius, radius]) {
      if (!clear(x + dx, z + dz)) return
    }
    if (occupied.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.radius + radius + .0003) ** 2)) return
    const spot = { x, z, radius }
    occupied.push(spot)
    return spot
  }

  // Sweep a closed section around a bend. Short broken shells have a torn edge
  // and a low arch. Longer hooks pinch between the plates of the abdomen.
  function piece(whole: boolean, near?: Spot) {
    const sliver = !whole && r() < .16
    const grade = Math.floor(r() * 3)
    const length = whole ? [.021, .025, .033][grade] * (.72 + .31 * r())
      : sliver ? .005 + r() * .008 : .0014 + r() ** 2 * .005
    const curl = whole ? [3.1, 4, 2.2][grade] + r() * .65 : .25 + r() * 1.3
    const bend = length / curl
    const width = whole ? .003 + r() * .0008 : sliver ? .00026 : length * (.18 + r() * .2)
    const height = width * (whole ? 1.36 : .45 + r() * .56)
    // Centre the enclosing circle on the chord midpoint for arcs shorter than a semicircle.
    const offset = bend * Math.max(0, Math.cos(curl / 2))
    const radius = Math.sqrt(bend ** 2 - offset ** 2) + width * 1.32
    const spot = place(radius, near)
    if (!spot) return

    const yaw = r() * Math.PI * 2, c = Math.cos(yaw), s = Math.sin(yaw)
    const shade = .56 + r() * .58
    back.set(backs[grade])
    belly.set(flesh[grade])
    if (!whole) back.lerp(belly, r() * .8)
    // Keep the inner edge clear of the curl axis even on the tightest hooks.
    const girth = Math.min(width, bend * .83)
    const rows = whole ? (phone ? 14 : 26) : sliver ? 5 : 3
    const sides = whole ? (phone ? 8 : 12) : 4
    const start = position.length / 3
    const grain = fleck()
    // The cabinet shade extends to X = -.283 at 0.6 mm above the floor.
    const floor = spot.x + radius >= -.283 ? .0006 : 0
    for (let j = 0; j <= rows; j++) {
      const t = j / rows, a = (t - .5) * curl
      const sin = Math.sin(a), cos = Math.cos(a)
      const fan = whole && j > rows - 2
      const joint = whole && !fan && j > 0 && j % (phone ? 2 : 4) === 0
      const taper = whole ? (j === 0 ? .68 : (1 - .71 * t) * (joint ? .84 : 1))
        : (j === rows ? .14 : j === 0 ? .51 : .78 + fleck() * .22)
      const span = fan ? (j === rows ? .75 : .43) : taper

      // Fade from the spine to both edges within this piece's reserved circle.
      const spread = Math.min(bend * .97, width * (joint ? taper / .84 : span) * 1.32)
      for (let k = -1; k <= 1; k++) {
        const reach = bend + spread * k
        const x = reach * sin, z = reach * cos - offset
        footprint.push(spot.x + c * x + s * z, floor + .00008, spot.z - s * x + c * z)
        opacity.push(1, 1, 1, k ? 0 : (j === 0 || j === rows ? 0 : .86))
        const u = footprint.length / 3 - 1
        if (j < rows && k < 1) triangles.push(u, u + 1, u + 3, u + 1, u + 4, u + 3)
      }

      for (let i = 0; i < sides; i++) {
        const theta = 2 * Math.PI * i / sides
        const out = Math.cos(theta), up = (1 + Math.sin(theta)) / 2
        // Scallop the fan within its final section. Keep both lips of the cut aligned.
        const tip = fan && j === rows
        const notch = tip ? (.12 + .66 * Math.sin(out * Math.PI) ** 2) * curl / rows : 0
        const scale = .87 + fleck() * .13
        const reach = bend + out * girth * span * (tip ? .96 : scale)
        const x = reach * Math.sin(a - notch), z = reach * Math.cos(a - notch) - offset
        const relief = fan ? .09 + .075 * out ** 2 : taper
        const y = floor + .00016 + height * relief * up * (.85 + fleck() * .15)
        position.push(spot.x + c * x + s * z, y, spot.z - s * x + c * z)
        uv.push(grain + t * length / .016, grain + out * girth * span / .008)
        tint.copy(belly).lerp(back, Math.max(0, .38 + .61 * out))
        if (whole && (j === 0 || fleck() < .08)) tint.lerp(belly, .76).multiplyScalar(1.48)
        tint.multiplyScalar(shade * (.41 + .76 * up) * (joint ? .62 : 1) * (.73 + fleck() * .54))
        color.push(tint.r, tint.g, tint.b)
        if (j === rows) continue
        const u = start + j * sides + i, v = start + j * sides + (i + 1) % sides
        index.push(u, u + sides, v, v, u + sides, v + sides)
      }
    }
    const end = start + rows * sides
    for (let i = 1; i < sides - 1; i++) {
      index.push(start, start + i, start + i + 1)
    }
    // Close the fan across its thickness so no triangle bridges a notch.
    for (let i = 0; i < sides / 2; i++) {
      const top = end + i, bottom = end + sides - i
      if (i > 0) index.push(top, bottom, bottom - 1)
      if (i + 1 < sides / 2) index.push(top, bottom - 1, top + 1)
    }
  }

  for (let i = 0; i < 40; i++) piece(true)
  const hooks = occupied.length
  for (let i = 0; i < (phone ? 120 : 300); i++) {
    piece(false, hooks && r() < .62 ? occupied[Math.floor(r() * hooks)] : undefined)
  }
  if (!position.length) return
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const spill = new T.Mesh(geometry, shell ??= driedShell())
  spill.userData.excludeFromBake = true
  const shade = new T.BufferGeometry()
  shade.setAttribute('position', new T.Float32BufferAttribute(footprint, 3))
  shade.setAttribute('color', new T.Float32BufferAttribute(opacity, 4))
  shade.setIndex(triangles)
  const shadow = new T.Mesh(shade, contact)
  shadow.userData.contact = true
  shadow.userData.excludeFromBake = true
  into.add(spill, shadow)
}
