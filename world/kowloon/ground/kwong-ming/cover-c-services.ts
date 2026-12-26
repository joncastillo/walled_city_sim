// What hangs under covered stretch C: two pipes clipped to the painted bay, one with a conduit on the head of the
// shop bay opposite, cables slung between them and a joint that weeps. Inferred; no reference shows this stretch.
import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { junctionBox } from '../../../../components/electrical/junction-box'
import { coupling, stopcock } from '../../../../components/plumbing/pipe-fittings'
import { limeCrust, wallPatch } from '../../../../components/plumbing/made-good'
import { aged } from '../../../../materials/oxidation'
import { cableSheath, limePlaster, pipePaint, sawnTimber, settleDust, waterMark } from '../../../../materials/service-finishes'
import { stain } from '../../../../materials/stains'
import { projections } from './plan'

type Insulator = (g: T.Object3D, x: number, y: number, z: number, out: number) => void
// The way out from a wall into the lane: 1 from the west wall, -1 from the east.
type Wall = { face: number, out: 1 | -1 }

// The two projecting bays stand well inside the lane's side walls here, so everything is fixed to their faces.
const [paintedBay, , shopBay] = projections
const west: Wall = { face: paintedBay.side * 1.4, out: 1 }
const east: Wall = { face: shopBay.side * (1.5 - shopBay.depth), out: -1 }
// Timber fixing blocks hold the pipes this far off the wall, clear of its broken render.
const stand = .022

const off = (wall: Wall, d: number) => wall.face + wall.out * d

// A pipe along z that bends back into the wall at both ends, each entry made good with a rough dab of mortar.
function run(g: T.Object3D, wall: Wall, y: number, radius: number, from: number, to: number, material: T.Material,
  mortar: T.Material) {
  const x = off(wall, stand + radius), bend = .07
  rod(g, [x, y, from + bend], [x, y, to - bend], radius, material, 14)
  for (const [i, [end, way]] of ([[from, 1], [to, -1]] as const).entries()) {
    const path = new T.QuadraticBezierCurve3(new T.Vector3(x, y, end + way * bend), new T.Vector3(x, y, end),
      new T.Vector3(off(wall, .004), y, end))
    const elbow = new T.TubeGeometry(path, 10, radius, 12)
    // Match the scale and grain of the straight length.
    const uv = elbow.attributes.uv, long = path.getLength() / material.userData.grain
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * long + i * .37, uv.getY(k) * .25)
    g.add(new T.Mesh(elbow, material))
    // The socket where the bend was screwed on.
    rod(g, [x, y, end + way * (bend - .012)], [x, y, end + way * (bend + .016)], radius * 1.18, material, 14)
    g.add(wallPatch([wall.face, y, end], wall.out, radius * 3, radius * 4, .008, mortar, 31 + i + Math.round(y * 100)))
  }
}

// A wooden block plugged to the wall, with a tin strap screwed over each pipe it carries.
function fixing(g: T.Object3D, wall: Wall, z: number, pipes: (readonly [y: number, radius: number])[],
  timber: T.Material, tin: T.Material, screw: T.Material) {
  // The bay opposite ends just under its pipes, so its blocks and runs are kept shorter.
  const [margin, long] = wall.out > 0 ? [.032, .085] : [.025, .05]
  const ys = pipes.map(p => p[0]), low = Math.min(...ys) - margin, high = Math.max(...ys) + .042
  box(g, [off(wall, .002 + (stand - .002) / 2), (low + high) / 2, z], [stand - .002, high - low, .042], timber)
  for (const [y, radius] of pipes) {
    const x = off(wall, stand + radius), r = radius + .0015
    // Only the half toward the lane is strapped.
    const band = new T.Mesh(new T.CylinderGeometry(r, r, .018, 14, 1, true, wall.out > 0 ? 0 : Math.PI, Math.PI), tin)
    band.rotation.x = Math.PI / 2
    // The cylinder's quarter turn leaves its half circle facing along x, either way.
    band.position.set(x, y, z)
    g.add(band)
    for (const s of [-1, 1]) {
      box(g, [(x + off(wall, stand + .0015)) / 2, y + s * r, z], [radius, .0025, .018], tin)
      // Bedded a little into the block, so their faces never share a plane.
      box(g, [off(wall, stand + .0012), y + s * (r + .006), z], [.003, .012, .018], tin)
      rod(g, [off(wall, stand + .003), y + s * (r + .007), z], [off(wall, stand + .007), y + s * (r + .007), z], .0038, screw, 6)
    }
  }
  // Rust washed down the wall from the block.
  waterMark(g, 'rust', [off(wall, .0012), low + .006, z + .006], .06, long, wall.out)
}

