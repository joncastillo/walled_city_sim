import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { rod } from '../../../engine/objects'
import { tier } from '../../../engine/quality'
import { lampSmears } from '../ground'
import { contact } from './contact'
import { armWood, canvasCloth, towelCloth, weatheredAlloy } from './lounger-skins'

// A folding aluminium sunlounger: striped canvas sleeved over two side tubes and two end bars, head raised, a
// red towel pegged over the head rail. Metres, origin on the floor under the middle, head toward -X.

const HALF = .29, TUBE = .014
// Side profile of the canvas: head, seat hollow, knee, foot.
const PROFILE: [number, number][] = [[-.86, .72], [-.62, .52], [-.34, .3], [-.02, .31], [.3, .41], [.62, .42], [.86, .46]]
// How far along the side tubes the end bars sit.
const FIRST = .022, LAST = .978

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
  const along = NX + end * 2, across = NZ + side * 2, wrap = TUBE + .002
  const geo = new T.PlaneGeometry(1, 1, along, across), p = geo.attributes.position, uv = geo.attributes.uv
  const HEM = .022
  for (let j = 0; j <= across; j++) for (let i = 0; i <= along; i++) {
    const n = j * (along + 1) + i
    const flat = T.MathUtils.clamp((i - end) / NX, 0, 1), t = FIRST + flat * (LAST - FIRST), at = curve.getPoint(t)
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
    const creases = Math.sin(t * 46 + inner * 5) * .007 * Math.abs(inner) * slack + Math.sin(t * 13 - inner * 8) * .004 * slack
    lift += creases - sag
    const past = i < end ? (end - i) / end : i > NX + end ? (i - NX - end) / end : 0
    if (past) {
      const a = past * Math.PI * 1.35
      out = (i < end ? -1 : 1) * Math.sin(a) * wrap
      lift *= Math.cos(a)
    }
    p.setXYZ(n, at.x + up.x * lift + way.x * out, at.y + up.y * lift + way.y * out, z)
    const u = i < end ? i / end * HEM : i > NX + end ? 1 - (along - i) / end * HEM : HEM + flat * (1 - HEM * 2)
    uv.setXY(n, u, j / across)
  }
  geo.computeVertexNormals()
  const { map, bump } = canvasCloth(side / across, HEM)
  const cloth = new T.Mesh(geo, new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.6, color: '#d8ccc4', roughness: .92, side: T.DoubleSide }))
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

  for (const z of [-HALF, HALF]) {
    const out = Math.sign(z)
    add(new T.TubeGeometry(new T.CatmullRomCurve3(PROFILE.map(([x, y]) => new T.Vector3(x, y, z))), 64, TUBE, 10), alloy, 0, 0, 0)
    // The wide U legs under the seat and the smaller pair under the foot.
    bent(all, [[-.5, .42, z], [-.34, .022, z * 1.07], [.12, .022, z * 1.07], [-.04, .31, z]], .0145, alloy)
    bent(all, [[.62, .42, z], [.74, .022, z * 1.05], [.44, .022, z * 1.05], [.36, .41, z]], .0125, alloy)
    // The stay, riveted to the head of one leg and across the outside of the other.
    rod(all, [-.5, .42, z + out * .024], [.054, .14, z + out * .034], .007, alloy, 8)
    rod(all, [-.5, .42, z], [-.5, .42, z + out * .03], .004, steel, 8)
    rod(all, [.054, .14, z + out * .012], [.054, .14, z + out * .041], .004, steel, 8)
    rivet(-.5, .42, z + out * .03, out)
    rivet(.054, .14, z + out * .041, out)
    for (const [x, y] of [[-.04, .31], [.62, .42], [.36, .41]]) rivet(x, y, z + out * .015, out)
    // Flat wooden arm, slanting up toward the head, on two alloy struts.
    const arm = add(new T.CapsuleGeometry(.024, .55, 6, 14).rotateZ(Math.PI / 2).scale(1, .6, 1.25), wood, -.3, .525, z * 1.13)
    arm.rotation.z = -.35
    bent(all, [[-.54, .605, z * 1.12], [-.6, .52, z * 1.02]], .009, alloy)
    bent(all, [[-.07, .43, z * 1.12], [-.04, .31, z * 1.02]], .009, alloy)
    // Ribbed rubber shoes sleeved on the floor tubes, each with its own patch of shade.
    for (const [x, k] of [[-.265, 1.07], [.045, 1.07], [.69, 1.05], [.49, 1.05]]) {
      const shoe = new T.LatheGeometry([[.0135, -.032], [.019, -.03], [.0208, -.024], [.0208, -.009], [.0188, -.006], [.0188, .006], [.0208, .009], [.0208, .024], [.019, .03], [.0135, .032]].map(([a, b]) => new T.Vector2(a, b)), 14)
      add(shoe.rotateZ(Math.PI / 2), rubber, x, .022, z * k)
      all.add(contact(.11, .075, .75, [x, .0055, z * k]))
    }
    // The sleeve joints where the end loops push into the side tubes.
    for (const [from, to] of [[PROFILE[0], [-.94, .8]], [PROFILE[PROFILE.length - 1], [.93, .47]]] as const) {
      // Each collar follows its loop inward, so the tube stays inside it.
      const way = new T.Vector2(to[0] - from[0], to[1] - from[1]), inward = .06 / way.length()
      way.normalize()
      const tip = (far: number): [number, number, number] => [from[0] + way.x * far, from[1] + way.y * far, z - out * far * inward]
      rod(all, tip(0), tip(.028), .0168, steel, 12)
    }
  }
  bent(all, [[-.86, .72, -HALF], [-.94, .8, -HALF + .06], [-.94, .8, HALF - .06], [-.86, .72, HALF]], .0145, alloy)
  bent(all, [[.86, .46, -HALF], [.93, .47, -HALF + .06], [.93, .47, HALF - .06], [.86, .46, HALF]], .0135, alloy)
  for (const x of [-.34, .74]) rod(all, [x, .022, -HALF * 1.06], [x, .022, HALF * 1.06], .011, alloy, 10)
  all.add(hung())
  all.add(contact(1.5, .72, .55, [0, .0047, 0]))
  return all
}

