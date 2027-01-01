import * as T from 'three'
import { rod } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { lampSmears } from '../ground'
import { contact } from './contact'
import { asCloth } from '../../../materials/grain'
import { raiseRepair, sewing } from './lounger-repair'
import { armWood, canvasCloth, towelCloth, weatheredAlloy } from './lounger-skins'

// A folding aluminium sunlounger: striped canvas sleeved over two side tubes and two end bars, head raised, a
// red towel pegged over the head rail. Metres, origin on the floor under the middle, head toward -X.

const HALF = .29, TUBE = .014
// Side profile of the canvas: head, seat hollow, knee, foot.
const PROFILE: [number, number][] = [[-.86, .72], [-.62, .52], [-.34, .3], [-.02, .31], [.3, .41], [.62, .42], [.86, .46]]
// How far along the side tubes the end bars sit.
const FIRST = .022, LAST = .978
// Where a leg or an arm strut is jointed to a side tube, by distance along the lounger. The sleeve is slit
// there and a clamp band, slimmer than the sleeve, sits in the slit.
const JOINTS = [-.6, -.5, -.04, .36, .62], SLIT = .021, CLAMP = .0156

// How far along the side tube a distance along the lounger falls.
function along(curve: T.CatmullRomCurve3, x: number) {
  let low = 0, high = 1
  for (let i = 0; i < 24; i++) {
    const mid = (low + high) / 2
    if (curve.getPoint(mid).x < x) low = mid; else high = mid
  }
  return low
}

// A tube through straight runs with rounded bends, as bent stock is.
function bent(g: T.Group, points: [number, number, number][], radius: number, material: T.Material, round = .045) {
  const path = new T.CurvePath<T.Vector3>(), p = points.map(q => new T.Vector3(...q))
  let from = p[0]
  for (let i = 1; i < p.length - 1; i++) {
    const into = p[i].clone().sub(p[i - 1]), out = p[i + 1].clone().sub(p[i])
    const a = p[i].clone().addScaledVector(into.clone().normalize(), -Math.min(round, into.length() / 2))
    const b = p[i].clone().addScaledVector(out.clone().normalize(), Math.min(round, out.length() / 2))
    path.add(new T.LineCurve3(from, a)); path.add(new T.QuadraticBezierCurve3(a, p[i], b))
    from = b
  }
  path.add(new T.LineCurve3(from, p[p.length - 1]))
  const m = new T.Mesh(new T.TubeGeometry(path, points.length * 16, radius, 10), material)
  m.castShadow = true
  g.add(m)
}

