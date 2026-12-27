// The red capping and its two posts where one rail has to run unbroken across a floor. The shared rail part
// (tools-project/blender/b1/rail.py) is one storey's run, so lifted copies leave a knob and a cut end 9 cm apart at
// each landing. This sweeps the same section along the same line, with a level return joining the two flights.
// The return and posts are inferred, after the first-floor turn of the same stair (P38).
import * as T from 'three'
import { tier } from '../../../../../engine/quality'
import { b1Part } from '../../../../components/architecture/b1-parts'
import { floorY, stair } from './plan'

const { tread, turn, mid } = stair
// Floors whose landing has the return. The flight arriving there and the one leaving it are both swept here.
const joinedFloors = [7]
export const sweptCapping = (n: number) => joinedFloors.includes(n) || joinedFloors.includes(n + 1)

// The numbers and section of rail.py: (across, up), anticlockwise from under the middle.
const up = .86, side = .045, lift = up + .03
const profile = [[0, -.022], [.022, -.022], [.025, -.012], [.036, -.008], [.043, .002], [.043, .012], [.038, .023], [.025, .028], [.009, .029],
  [-.009, .029], [-.025, .028], [-.038, .023], [-.043, .012], [-.043, .002], [-.036, -.008], [-.025, -.012], [-.022, -.022]]

/** The material of a loaded Blender part, so what is drawn here matches its neighbours. */
function partFinish(name: string) {
  const holder = new T.Group()
  b1Part(holder, name)
  let found: T.Material | undefined
  holder.traverse(o => { if (o instanceof T.Mesh) found ??= o.material as T.Material })
  return found
}

function line(n: number) {
  const low = floorY(n), h = floorY(n + 1) - low, rise = h / 16, half = low + h / 2
  const entry = stair.entry, end = turn + 8 * tread, za = mid - side, zb = mid + side, top = half + 8 * rise + lift
  const ha = (x: number) => Math.min(half + up, low + (entry - x) / tread * rise + lift)
  const hb = (x: number) => half + (x - turn) / tread * rise + lift
  const p: number[][] = []
  // The level return at this floor, from where the flight below leaves off.
  if (joinedFloors.includes(n)) {
    p.push([end + .03, low + lift, zb])
    for (let k = 1; k < 8; k++) p.push([end + .03 + .09 * Math.sin(Math.PI * k / 8), low + lift, mid + .072 * Math.cos(Math.PI * k / 8)])
    p.push([end + .03, low + lift, za])
  }
  p.push([entry - .02, low + lift, za], [entry - .2, ha(entry - .2), za], [turn + .2, ha(turn + .2), za], [turn + .04, ha(turn) + .004, za])
  for (let k = 1; k < 8; k++) p.push([turn - .02 - .11 * Math.sin(Math.PI * k / 8), half + up + .014, mid - .072 * Math.cos(Math.PI * k / 8)])
  p.push([turn + .04, hb(turn) - .004, zb], [turn + .2, hb(turn + .2), zb], [end - .2, hb(end - .2), zb], [end - .02, top, zb], [end + .03, top, zb])
  return p.map(q => new T.Vector3(...q as [number, number, number]))
}