// The towel thrown over the head rail: a short fall toward the seat, a long one behind, gathered into folds.
function hung() {
  const g = new T.Group(), wide = .3, back = .2, front = .46
  const geo = new T.PlaneGeometry(wide, back + front, 36, 48), p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), s = front - (p.getY(i) + (back + front) / 2) // below 0 on the seat side
    const r = .019, over = r * Math.PI / 2, drop = Math.max(0, Math.abs(s) - over), a = Math.min(Math.abs(s), over) / r
    const side = s < 0 ? 1 : -1, hang = Math.min(1, drop * 6)
    // Folds wander as they fall and open out toward the hem.
    const fold = (Math.sin(x * 55 + 1 + drop * 5) * .012 + Math.sin(x * 118 - drop * 9) * .004) * hang * (.6 + drop * 1.6)
    // One corner hangs lower than the other.
    const skew = (x / wide) * .035 * hang * (side < 0 ? 1 : -1)
    p.setXYZ(i, side * (Math.sin(a) * r + fold + drop * .03), Math.cos(a) * r - drop - skew, x * (1 - Math.min(drop, .3) * .45) + Math.sin(drop * 14 + x * 20) * .006 * hang)
  }
  geo.computeVertexNormals()
  const { map, bump } = towelCloth()
  const cloth = new T.Mesh(geo, new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 1.4, roughness: .95, side: T.DoubleSide }))
  cloth.castShadow = cloth.receiveShadow = true
  g.add(cloth)
  // Wooden spring pegs: two jaws astride the rail and the wire coil that closes them.
  const wood = new T.MeshStandardMaterial({ color: '#a98a5c', roughness: .7 })
  const wire = new T.MeshStandardMaterial({ color: '#6d6a62', roughness: .4, metalness: .8 })
  const jaw = new RoundedBoxGeometry(.007, .076, .011, 2, .002)
  for (const [z, lean] of [[-.085, -.12], [.095, .09]]) {
    const peg = new T.Group()
    for (const s of [-1, 1]) {
      const half = new T.Mesh(jaw, wood)
      half.position.set(s * .016, .025, 0); half.rotation.z = s * .27
      half.castShadow = true
      peg.add(half)
    }
    const coil = new T.Mesh(new T.TorusGeometry(.0065, .0016, 6, 14), wire)
    coil.position.set(0, .037, .0065)
    rod(peg, [-.014, .037, .0065], [.014, .037, .0065], .0013, wire, 6)
    peg.add(coil)
    peg.position.z = z; peg.rotation.x = lean
    g.add(peg)
  }
  g.position.set(-.94, .8, .02)
  return g
}