// The canvas hangs between the rails, turns round each into a stitched sleeve and round a bar at each end.
function sling(curve: T.CatmullRomCurve3) {
  const NX = tier === 'low' ? 45 : 90, NZ = tier === 'low' ? 18 : 36, side = 6, end = 5
  const across = NZ + side * 2, wrap = TUBE + .002
  // Even rows, and one at each end of every slit so that its edges are cut square.
  const slits = JOINTS.map(x => [along(curve, x - SLIT), along(curve, x + SLIT)])
  const rows = Array.from({ length: NX + 1 }, (_, i) => FIRST + i / NX * (LAST - FIRST))
    .filter(t => slits.every(cut => cut.every(edge => Math.abs(t - edge) > .002)))
    .concat(slits.flat()).sort((a, b) => a - b)
  const last = rows.length - 1, length = last + end * 2
  const geo = new T.PlaneGeometry(1, 1, length, across), p = geo.attributes.position, uv = geo.attributes.uv
  const HEM = .022
  for (let j = 0; j <= across; j++) for (let i = 0; i <= length; i++) {
    const n = j * (length + 1) + i
    const t = rows[T.MathUtils.clamp(i - end, 0, last)], flat = (t - FIRST) / (LAST - FIRST), at = curve.getPoint(t)
    const way = curve.getTangent(t), up = new T.Vector2(-way.y, way.x)
    const inner = T.MathUtils.clamp((j - side) / NZ, 0, 1) * 2 - 1
    let z = inner * HALF, lift = wrap, out = 0
    const round = j < side ? (side - j) / side : j > NZ + side ? (j - NZ - side) / side : 0
    if (round) {
      const a = round * Math.PI * 1.35
      z = Math.sign(inner) * (HALF + Math.sin(a) * wrap)
      lift = Math.cos(a) * wrap
    }
    // Held flat by the end bars.
    const held = T.MathUtils.smoothstep(Math.min(flat, 1 - flat), 0, .16)
    const slack = (1 - inner * inner) * held
    // It bellies most where a body has lain, and puckers toward the rails.
    const sag = slack * (.03 + .045 * Math.exp(-(((t - .42) / .22) ** 2)))
    const creases = Math.sin(t * 46 + inner * 5) * .009 * Math.abs(inner) * slack + Math.sin(t * 13 - inner * 8) * .004 * slack
    // Short gathers where the cloth is drawn over each end bar, strongest toward the middle of the bar.
    const gather = Math.sin(inner * 23 + Math.sin(inner * 7) * 2) * .0032 * (1 - inner * inner)
      * T.MathUtils.smoothstep(flat, 0, .025) * (1 - held) * T.MathUtils.smoothstep(1 - flat, 0, .025)
    lift += creases + gather - sag
    const past = i < end ? (end - i) / end : i > last + end ? (i - last - end) / end : 0
    if (past) {
      // The turn round an end bar stops short of the side tubes.
      z = T.MathUtils.clamp(z, -HALF + TUBE + .003, HALF - TUBE - .003)
      const a = past * Math.PI * 1.35
      out = (i < end ? -1 : 1) * Math.sin(a) * wrap
      lift *= Math.cos(a)
    }
    p.setXYZ(n, at.x + up.x * lift + way.x * out, at.y + up.y * lift + way.y * out, z)
    const u = i < end ? i / end * HEM : i > last + end ? 1 - (length - i) / end * HEM : HEM + flat * (1 - HEM * 2)
    uv.setXY(n, u, j / across)
  }
  // Leave out the sleeve where it is slit for a joint, and where it would run on round an end bar.
  const face = geo.index!.array, kept: number[] = []
  for (let j = 0; j < across; j++) for (let i = 0; i < length; i++) {
    if (j < side || j >= NZ + side) {
      if (i < end || i >= last + end) continue
      const mid = (rows[i - end] + rows[i - end + 1]) / 2
      if (slits.some(([a, b]) => mid > a && mid < b)) continue
    }
    const from = (j * length + i) * 6
    for (let k = 0; k < 6; k++) kept.push(face[from + k])
  }
  geo.setIndex(kept)
  const caps = raiseRepair(geo)
  geo.computeVertexNormals()
  const { map, bump } = canvasCloth(side / across, HEM)
  const material = asCloth(new T.MeshStandardMaterial({
    map, bumpMap: bump, bumpScale: .00055, color: '#d8ccc4', roughness: .92, side: T.DoubleSide,
  }))
  const cloth = new T.Mesh(geo, material)
  if (tier !== 'low') cloth.add(sewing(geo, caps))
  cloth.castShadow = cloth.receiveShadow = true
  return cloth
}

