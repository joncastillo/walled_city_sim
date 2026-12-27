import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The bench boards: eased arrises, a front edge rubbed round where the repairer sits and chipped here and there,
// sawn end grain, and the grey-black hand grime down the front. Stall frame, metres.

type Point = [number, number] // z, y
type Profile = (x: number) => Point[]

// Back top, front top, round the front arris, down the face and under it. 'soft' is the radius of the top arris.
function outline(back: number, front: number, under: number, top: number, soft: number): Point[] {
  const points: Point[] = [[back, top]], low = .004
  for (let i = 0; i <= 5; i++) {
    const a = Math.PI / 2 * (1 - i / 5)
    points.push([front - soft + Math.cos(a) * soft, top - soft + Math.sin(a) * soft])
  }
  for (let i = 0; i <= 2; i++) {
    const a = -Math.PI / 4 * i
    points.push([front - low + Math.cos(a) * low, under + low + Math.sin(a) * low])
  }
  return points
}

// Join the profile's points from one end of the board to the other. uv gets x and the run round the profile.
function loft(profile: Profile, x0: number, x1: number, steps: number, uv: (x: number, run: number, whole: number) => [number, number]) {
  const position: number[] = [], uvs: number[] = [], index: number[] = []
  let across = 0
  for (let i = 0; i <= steps; i++) {
    const x = x0 + (x1 - x0) * i / steps, points = profile(x)
    const runs = [0]
    for (let j = 1; j < points.length; j++) runs.push(runs[j - 1] + Math.hypot(points[j][0] - points[j - 1][0], points[j][1] - points[j - 1][1]))
    across = points.length
    points.forEach(([z, y], j) => { position.push(x, y, z); uvs.push(...uv(x, runs[j], runs[across - 1])) })
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < across - 1; j++) {
    const a = i * across + j, b = a + 1, c = a + across, d = c + 1
    index.push(a, b, c, c, b, d)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

// One sawn end. side is -1 for the low x end and 1 for the high one.
function endCap(points: Point[], x: number, side: number) {
  const shape = new T.Shape(points.map(([z, y]) => new T.Vector2(-side * z, y)))
  const geometry = new T.ShapeGeometry(shape), at = geometry.attributes.position, uv = geometry.attributes.uv
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox!
  for (let i = 0; i < at.count; i++) uv.setXY(i, (at.getX(i) - min.x) / (max.x - min.x), (at.getY(i) - min.y) / (max.y - min.y))
  geometry.rotateY(side * Math.PI / 2).translate(x, 0, 0)
  return geometry
}

let sawn: T.Material | undefined
function endGrain() {
  return sawn ??= new T.MeshStandardMaterial({ roughness: .92, map: canvasMap(256, 64, c => {
    const r = random(2203)
    c.fillStyle = '#6e5238'
    c.fillRect(0, 0, 256, 64)
    // Growth rings of a flat sawn plank, the heart below it.
    for (let radius = 26; radius < 230; radius += 6 + r() * 7) {
      c.strokeStyle = `rgba(48,28,14,${.4 + r() * .4})`
      c.lineWidth = 1 + r() * 2.4
      c.beginPath(); c.arc(112, 92, radius, Math.PI, Math.PI * 2); c.stroke()
    }
    // Splits running out from the heart, and the dirt worked into the open pores.
    for (let i = 0; i < 4; i++) {
      const x = 24 + r() * 208
      c.strokeStyle = '#1c100899'
      c.lineWidth = 1.4
      c.beginPath(); c.moveTo(x, r() * 12); c.lineTo(x + (x - 112) * -.12, 18 + r() * 26); c.stroke()
    }
    for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(24,14,8,${r() * .45})`; c.fillRect(r() * 256, r() * 64, 1.5, 1.5) }
  }) })
}

let rubbed: T.Material | undefined
function edgeWear(seat: number) {
  return rubbed ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .42, map: canvasMap(1024, 64, c => {
    const r = random(6029)
    const blot = (x: number, y: number, wide: number, tall: number, rgb: string, a: number) => {
      c.save(); c.translate(x, y); c.scale(wide, tall)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, `rgba(${rgb},${a})`)
      g.addColorStop(1, `rgba(${rgb},0)`)
      c.fillStyle = g
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    // Pale polished wood along the arris, strongest where forearms rest.
    for (let i = 0; i < 260; i++) {
      const near = i % 2, x = near ? seat * 1024 + (r() - .5) * 360 : r() * 1024
      blot(x, 16 + r() * 13, 8 + r() * 34, 3 + r() * 6, '188,148,100', near ? .24 : .13)
    }
    // Black hand grime under it.
    for (let i = 0; i < 190; i++) blot(r() * 1024, 44 + r() * 20, 10 + r() * 40, 5 + r() * 14, '18,11,6', .34)
    // Knocks that have broken the dirty surface into fresher wood, each with a dark lower lip.
    for (let i = 0; i < 38; i++) {
      const x = r() * 1024, y = 18 + r() * 40, long = 2 + r() * r() * 16
      c.fillStyle = '#b8905ec0'; c.fillRect(x, y, long, 1 + r() * 2.5)
      c.fillStyle = '#160d07c0'; c.fillRect(x + 1, y + 3, long, 1.2)
    }
  }) })
}

// A board from x0 to x1 and z back to front, its top at 'top'. 'seat' marks the front board: the share of its
// length where the repairer leans.
export function benchBoard(g: T.Group, x0: number, x1: number, back: number, front: number, top: number, thick: number, wood: T.MeshStandardMaterial, seat?: number) {
  const under = top - thick, worn = seat !== undefined, tile = wood.userData.grain as number
  const soft = (x: number) => {
    if (!worn) return .0028
    const t = (x - x0) / (x1 - x0)
    const lean = Math.exp(-(((t - seat) / .2) ** 2))
    const chips = [.09, .27, .7, .93].reduce((sum, at) => sum + Math.exp(-(((t - at) / .007) ** 2)), 0)
    return .0065 + .0065 * lean + .006 * chips + .0009 * Math.sin(x * 23) * Math.sin(x * 61)
  }
  const profile: Profile = x => outline(back, front, under, top, soft(x))
  const shift = Math.abs(Math.sin(back * 29 + x0 * 7))
  const along = (x: number, run: number): [number, number] => [x / tile + shift, run / tile + shift * 3]
  const flat = (points: Point[]): Profile => () => points
  const steps = worn ? 120 : 1
  g.add(new T.Mesh(loft(profile, x0, x1, steps, along), wood))
  g.add(new T.Mesh(loft(flat([[back, under], [back, top]]), x0, x1, 1, along), wood))
  g.add(new T.Mesh(loft(flat([[front - .004, under], [back, under]]), x0, x1, 1, along), wood))
  for (const [x, side] of [[x0, -1], [x1, 1]]) g.add(new T.Mesh(endCap([[back, under], ...profile(x)], x, side), endGrain()))
  if (!worn) return
  // A skin just proud of the front carries the rubbing and grime round the arris.
  const skin = loft(x => [[front - soft(x) - .012, top], ...profile(x).slice(1)], x0, x1, steps,
    (x, run, whole) => [(x - x0) / (x1 - x0), 1 - run / whole])
  const at = skin.attributes.position, out = skin.attributes.normal
  for (let i = 0; i < at.count; i++) at.setXYZ(i, at.getX(i), at.getY(i) + out.getY(i) * .0004, at.getZ(i) + out.getZ(i) * .0004)
  const film = new T.Mesh(skin, edgeWear(seat))
  film.renderOrder = -1
  g.add(film)
}
