// The stacked rice behind the freezers, after P39: brown jute sacks laid flat in courses, white printed
// rice bags with a red panel piled on them, all on a slatted pallet off the damp floor, and the emptied
// sacks folded on the floor in front. P39 shows the sacks and red print. The wording, stitching, pallet,
// stack heights and folded empties are inferred.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { T, box, place, random, canvasMap } from './kit'
import { displayHeight, foldedCloth, upright } from './rice-sack-cloth'
import { jute } from '../../../../components/props/sack'
import { reclaimed } from '../../../../materials/reclaimed'

type Face = 'top' | 'side' | 'plain'

// Woven white sacking: the printed face, the printed long side, or plain.
const sackings = new Map<string, T.MeshStandardMaterial>()
function sacking(seed: number, face: Face) {
  const key = seed % 3 + face
  let made = sackings.get(key)
  if (made) return made
  const tall = face === 'side' ? 160 : 320
  const paint = (relief: boolean) => canvasMap(512, tall, c => {
    const r = random(seed % 3 * 71 + 3 + tall)
    const wear = random(403 + seed % 3)
    c.fillStyle = relief ? '#808080' : ['#d9d5c6', '#d4cebb', '#dcd7c4'][seed % 3]
    c.fillRect(0, 0, 512, tall)
    // The photo shows print but its words cannot be read, so these are the usual wording of a rice sack.
    const mark = ['\u{91d1}\u{8c61}', '\u{5bcc}\u{8cb4}', '\u{5927}\u{7c73}'][seed % 3]
    const name = '\u{6cf0}\u{570b}\u{9999}\u{7c73}', weight = '\u{6de8}\u{91cd} 8 \u{516c}\u{65a4}  NET 8 KG'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    if (!relief && face !== 'plain') {
      const side = face === 'side'
      c.fillStyle = '#a5281e'
      c.fillRect(side ? 44 : 46, side ? 22 : 54, side ? 112 : 116, side ? 116 : 140)
      c.fillStyle = '#efe6c8'
      c.font = '900 ' + (side ? 50 : 56) + 'px "Microsoft JhengHei", "PingFang TC", sans-serif'
      Array.from(mark).forEach((ch, i) => c.fillText(ch, side ? 100 : 104, side ? 52 + i * 56 : 92 + i * 64))
      c.fillStyle = '#1c1812'
      c.font = '900 ' + (side ? 56 : 62) + 'px "Microsoft JhengHei", "PingFang TC", serif'
      c.fillText(name, 322, side ? 56 : 92, 280)
      if (!side) {
        c.font = 'bold 36px "Microsoft JhengHei", "PingFang TC", serif'
        c.fillText('\u{9802}\u{4e0a}\u{7d72}\u{82d7}', 330, 164, 262)
        c.font = 'bold 31px Georgia, serif'
        c.fillText('THAI FRAGRANT RICE', 256, 232, 410)
      }
      c.fillStyle = '#a5281e'
      c.font = 'bold ' + (side ? 28 : 31) + 'px Georgia, "Microsoft JhengHei", serif'
      c.fillText(weight, side ? 322 : 256, side ? 116 : 270, side ? 290 : 410)
      // Ink rubbed thin where bags have slid over one another.
      for (let i = 0; i < 900; i++) {
        c.fillStyle = '#d9d5c688'
        c.fillRect(wear() * 512, wear() * tall, 1 + wear() * 7, 1 + wear() * 2)
      }
    }
    // The weave: warp and weft threads crossing.
    for (let x = 0; x < 512; x += 5) {
      c.fillStyle = relief ? '#c0c0c070' : '#6a604a1c'
      c.fillRect(x, 0, 2, tall)
    }
    for (let y = 0; y < tall; y += 5) {
      c.fillStyle = relief ? '#30303070' : '#fffaf02c'
      c.fillRect(0, y, 512, 2)
    }
    // Use the same random sequence for the crease colour and its relief.
    for (let i = 0; i < 26; i++) {
      const x = r() * 512, y = r() * tall, dx = (r() - .5) * 120, dy = (r() - .5) * 50
      for (const [off, tone] of [[0, relief ? '#30303080' : '#5a4a2c22'], [4, relief ? '#d0d0d080' : '#fffcf040']] as const) {
        c.strokeStyle = tone
        c.lineWidth = 2 + i % 3
        c.beginPath()
        c.moveTo(x, y + off)
        c.quadraticCurveTo(x + dx * .5, y + dy + off, x + dx, y + off)
        c.stroke()
      }
    }
    if (relief) return
    // Handling grime, gathered towards the edges.
    for (let i = 0; i < 260; i++) {
      const x = r() * 512, y = r() < .5 ? r() ** 2 * tall * .3 : tall - r() ** 2 * tall * .3
      c.fillStyle = '#5a48281a'
      c.beginPath()
      c.ellipse(x, y, 3 + r() * 20, 2 + r() * 10, r() * 3, 0, Math.PI * 2)
      c.fill()
    }
  })
  const bumpMap = paint(true)
  bumpMap.colorSpace = T.NoColorSpace
  made = new T.MeshStandardMaterial({ map: paint(false), bumpMap, bumpScale: .9, roughness: .66, vertexColors: true })
  sackings.set(key, made)
  return made
}