export function sunlounger() {
  const all = new T.Group()
  const skin = weatheredAlloy(), grain = armWood()
  const alloy = new T.MeshStandardMaterial({ color: '#dce0e0', map: skin.map, roughnessMap: skin.bump, roughness: .75, metalness: .82, envMap: lampSmears(), envMapIntensity: 1.3 })
  const steel = new T.MeshStandardMaterial({ color: '#77736a', roughness: .42, metalness: .8, envMap: lampSmears() })
  const wood = new T.MeshStandardMaterial({ map: grain.map, bumpMap: grain.bump, bumpScale: .6, roughness: .42 })
  const rubber = new T.MeshStandardMaterial({ color: '#2a2825', roughness: .72 })
  const curve = new T.CatmullRomCurve3(PROFILE.map(([x, y]) => new T.Vector3(x, y, 0)))
  const add = (geo: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geo, material)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    all.add(m)
    return m
  }
  // A washer and a domed rivet head on the outer face of a joint. `out` is the sign of z.
  const rivet = (x: number, y: number, z: number, out: number) => {
    rod(all, [x, y, z], [x, y, z + out * .003], .0095, steel, 14)
    add(new T.SphereGeometry(.0058, 10, 6).scale(1, 1, .6), steel, x, y, z + out * .0035)
  }

  all.add(sling(curve))
  for (const t of [FIRST, LAST]) {
    const at = curve.getPoint(t)
    rod(all, [at.x, at.y, -HALF], [at.x, at.y, HALF], TUBE - .001, alloy, 10)
  }

  const rail = (x: number, z: number): [number, number, number] => [x, curve.getPoint(along(curve, x)).y, z]
  for (const z of [-HALF, HALF]) {
    const out = Math.sign(z)
    add(new T.TubeGeometry(new T.CatmullRomCurve3(PROFILE.map(([x, y]) => new T.Vector3(x, y, z))), 64, TUBE, 10), alloy, 0, 0, 0)
    // The wide U legs under the seat and the smaller pair under the foot.
    bent(all, [rail(-.5, z), [-.34, .022, z * 1.07], [.12, .022, z * 1.07], rail(-.04, z)], .0145, alloy)
    bent(all, [rail(.62, z), [.74, .022, z * 1.05], [.44, .022, z * 1.05], rail(.36, z)], .0125, alloy)
    // The stay, riveted to the head of one leg and across the outside of the other.
    // Every pivot sits down its leg, clear of the canvas sleeve.
    rod(all, [-.481, .374, z + out * .024], [.054, .14, z + out * .034], .007, alloy, 8)
    rod(all, [-.481, .374, z], [-.481, .374, z + out * .03], .004, steel, 8)
    rod(all, [.054, .14, z + out * .012], [.054, .14, z + out * .041], .004, steel, 8)
    rivet(-.481, .374, z + out * .03, out)
    rivet(.054, .14, z + out * .041, out)
    for (const [x, y] of [[-.018, .271], [.633, .377], [.369, .366]]) rivet(x, y, z + out * .017, out)
    // The clamp bands in the sleeve's slits, and the arm strut's bolt into the head one.
    for (const x of JOINTS) {
      const t = along(curve, x), at = curve.getPoint(t), way = curve.getTangent(t).multiplyScalar(SLIT - .001)
      rod(all, [at.x - way.x, at.y - way.y, z], [at.x + way.x, at.y + way.y, z], CLAMP, steel, 14)
    }
    rod(all, rail(-.6, z), rail(-.6, z + out * .033), .004, steel, 8)
    rivet(-.6, rail(-.6, z)[1], z + out * .032, out)
    // Flat wooden arm, slanting up toward the head, on two alloy struts.
    const arm = add(armBoard(), wood, -.3, .525, z * 1.13)
    arm.rotation.z = -.35
    // A slotted screw over each strut, its head just proud of the wood.
    for (const [at, turn] of [[-.25, .5], [.243, -.9]]) {
      const head = new T.Mesh(new T.CylinderGeometry(.0062, .0066, .0022, 12), steel)
      head.position.set(at, .0102, 0)
      const slot = new T.Mesh(new T.BoxGeometry(.0095, .0006, .0014), rubber)
      slot.position.set(at, .0116, 0); slot.rotation.y = turn
      arm.add(head, slot)
    }
    bent(all, [[-.54, .605, z * 1.12], rail(-.6, z + out * .022)], .009, alloy)
    bent(all, [[-.07, .43, z * 1.12], [-.018, .271, z + out * .022]], .009, alloy)
    // Ribbed rubber shoes sleeved on the floor tubes, each with its own patch of shade.
    for (const [x, k] of [[-.265, 1.07], [.045, 1.07], [.69, 1.05], [.49, 1.05]]) {
      const shoe = new T.LatheGeometry([[.0135, -.032], [.019, -.03], [.0208, -.024], [.0208, -.009], [.0188, -.006], [.0188, .006], [.0208, .009], [.0208, .024], [.019, .03], [.0135, .032]].map(([a, b]) => new T.Vector2(a, b)), 14)
      add(shoe.rotateZ(Math.PI / 2), rubber, x, .022, z * k)
      all.add(contact(.11, .075, .75, [x, .0055, z * k]))
    }
    // The sleeve joints where the end loops push into the side tubes.
    for (const [from, to] of [[PROFILE[0], [-.94, .8]], [PROFILE[PROFILE.length - 1], [.93, .47]]] as const) {
      // The knuckle that closes the elbow between the two tubes' open ends.
      add(new T.SphereGeometry(.0146, 12, 8), alloy, from[0], from[1], z)
      // Each collar follows its loop inward, so the tube stays inside it.
      const way = new T.Vector2(to[0] - from[0], to[1] - from[1]), inward = .06 / way.length()
      way.normalize()
      const tip = (far: number): [number, number, number] => [from[0] + way.x * far, from[1] + way.y * far, z - out * far * inward]
      rod(all, tip(0), tip(.028), .0168, steel, 12)
    }
  }
  bent(all, [[-.86, .72, -HALF], [-.94, .8, -HALF + .06], [-.94, .8, HALF - .06], [-.86, .72, HALF]], .0145, alloy)
  bent(all, [[.86, .46, -HALF], [.93, .47, -HALF + .06], [.93, .47, HALF - .06], [.86, .46, HALF]], .0135, alloy)
  for (const [x, k] of [[-.2, 1.07], [.59, 1.05]]) rod(all, [x, .022, -HALF * k], [x, .022, HALF * k], .011, alloy, 10)
  all.add(hung())
  all.add(contact(1.5, .72, .55, [0, .0047, 0]))
  return all
}