// A joint that has been bound with rag and wire, furred with lime, and still drips.
function weep(g: T.Object3D, x: number, y: number, z: number, radius: number) {
  const rag = limePlaster('#6d6450').clone()
  rag.side = T.DoubleSide
  const binding = aged('#4a3a2a')
  const salt = limePlaster('#b9b59c'), green = limePlaster('#66745a')
  const water = new T.MeshStandardMaterial({ color: '#c9d4d2', roughness: .03, metalness: .2, transparent: true, opacity: .62 })
  const wrap = new T.CylinderGeometry(radius * 1.45, radius * 1.45, .058, 22, 10, true)
  const p = wrap.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), h = p.getY(i)
    // Folds wound on a slant, pinched at both ends.
    const swell = (1 + .09 * Math.sin(a * 2 + h * 330) + .05 * Math.sin(a * 6 - h * 140)) * (1 - (h / .029) ** 4 * .14)
    p.setXYZ(i, p.getX(i) * swell, h + .004 * Math.sin(a * 3) * Math.sign(h), p.getZ(i) * swell)
  }
  wrap.computeVertexNormals()
  const cloth = new T.Mesh(wrap, rag)
  cloth.rotation.x = Math.PI / 2
  cloth.position.set(x, y, z + .052)
  g.add(cloth)
  for (let i = 0; i < 6; i++) {
    const turn = new T.Mesh(new T.TorusGeometry(radius * 1.55, .0018, 5, 22), binding)
    turn.position.set(x, y, z + .034 + i * .0065 + (i > 2 ? .006 : 0))
    turn.rotation.set((i % 3 - 1) * .06, (i % 2 ? 1 : -1) * .12, 0)
    g.add(turn)
  }
  // The twisted ends of the wire.
  wire(g, [[x + radius * 1.55, y, z + .05], [x + radius * 2, y + .006, z + .054], [x + radius * 2.05, y + .016, z + .05]], .0014, binding)
  // The loose end of the rag, heavy with water, clear of the small pipe below.
  const tail = new T.PlaneGeometry(.03, .1, 5, 14), q = tail.attributes.position, r = random(83)
  for (let i = 0; i < q.count; i++) {
    const v = .5 - q.getY(i) / .1, frayed = v > .99 ? r() * .014 : 0
    q.setXYZ(i, q.getX(i) * (1 - v * .55), q.getY(i) - .05 + frayed, Math.sin(q.getX(i) * 210 + v * 9) * .006)
  }
  tail.computeVertexNormals()
  const end = new T.Mesh(tail, rag)
  end.position.set(x + radius * 1.6, y - radius * .2, z + .055)
  end.rotation.y = Math.PI / 2
  g.add(end)
  g.add(limeCrust([x, y, z], radius * 1.2, .07, radius * 1.2 + .022, [salt, green], 80))
  const drop = new T.Mesh(new T.SphereGeometry(.0046, 10, 8), water)
  drop.scale.y = 1.45
  // Hanging from the longest spike.
  drop.position.set(x, y - radius * 1.2 - .0275, z - .021)
  drop.userData.excludeFromBake = true
  g.add(drop)
}