const hessians = new Map<number, T.MeshStandardMaterial>()
function hessian(seed: number) {
  let made = hessians.get(seed % 3)
  if (!made) {
    made = jute(seed).clone()
    made.color.multiplyScalar(.82)
    made.vertexColors = true
    hessians.set(seed % 3, made)
  }
  return made
}

const ease = (from: number, to: number, v: number) => T.MathUtils.smoothstep(v, from, to)

// The skin of a filled sack lying flat. u runs along it, v up and w across, each -1 to 1 on the surface of a
// box. The underside is at y 0 and nothing rises above `thick`, so courses rest on one another without
// cutting through.
function form(long: number, thick: number, wide: number, seed: number) {
  return (u: number, v: number, w: number) => {
    const plan = (u ** 6 + w ** 6) ** (1 / 6), k = (plan ** 3.2 + Math.abs(v) ** 3.2) ** (1 / 3.2)
    let h = v / k
    // Soft flats above and below, where the weight above and the board below press the cloth.
    if (h > .7) h = .7 + .16 * Math.tanh((h - .7) / .16)
    if (h < -.6) h = -.6 - .12 * Math.tanh((-.6 - h) / .12)
    const top = .7 + .16 * Math.tanh(.3 / .16), floor = -.6 - .12 * Math.tanh(.4 / .12)
    let y = (h - floor) / (top - floor) * thick
    // Both mouths are drawn flat and sewn.
    const pinch = 1 - .66 * ease(.7, 1, Math.abs(u)), mid = thick * .44
    y = mid + (y - mid) * pinch
    // The corners stand out in blunt ears.
    const x = u / k * long / 2 * (1 + .09 * u ** 6 * w ** 4)
    let z = w / k * wide / 2
    // The fill has settled: fuller low down, with folds where the side gives way.
    z *= 1 + .06 * Math.max(0, 1 - y / thick * 1.7)
    z *= 1 - .045 * Math.max(0, Math.sin(x * 52 + y * 70 + seed * 2.1)) ** 3 * Math.abs(w)
    if (y > mid) y -= thick * .07 * Math.max(0, Math.sin(x * 34 + z * 55 + seed * 1.7)) ** 6
    return new T.Vector3(x, y, z)
  }
}

// A box wrapped on to that skin, with one normal wherever its faces meet so that no edge shows.
function skin(shape: ReturnType<typeof form>, shade: (y: number, x: number, z: number) => number, rows = 10) {
  const made = new T.BoxGeometry(2, 2, 2, 32, rows, 22), at = made.attributes.position
  const keys: string[] = [], tint: number[] = []
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), v = at.getY(i), w = at.getZ(i)
    keys.push(u.toFixed(3) + ',' + v.toFixed(3) + ',' + w.toFixed(3))
    const p = shape(u, v, w)
    at.setXYZ(i, p.x, p.y, p.z)
    const s = shade(p.y, p.x, p.z)
    tint.push(s, s * (.96 + .04 * s), s * (.9 + .1 * s))
  }
  made.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  made.computeVertexNormals()
  const normal = made.attributes.normal, sums = new Map<string, T.Vector3>()
  keys.forEach((key, i) => {
    let sum = sums.get(key)
    if (!sum) sums.set(key, sum = new T.Vector3())
    sum.add(new T.Vector3().fromBufferAttribute(normal, i))
  })
  for (const sum of sums.values()) sum.normalize()
  keys.forEach((key, i) => { const n = sums.get(key)!; normal.setXYZ(i, n.x, n.y, n.z) })
  return made
}