// A flat hardwood arm board, rounded at both ends with its edges eased. The grain runs along X.
function armBoard(long = .6, wide = .062, thick = .018) {
  const r = wide / 2, half = long / 2 - r, ease = .004
  const s = new T.Shape()
  s.absarc(half, 0, r - ease, -Math.PI / 2, Math.PI / 2, false)
  s.absarc(-half, 0, r - ease, Math.PI / 2, Math.PI * 1.5, false)
  s.closePath()
  const geo = new T.ExtrudeGeometry(s, { depth: thick - ease * 2, bevelSize: ease, bevelThickness: ease, bevelSegments: 3, curveSegments: 14 })
  geo.translate(0, 0, -(thick / 2 - ease)).rotateX(-Math.PI / 2)
  const p = geo.attributes.position, uv = geo.attributes.uv
  // The edges take their grain from the height as well, so it does not smear down them.
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getZ(i) + p.getY(i)) / wide + .5, p.getX(i) / long + .5)
  return geo
}

// The towel thrown over the head rail: a short fall toward the seat, a long one behind, gathered into folds.
function hung() {
  const g = new T.Group(), wide = .3, back = .2, front = .46, thick = .0046
  const NX = tier === 'low' ? 30 : 60, NY = tier === 'low' ? 40 : 80
  const sheet = new T.PlaneGeometry(wide, back + front, NX, NY), p = sheet.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), s = front - (p.getY(i) + (back + front) / 2) // below 0 on the seat side
    const r = .019, over = r * Math.PI / 2, drop = Math.max(0, Math.abs(s) - over), a = Math.min(Math.abs(s), over) / r
    const side = s < 0 ? 1 : -1, hang = Math.min(1, drop * 6)
    // Broad soft folds that wander as they fall and open out toward the hem.
    const fold = (Math.sin(x * 48 + 1 + drop * 4) * .01 + Math.sin(x * 93 - drop * 7) * .0022) * hang * (.5 + drop * 1.5)
    // One corner hangs lower than the other.
    const skew = (x / wide) * .03 * hang * (side < 0 ? 1 : -1)
    p.setXYZ(i, side * (Math.sin(a) * r + fold + hang * .007 + drop * .03), Math.cos(a) * r - drop - skew, x * (1 - Math.min(drop, .3) * .4) + Math.sin(drop * 11 + x * 18) * .005 * hang)
  }
  sheet.computeVertexNormals()
  const { map, bump } = towelCloth()
  const cloth = new T.Mesh(thickened(sheet, NX, NY, thick), new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.5, roughness: .96 }))
  cloth.castShadow = cloth.receiveShadow = true
  g.add(cloth)
  // Wooden spring pegs: two shaped jaws astride the rail and the wire spring that closes them.
  const wood = new T.MeshStandardMaterial({ color: '#a98a5c', roughness: .7 })
  const wire = new T.MeshStandardMaterial({ color: '#6d6a62', roughness: .4, metalness: .8 })
  // One half in side view, its flat face at x 0: a narrow jaw, the seat for the spring and a tapered grip.
  const half = new T.Shape([[0, -.037], [.0045, -.037], [.0072, -.02], [.0072, .004], [.004, .0085], [.004, .0135], [.0072, .018], [.0046, .038], [.0012, .038], [0, .03]].map(([x, y]) => new T.Vector2(x, y)))
  const jaw = new T.ExtrudeGeometry(half, { depth: .0092, bevelSize: .0006, bevelThickness: .0006, bevelSegments: 1 }).translate(0, 0, -.0046)
  for (const [z, lean, turn] of [[-.085, -.12, .1], [.095, .09, -.16]]) {
    const peg = new T.Group()
    for (const s of [-1, 1]) {
      const piece = new T.Mesh(jaw, wood)
      piece.position.set(s * .0134, .03, 0); piece.rotation.set(0, s > 0 ? 0 : Math.PI, s * .275)
      piece.castShadow = true
      peg.add(piece)
      // The spring's legs lie along the outer faces.
      rod(peg, [s * .0175, .043, .0058], [s * .0229, .023, .0058], .001, wire, 6)
      rod(peg, [s * .0175, .043, -.0058], [s * .0175, .043, .0058], .001, wire, 6)
    }
    // Its coil, wound round a pin between the halves.
    for (let turnAt = 0; turnAt < 3; turnAt++) {
      const coil = new T.Mesh(new T.TorusGeometry(.0055, .0009, 6, 16), wire)
      coil.position.set(0, .043, -.0026 + turnAt * .0026)
      peg.add(coil)
    }
    rod(peg, [-.0175, .043, -.0058], [.0175, .043, -.0058], .001, wire, 6)
    peg.position.z = z; peg.rotation.set(lean, turn, 0)
    g.add(peg)
  }
  g.position.set(-.94, .8, .02)
  return g
}

