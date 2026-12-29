import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { tier } from '../../../../../engine/quality'

// Inferred spill in cabinet metres. The shelf faces -X and the floor is at Y = 0.
type Spot = { x: number, z: number, radius: number }
const shell = new T.MeshStandardMaterial({ vertexColors: true, roughness: .69 })
const backs = ['#ae4823', '#cf7625', '#88351f']
const flesh = ['#efad80', '#f6ce80', '#da8861']

export function shrimpSpill(into: T.Object3D, seed: number, clear: (x: number, z: number) => boolean) {
  const r = random(seed * 911), phone = tier === 'low'
  const fleck = random(seed * 137)
  const occupied: Spot[] = []
  const position: number[] = [], color: number[] = [], index: number[] = []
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
    const radius = Math.sqrt(bend ** 2 - offset ** 2) + width
    const spot = place(radius, near)
    if (!spot) return

    const yaw = r() * Math.PI * 2, c = Math.cos(yaw), s = Math.sin(yaw)
    const shade = .56 + r() * .58
    back.set(backs[grade])
    belly.set(flesh[grade])
    if (!whole) back.lerp(belly, r() * .8)
    const rows = whole ? (phone ? 10 : 16) : sliver ? 5 : 3
    const sides = whole ? 8 : 4
    const start = position.length / 3
    for (let j = 0; j <= rows; j++) {
      const seam = whole && j > 1 && j < rows - 1 && j % 2 === 0
      const t = (j + (seam ? .48 : 0)) / rows, a = (t - .5) * curl
      const ridge = whole && j % 2 === 1
      const fan = whole && j >= rows - 1
      const taper = whole ? (j === 0 ? .46 : (1 - .74 * t) * (seam ? .78 : 1))
        : (j === rows ? .14 : j === 0 ? .51 : .78 + r() * .22)
      for (let i = 0; i < sides; i++) {
        const theta = 2 * Math.PI * i / sides
        const out = Math.cos(theta), up = (1 + Math.sin(theta)) / 2
        const span = fan ? (j === rows ? .69 : .23) : taper
        const reach = bend + out * width * span * (.78 + r() * .22)
        const x = reach * Math.sin(a), z = reach * Math.cos(a) - offset
        const y = .00016 + height * (fan ? .12 : taper) * up * (.78 + fleck() * .22)
        position.push(spot.x + c * x + s * z, y, spot.z - s * x + c * z)
        tint.copy(belly).lerp(back, .5 + .5 * out)
        // Pale torn fibres at the thick end, dark joints and occasional salt flecks.
        if (whole && (j === 0 || fleck() < .065)) tint.lerp(belly, .76).multiplyScalar(1.48)
        tint.multiplyScalar(shade * (.46 + .54 * up) * (ridge ? 1.18 : seam ? .51 : .83) * (.74 + fleck() * .52))
        color.push(tint.r, tint.g, tint.b)
        if (j === rows) continue
        const u = start + j * sides + i, v = start + j * sides + (i + 1) % sides
        index.push(u, u + sides, v, v, u + sides, v + sides)
      }
    }
    const end = start + rows * sides
    for (let i = 1; i < sides - 1; i++) {
      index.push(start, start + i, start + i + 1, end, end + i + 1, end + i)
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
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const spill = new T.Mesh(geometry, shell)
  spill.userData.excludeFromBake = true
  into.add(spill)
}