// Grime climbing from the foot, shade under the belly and a few rubbed patches.
const soiling = (thick: number, seed: number) => (y: number, x: number, z: number) =>
  .6 + .4 * ease(0, .55, y / thick) - .14 * Math.max(0, Math.sin(x * 23 + seed) * Math.sin(z * 31 + y * 40 - seed)) ** 2

let twines: T.MeshStandardMaterial[] | undefined

// The overcast stitches across both sewn mouths and along the front seam, with a loose tail.
function stitches(shape: ReturnType<typeof form>, red: boolean) {
  twines ??= ['#8a2a1e', '#b79c68'].map(color => new T.MeshStandardMaterial({ color, roughness: .9 }))
  const parts: T.BufferGeometry[] = []
  const thread = (points: T.Vector3[]) => parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(points), points.length * 3, .0013, 4))
  const lift = new T.Vector3(0, .0016, 0), proud = new T.Vector3(0, 0, .0016)
  for (const e of [-1, 1]) for (let i = 0; i < 13; i++) {
    const w = -.78 + i * .12
    thread([shape(e * .86, 1, w).add(lift), shape(e * .9, 1, w + .05).add(lift).add(lift), shape(e * .94, 1, w + .1).add(lift)])
  }
  for (let i = 0; i < 24; i++) {
    const u = -.82 + i * .069
    thread([shape(u, -.02, 1).add(proud), shape(u + .02, .06, 1).add(proud), shape(u + .045, .14, 1).add(proud)])
  }
  const end = shape(.95, .2, 1).add(proud)
  thread([end, end.clone().add(new T.Vector3(.012, -.008, .006)), end.clone().add(new T.Vector3(.01, -.04, .007))])
  const mesh = new T.Mesh(mergeGeometries(parts), twines[red ? 0 : 1])
  parts.forEach(part => part.dispose())
  return mesh
}

// A brown jute sack of rice, lying. Its underside is at y.
function juteSack(g: T.Object3D, x: number, y: number, z: number, yaw: number, seed: number) {
  const long = .4, thick = .17, wide = .29, shape = form(long, thick, wide, seed)
  const geometry = skin(shape, soiling(thick, seed))
  // Weave at true size: the cloth tile is 0.25 m.
  const uv = geometry.attributes.uv, flat = uv.clone(), index = geometry.index!
  const spans = [[wide, thick], [wide, thick], [long, wide], [long, wide], [long, thick], [long, thick]]
  geometry.groups.forEach((group, face) => {
    for (let k = group.start; k < group.start + group.count; k++) {
      const i = index.getX(k)
      uv.setXY(i, flat.getX(i) * spans[face][0] / .25 + seed * .37, flat.getY(i) * spans[face][1] / .25)
    }
  })
  geometry.clearGroups()
  const made = place(g, new T.Group(), x, y, z, yaw)
  made.add(new T.Mesh(geometry, hessian(seed)), stitches(shape, false))
  return made
}

// A printed white bag, lying.
function riceBag(g: T.Object3D, x: number, y: number, z: number, yaw: number, seed: number) {
  const thick = .115, shape = form(.37, thick, .235, seed + 5)
  const plain = sacking(seed, 'plain')
  const made = place(g, new T.Group(), x, y, z, yaw)
  const faces = [plain, plain, sacking(seed, 'top'), plain, sacking(seed, 'side'), plain]
  made.add(new T.Mesh(skin(shape, soiling(thick, seed)), faces), stitches(shape, true))
}