// Gives a sheet its thickness: two faces half of it to either side and a band round the four edges.
function thickened(sheet: T.PlaneGeometry, nx: number, ny: number, thick: number) {
  const p = sheet.attributes.position, n = sheet.attributes.normal, uv = sheet.attributes.uv
  const at: number[] = [], st: number[] = [], index: number[] = [], count = p.count
  for (const way of [1, -1]) for (let i = 0; i < count; i++) {
    const k = way * thick / 2
    at.push(p.getX(i) + n.getX(i) * k, p.getY(i) + n.getY(i) * k, p.getZ(i) + n.getZ(i) * k)
    st.push(uv.getX(i), uv.getY(i))
  }
  const face = sheet.index!.array
  for (let i = 0; i < face.length; i += 3) {
    index.push(face[i], face[i + 1], face[i + 2])
    index.push(face[i] + count, face[i + 2] + count, face[i + 1] + count)
  }
  // Round the outline: along the first row, down the last column, back along the last row, up the first.
  const rim: number[] = [], row = nx + 1
  for (let i = 0; i < nx; i++) rim.push(i)
  for (let j = 0; j < ny; j++) rim.push(j * row + nx)
  for (let i = nx; i > 0; i--) rim.push(ny * row + i)
  for (let j = ny; j > 0; j--) rim.push(j * row)
  rim.forEach((a, i) => {
    const b = rim[(i + 1) % rim.length]
    index.push(a, a + count, b, b, a + count, b + count)
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(st, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}