// freeEnd closes and rounds off the top end. Otherwise the next flight's return starts exactly there.
function sweep(control: T.Vector3[], freeEnd: boolean) {
  const curve = new T.CatmullRomCurve3(control, false, 'centripetal')
  curve.arcLengthDivisions = 1000
  let fine = curve.getSpacedPoints(Math.ceil(curve.getLength() / .008))
  for (let round = 0; round < 26; round++) fine = fine.map((p, i) => i && i < fine.length - 1
    ? p.clone().multiplyScalar(2).add(fine[i - 1]).add(fine[i + 1]).multiplyScalar(.25) : p)
  const every = tier === 'low' ? 6 : 3
  const pts = fine.filter((_, i) => i % every === 0 || i === fine.length - 1)

  const around = [0]
  for (let k = 0; k < profile.length; k++) {
    const [a, b] = [profile[k], profile[(k + 1) % profile.length]]
    around.push(around[k] + Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  const girth = around[profile.length], crown = (around[8] + around[9]) / 2
  const dist = [0]
  for (let i = 1; i < pts.length; i++) dist.push(dist[i - 1] + pts[i].distanceTo(pts[i - 1]))
  const total = dist[pts.length - 1], n = profile.length, ring = n + 1
  const position: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = []
  const tangent = new T.Vector3(), across = new T.Vector3(0, 0, 1), over = new T.Vector3(), at = new T.Vector3()
  const reach = Math.round(6 * 3 / every)
  for (const [i, p] of pts.entries()) {
    tangent.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize()
    over.crossVectors(tangent, T.Object3D.DEFAULT_UP)
    if (over.length() > .25) across.copy(over).normalize()
    across.addScaledVector(tangent, -across.dot(tangent)).normalize()
    over.crossVectors(across, tangent).normalize()
    if (over.y < 0) { over.negate(); across.negate() }
    const d = freeEnd ? total - dist[i] : 99
    const k = (.3 + .7 * Math.sqrt(Math.min(1, d / .035))) * (1 + .28 * Math.exp(-(((d - .055) / .035) ** 2)))
    // Grime and rubbed paint as vertex colour, as rail.py lays it: heavy at the bends and patchy along the runs.
    const bend = i < reach || i >= pts.length - reach ? 0
      : Math.min(1, new T.Vector3().subVectors(p, pts[i - reach]).angleTo(new T.Vector3().subVectors(pts[i + reach], p)) / .9)
    const ends = freeEnd ? Math.exp(-(total - dist[i]) / .09) : 0
    for (let j = 0; j < ring; j++) {
      const m = j % n, [x, y] = profile[m], s = dist[i]
      at.copy(p).addScaledVector(across, x * k).addScaledVector(over, y * k)
      position.push(at.x, at.y, at.z)
      // The glTF export turns v over.
      uv.push(s, 1 - (around[j] / girth - crown / girth + .5))
      const patch = Math.max(0, Math.sin(s * 5.3 + 2 * Math.sin(s * 2.1 + m * .7)) * Math.sin(s * 13.7 + m * 1.9) - .35) * 1.6
      const speck = Math.abs(Math.sin(s * 311.7 + m * 127.1) * 43758.5453) % 1
      const dark = Math.min(1, .5 * bend + .55 * ends + patch * .6 + (y < 0 ? .4 : 0) + (speck > .93 ? .25 : 0))
      color.push(1 - .72 * dark, 1 - .62 * dark, 1 - .55 * dark)
      if (i < pts.length - 1 && j < n) {
        const a = i * ring + j, b = a + ring
        index.push(a, b, b + 1, a, b + 1, a + 1)
      }
    }
  }
  if (freeEnd) {
    const centre = position.length / 3, last = (pts.length - 1) * ring, end = pts[pts.length - 1]
    // The cap has its own rim, so the rounded sides are not shaded into its flat face.
    position.push(end.x, end.y, end.z); uv.push(total, .5); color.push(.6, .65, .68)
    for (let j = 0; j < ring; j++) {
      position.push(...position.slice((last + j) * 3, (last + j) * 3 + 3))
      uv.push(total, .5); color.push(.6, .65, .68)
      if (j < n) index.push(centre, centre + 2 + j, centre + 1 + j)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  // The two rows along the underside seam share one normal.
  const normal = geo.attributes.normal, a = new T.Vector3(), b = new T.Vector3()
  for (let i = 0; i < pts.length; i++) {
    a.fromBufferAttribute(normal, i * ring).add(b.fromBufferAttribute(normal, i * ring + n)).normalize()
    for (const v of [i * ring, i * ring + n]) normal.setXYZ(v, a.x, a.y, a.z)
  }
  return geo
}

/** Storey n's capping, or false where the rail part is not loaded. */
export function addCapping(g: T.Object3D, n: number) {
  const finish = partFinish('rail1')
  if (!finish) return false
  const mesh = new T.Mesh(sweep(line(n), !joinedFloors.includes(n + 1)), finish)
  mesh.castShadow = mesh.receiveShadow = true
  g.add(mesh)
  return true
}

// The tones of infill.py, multiplied over its own painted steel.
const painted = [1.6, 1.75, 1.55], rusted = [1.7, .95, .55]

/** The posts of storey n: a foot plate and strap for the half landing's newel, which the infill part leaves short
 * of both floor and rail, and a post under this floor's return. */
export function addCappingPosts(g: T.Object3D, n: number) {
  const finish = partFinish('infill1')
  if (!finish) return
  const add = (geo: T.BufferGeometry, x: number, y: number, z: number, rustTo: number) => {
    geo.translate(x, y, z)
    const at = geo.attributes.position, color = new Float32Array(at.count * 3)
    // Rust creeps up from the floor.
    for (let i = 0; i < at.count; i++) {
      const rust = 1 - T.MathUtils.smoothstep(at.getY(i), rustTo, rustTo + .2)
      for (let c = 0; c < 3; c++) color[i * 3 + c] = T.MathUtils.lerp(painted[c], rusted[c], rust)
    }
    geo.setAttribute('color', new T.BufferAttribute(color, 3))
    const mesh = new T.Mesh(geo, finish)
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
  }
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, floor: number) =>
    add(new T.BoxGeometry(w, h, d, 1, Math.max(1, Math.ceil(h / .07)), 1), x, y, z, floor)
  // Foot plate, two bolt heads and a ragged run of weld round the post.
  const foot = (x: number, floor: number) => {
    box(x, floor + .005, mid, .072, .01, .058, floor)
    for (const s of [-1, 1]) add(new T.CylinderGeometry(.0045, .0065, .007, 6), x, floor + .0135, mid + s * .022, floor)
    for (let k = 0; k < 8; k++) {
      const a = Math.PI * 2 * k / 8
      add(new T.SphereGeometry(.0048 + (k * 5 % 3) * .0006, 6, 4), x + .018 * Math.cos(a), floor + .012, mid + .018 * Math.sin(a), floor)
    }
  }
  // A flat strap from a post's head into the underside of the capping.
  const strap = (from: number, to: number, y: number, floor: number) => box((from + to) / 2, y, mid, Math.abs(to - from), .01, .024, floor)
  const half = (floorY(n) + floorY(n + 1)) / 2
  foot(turn - .06, half)
  strap(turn - .048, turn - .14, half + up - .012, half)
  if (!joinedFloors.includes(n)) return
  const floor = floorY(n), x = stair.entry + .05
  box(x, floor + .433, mid, .032, .866, .032, floor)
  foot(x, floor)
  strap(x - .014, x + .085, floor + lift - .026, floor)
}