function displayBag(g: T.Object3D, y: number) {
  const plain = sacking(1, 'plain'), geometry = skin(upright, soiling(displayHeight, 1), 24)
  const faces = [plain, plain, plain, plain, sacking(1, 'top'), plain]
  const made = place(g, new T.Mesh(geometry, faces), 1.362, y, -.766, -.065)
  // Each stitch follows one triangle edge on the front of the folded lip.
  const thread = new T.InstancedMesh(new T.CylinderGeometry(.00085, .00085, 1, 5),
    new T.MeshStandardMaterial({ color: '#922e21', roughness: .92 }), 30)
  const at = new T.Object3D(), up = new T.Vector3(0, 1, 0)
  for (let i = 0; i < thread.count; i++) {
    const u = (i - 15) / 16
    const a = upright(u, 11 / 12, 1), b = upright(u + 1 / 16, 11 / 12, 1)
    at.position.lerpVectors(a, b, .5)
    at.position.z += .0015
    at.scale.y = a.distanceTo(b) * .81
    at.quaternion.setFromUnitVectors(up, b.sub(a).normalize())
    at.updateMatrix()
    thread.setMatrixAt(i, at.matrix)
  }
  made.add(thread)
}

function empties(g: T.Object3D) {
  const made = place(g, new T.Group(), .64, .0015, -.5, .18)
  for (const [i, material] of [hessian(1), hessian(2), sacking(1, 'top')].entries()) {
    const cloth = material.clone()
    cloth.side = T.DoubleSide
    made.add(new T.Mesh(foldedCloth(i), cloth))
  }
}

export function riceSacks(g: T.Group, r: () => number) {
  const wood = reclaimed(1)
  // The pallet: three bearers and their slats.
  for (const x of [.69, 1.12, 1.55]) box(g, [x, .014, -.8], [.05, .026, .3], wood)
  for (let i = 0; i < 4; i++) box(g, [1.12, .037, -.915 + i * .077], [.93, .018, .062], wood)

  // Two columns. The left one stops at freezer height so the rice trays behind still show; the right one
  // climbs in front of the cartons, high enough to read from the lane.
  const base = .0475, course = .1715, top = .1165, z = -.775
  const yaw = [0, 1, 2].map(() => (r() - .5) * .05)
  // Left: two jute sacks and two bags.
  juteSack(g, .9, base, z, yaw[0], 0)
  juteSack(g, .894, base + course, z - .006, -yaw[0] - .015, 1)
  riceBag(g, .905, base + course * 2, z + .012, .035, 0)
  riceBag(g, .888, base + course * 2 + top, z - .004, -.05, 1)
  // Right: three jute sacks, two bags and one stood on end with its face to the lane.
  juteSack(g, 1.366, base, z, yaw[1], 2)
  juteSack(g, 1.358, base + course, z + .004, yaw[2], 3)
  juteSack(g, 1.372, base + course * 2, z - .005, -yaw[1], 4)
  riceBag(g, 1.355, base + course * 3, z + .012, -.04, 2)
  riceBag(g, 1.372, base + course * 3 + top, z - .006, .045, 0)
  displayBag(g, base + course * 3 + top * 2)

  empties(g)

  // Grain that has leaked from a seam and run off the front of the pallet on to the floor.
  const grain = new T.SphereGeometry(1, 8, 5)
  const spill = new T.InstancedMesh(grain, new T.MeshStandardMaterial({ color: '#e2dcc4', roughness: .7 }), 128)
  const spot = new T.Object3D(), q = random(4021)
  // Keep a grain length between centres. The spill thins towards the freezer flex.
  const centres: T.Vector3[] = []
  for (let attempt = 0; attempt < 600 && centres.length < spill.count; attempt++) {
    const far = q(), a = q() * Math.PI * 2
    spot.position.set(.9 + Math.cos(a) * far * .125, .00165, -.615 + Math.sin(a) * far * .029)
    if (centres.some(p => p.distanceToSquared(spot.position) < .008 ** 2)) continue
    spot.rotation.set(0, q() * Math.PI, 0)
    spot.scale.set(.003 + q() * .0009, .0014, .00125)
    spot.updateMatrix()
    spill.setMatrixAt(centres.length, spot.matrix)
    centres.push(spot.position.clone())
  }
  spill.count = centres.length
  spill.raycast = () => {}
  g.add(spill)
}