// A few cables twisted loosely together and lashed, slung from a reel insulator on each wall.
function bundle(g: T.Object3D, insulator: Insulator, z: number, sag: number, seed: number) {
  const r = random(seed), block = sawnTimber(), tape = cableSheath('#4a4740')
  const twine = limePlaster('#8b7f62')
  const ends = [{ wall: west, y: 2.56, z }, { wall: east, y: 2.5, z: z + .05 }]
  for (const e of ends) {
    box(g, [off(e.wall, .006), e.y, e.z], [.01, .09, .055], block)
    insulator(g, off(e.wall, .006), e.y, e.z, e.wall.out)
  }
  const from = new T.Vector3(off(west, .078), ends[0].y, ends[0].z), to = new T.Vector3(off(east, .078), ends[1].y, ends[1].z)
  const along = (t: number, drop: number) => from.clone().lerp(to, t).setY(T.MathUtils.lerp(from.y, to.y, t) - 4 * drop * t * (1 - t))
  const thin = seed % 2 ? '#7a352a' : '#96907f'
  const turns = 2.6 + r()
  for (const [k, [radius, colour]] of ([[.0095, '#34322e'], [.0065, '#48413a'], [.0042, thin]] as const).entries()) {
    const points: XYZ[] = [], phase = k * Math.PI * 2 / 3 + r() * .4
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, loose = Math.sin(t * Math.PI), at = along(t, sag + .006)
      // Each winds round the others, drawn in where the bundle meets the insulators.
      const lay = phase + t * turns * Math.PI * 2, out = .0098 * Math.min(1, loose * 2.5)
      points.push([at.x, at.y + Math.sin(lay) * out + (r() - .5) * .003 * loose, at.z + Math.cos(lay) * out + (r() - .5) * .003 * loose])
    }
    wire(g, points, radius, cableSheath(colour))
  }
  // A later run thrown over after, hanging slacker than the rest.
  const late: XYZ[] = []
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, at = along(t, sag + .045)
    late.push([at.x, at.y + (r() - .5) * .007 * Math.sin(t * Math.PI), at.z + .016 * Math.sin(t * Math.PI) + (r() - .5) * .006])
  }
  wire(g, late, .0034, cableSheath(seed % 2 ? '#77786c' : '#2c4440'))
  for (const [t, material] of [[.22 + r() * .08, tape], [.66 + r() * .1, twine]] as const) {
    const at = along(t, sag + .006)
    for (let i = 0; i < 5; i++) {
      const turn = new T.Mesh(new T.TorusGeometry(.0212, .0022, 5, 18), material)
      turn.rotation.set((r() - .5) * .16, Math.PI / 2 + (r() - .5) * .16, 0)
      turn.position.copy(along(t + (i - 2) * .0018, sag + .006))
      g.add(turn)
    }
    wire(g, [[at.x, at.y - .021, at.z], [at.x + .006, at.y - .05, at.z + .01], [at.x - .008, at.y - .08, at.z + .004]], .0017, material)
  }
}

export function coverCServices(g: T.Object3D, insulator: Insulator) {
  const painted = pipePaint('#566a60'), primer = pipePaint('#7c4a36'), grey = pipePaint('#76766c')
  const mortar = limePlaster()
  const timber = sawnTimber(), tin = aged('#96938a'), screw = aged('#80583a')

  // West, above the brushed characters (their top is at 2.26 m): a water main and a smaller line under it.
  const main = { y: 2.49, radius: .026 }, small = { y: 2.4, radius: .015 }
  const x = off(west, stand + main.radius)
  run(g, west, main.y, main.radius, 4.64, 6.04, painted, mortar)
  run(g, west, small.y, small.radius, 4.69, 5.97, primer, mortar)
  // The first block stands clear of the insulator block beside it.
  for (const z of [4.855, 5.3, 5.8]) fixing(g, west, z, [[main.y, main.radius], [small.y, small.radius]], timber, tin, screw)
  stopcock(g, [x, main.y, 4.99], 'z', main.radius * .9)
  coupling(g, [x, main.y, 5.52], 'z', main.radius, aged('#66503a'))
  weep(g, x, main.y, 5.52, main.radius)
  // Wet, lime and green on the wall under the joint. They stop above the lettering.
  waterMark(g, 'wet', [off(west, .0016), 2.5, 5.51], .26, .22, west.out)
  waterMark(g, 'moss', [off(west, .0021), 2.47, 5.535], .12, .19, west.out)
  waterMark(g, 'lime', [off(west, .0026), 2.47, 5.505], .1, .19, west.out)

  // East, on the head of the shop bay: one pipe, a conduit below it and a tin joint box with its flex.
  const pipe = { y: 2.335, radius: .022 }, conduit = { y: 2.285, radius: .009 }
  run(g, east, pipe.y, pipe.radius, 4.73, 6.06, grey, mortar)
  run(g, east, conduit.y, conduit.radius, 4.8, 5.98, tin, mortar)
  for (const z of [4.9, 5.44, 5.93]) fixing(g, east, z, [[pipe.y, pipe.radius], [conduit.y, conduit.radius]], timber, tin, screw)
  coupling(g, [off(east, stand + pipe.radius), pipe.y, 5.68], 'z', pipe.radius, aged('#5e5546'))
  const joint = junctionBox(.11, .08, .036, { tone: '#6c7468', seed: 9, label: false })
  joint.position.set(off(east, .02), 2.415, 5.2)
  joint.rotation.y = east.out * Math.PI / 2
  g.add(joint)
  wire(g, [[off(east, .02), 2.45, 5.2], [off(east, .018), 2.49, 5.32], [off(east, .03), 2.475, 5.5], [off(east, .078), 2.5, 5.67]], .0055, cableSheath('#34322e'))
  stain(g, 'smudge', [off(east, .0014), 2.33, 5.3], [1.1, .24], 'x-', '#242019', .5)

  // Slung under the pipes that run through the middle of the stretch (tunnels.ts), and clear of its lamp.
  bundle(g, insulator, 4.76, .095, 46)
  bundle(g, insulator, 5.62, .11, 57)
  settleDust(g)
}
