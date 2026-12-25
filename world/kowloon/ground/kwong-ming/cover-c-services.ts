// What hangs under covered stretch C: two pipes clipped to the painted bay, one with a conduit on the head of the
// shop bay opposite, cables slung between them and a joint that weeps. Inferred; no reference shows this stretch.
import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { coupling, servicePaint, stopcock } from '../../../../components/plumbing/pipe-fittings'
import { aged } from '../../../../materials/oxidation'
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

// An irregular lump of mortar, lime or crust.
function lump(g: T.Object3D, at: XYZ, size: XYZ, material: T.Material, seed: number) {
  const r = random(seed), geometry = new T.IcosahedronGeometry(1, 1)
  const p = geometry.attributes.position, v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    // Shared corners are listed once per face: move them by where they are, or the faces part.
    v.multiplyScalar(1 + .22 * Math.sin(v.x * 7 + seed) * Math.sin(v.y * 9 + v.z * 5))
    p.setXYZ(i, v.x, v.y, v.z)
  }
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  mesh.scale.set(...size)
  mesh.rotation.x = r() * 6
  g.add(mesh)
}

// A pipe along z that bends back into the wall at both ends, each entry made good with a rough dab of mortar.
function run(g: T.Object3D, wall: Wall, y: number, radius: number, from: number, to: number, material: T.Material,
  mortar: T.Material) {
  const x = off(wall, stand + radius), bend = .07
  rod(g, [x, y, from + bend], [x, y, to - bend], radius, material, 14)
  for (const [i, [end, way]] of ([[from, 1], [to, -1]] as const).entries()) {
    const path = new T.QuadraticBezierCurve3(new T.Vector3(x, y, end + way * bend), new T.Vector3(x, y, end),
      new T.Vector3(off(wall, .004), y, end))
    const elbow = new T.TubeGeometry(path, 10, radius, 12)
    const uv = elbow.attributes.uv
    for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * .25)
    g.add(new T.Mesh(elbow, material))
    // The socket where the bend was screwed on.
    rod(g, [x, y, end + way * (bend - .012)], [x, y, end + way * (bend + .016)], radius * 1.18, material, 14)
    lump(g, [off(wall, .007), y, end], [.007, radius * 2, radius * 2.2], mortar, 31 + i + Math.round(y * 100))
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
  // Rust run down the wall from the block.
  stain(g, 'run', [off(wall, .0012), low - long / 2 + .006, z + .006], [.05, long], wall.out > 0 ? 'x+' : 'x-', '#5a3018', .65)
}

// A joint that has been bound with rag and wire, furred with lime, and still drips.
function weep(g: T.Object3D, x: number, y: number, z: number, radius: number) {
  const rag = new T.MeshStandardMaterial({ color: '#6d6552', roughness: 1, side: T.DoubleSide })
  const binding = aged('#4a3a2a')
  const salt = new T.MeshStandardMaterial({ color: '#b9b7a2', roughness: .95 })
  const green = new T.MeshStandardMaterial({ color: '#5d7464', roughness: .85 })
  const water = new T.MeshStandardMaterial({ color: '#c9d4d2', roughness: .03, metalness: .2, transparent: true, opacity: .62 })
  const wrap = new T.CylinderGeometry(radius * 1.45, radius * 1.45, .058, 18, 6, true)
  const p = wrap.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), swell = 1 + .09 * Math.sin(a * 5 + p.getY(i) * 160)
    p.setXYZ(i, p.getX(i) * swell, p.getY(i), p.getZ(i) * swell)
  }
  wrap.computeVertexNormals()
  const cloth = new T.Mesh(wrap, rag)
  cloth.rotation.x = Math.PI / 2
  cloth.position.set(x, y, z + .052)
  g.add(cloth)
  for (let i = 0; i < 4; i++) {
    const turn = new T.Mesh(new T.TorusGeometry(radius * 1.57, .0022, 5, 22), binding)
    turn.position.set(x, y, z + .031 + i * .012)
    turn.rotation.y = (i % 2 ? 1 : -1) * .14
    g.add(turn)
  }
  // The loose end of the rag, heavy with water, clear of the small pipe below.
  const tail = new T.PlaneGeometry(.03, .1, 3, 8), q = tail.attributes.position
  for (let i = 0; i < q.count; i++) {
    const v = .5 - q.getY(i) / .1
    q.setXYZ(i, q.getX(i) * (1 - v * .55), q.getY(i) - .05, Math.sin(q.getX(i) * 210 + v * 5) * .006)
  }
  tail.computeVertexNormals()
  const end = new T.Mesh(tail, rag)
  end.position.set(x + radius * 1.6, y - radius * .2, z + .055)
  end.rotation.y = Math.PI / 2
  g.add(end)
  for (const [i, [dx, dz, size]] of ([[0, -.026, .011], [.012, -.006, .008], [-.01, .012, .007], [.006, .024, .009]] as const).entries())
    lump(g, [x + dx, y - radius * 1.24, z + dz], [size, size * .65, size], i % 2 ? green : salt, 80 + i)
  // Lime hanging in a short spike, and the drop gathering on it.
  const spike = new T.Mesh(new T.ConeGeometry(.0045, .022, 7), salt)
  spike.rotation.x = Math.PI
  spike.position.set(x, y - radius * 1.24 - .014, z - .026)
  g.add(spike)
  const drop = new T.Mesh(new T.SphereGeometry(.0052, 10, 8), water)
  drop.scale.y = 1.45
  drop.position.set(x, y - radius * 1.24 - .031, z - .026)
  drop.userData.excludeFromBake = true
  g.add(drop)
}

// A few cables tied into one slack bundle from a reel insulator on each wall.
function bundle(g: T.Object3D, insulator: Insulator, z: number, sag: number, seed: number) {
  const r = random(seed), block = aged('#4b3b2a'), tape = aged('#2a2622')
  const twine = new T.MeshStandardMaterial({ color: '#8b7f62', roughness: 1 })
  const ends = [{ wall: west, y: 2.56, z }, { wall: east, y: 2.5, z: z + .05 }]
  for (const e of ends) {
    box(g, [off(e.wall, .006), e.y, e.z], [.01, .09, .055], block)
    insulator(g, off(e.wall, .006), e.y, e.z, e.wall.out)
  }
  const from = new T.Vector3(off(west, .078), ends[0].y, ends[0].z), to = new T.Vector3(off(east, .078), ends[1].y, ends[1].z)
  const along = (t: number, drop: number) => from.clone().lerp(to, t).setY(T.MathUtils.lerp(from.y, to.y, t) - 4 * drop * t * (1 - t))
  const thin = seed % 2 ? '#6d2c22' : '#8c877a'
  for (const [k, [radius, colour]] of ([[.0095, '#1a1917'], [.0065, '#2b2622'], [.0042, thin]] as const).entries()) {
    const points: XYZ[] = []
    for (let i = 0; i <= 10; i++) {
      const t = i / 10, loose = Math.sin(t * Math.PI)
      const at = along(t, sag + k * .006)
      points.push([at.x, at.y - k * .011 * loose + (r() - .5) * .008 * loose, at.z + (k - 1) * .011 * loose + (r() - .5) * .012 * loose])
    }
    wire(g, points, radius, colour)
  }
  for (const [t, material] of [[.22 + r() * .08, tape], [.66 + r() * .1, twine]] as const) {
    const at = along(t, sag + .006)
    at.y -= .011 * Math.sin(t * Math.PI)
    const tie = new T.Mesh(new T.CylinderGeometry(.021, .021, .022, 10, 1, true), material)
    tie.rotation.z = Math.PI / 2
    tie.position.copy(at)
    g.add(tie)
    wire(g, [[at.x, at.y - .019, at.z], [at.x + .006, at.y - .05, at.z + .01], [at.x - .008, at.y - .08, at.z + .004]], .002, material)
  }
}

export function coverCServices(g: T.Object3D, insulator: Insulator) {
  const painted = servicePaint('#56655c'), primer = servicePaint('#7a4632'), grey = servicePaint('#77766c', .04)
  const mortar = new T.MeshStandardMaterial({ color: '#8a867a', roughness: 1 })
  const timber = aged('#54412c'), tin = aged('#77746a'), screw = aged('#6b4a30')

  // West, above the brushed characters (their top is at 2.26 m): a water main and a smaller line under it.
  const main = { y: 2.49, radius: .026 }, small = { y: 2.4, radius: .015 }
  const x = off(west, stand + main.radius)
  run(g, west, main.y, main.radius, 4.64, 6.04, painted, mortar)
  run(g, west, small.y, small.radius, 4.69, 5.97, primer, mortar)
  for (const z of [4.8, 5.3, 5.8]) fixing(g, west, z, [[main.y, main.radius], [small.y, small.radius]], timber, tin, screw)
  stopcock(g, [x, main.y, 4.99], 'z', main.radius * .9)
  coupling(g, [x, main.y, 5.52], 'z', main.radius, aged('#66503a'))
  weep(g, x, main.y, 5.52, main.radius)
  // Wet and green on the wall under the joint. It stops above the lettering.
  stain(g, 'run', [off(west, .0016), 2.37, 5.5], [.13, .18], 'x+', '#27251b', .75)
  stain(g, 'run', [off(west, .0021), 2.365, 5.53], [.055, .16], 'x+', '#47532f', .7)
  stain(g, 'smudge', [off(west, .0026), 2.47, 5.5], [.3, .2], 'x+', '#1f2118', .6)

  // East, on the head of the shop bay: one pipe, a conduit below it and a tin joint box with its flex.
  const pipe = { y: 2.335, radius: .022 }, conduit = { y: 2.285, radius: .009 }
  run(g, east, pipe.y, pipe.radius, 4.73, 6.06, grey, mortar)
  run(g, east, conduit.y, conduit.radius, 4.8, 5.98, tin, mortar)
  for (const z of [4.9, 5.44, 5.93]) fixing(g, east, z, [[pipe.y, pipe.radius], [conduit.y, conduit.radius]], timber, tin, screw)
  coupling(g, [off(east, stand + pipe.radius), pipe.y, 5.68], 'z', pipe.radius, aged('#5e5546'))
  box(g, [off(east, .018), 2.415, 5.2], [.032, .08, .11], servicePaint('#5b6258', .04))
  box(g, [off(east, .036), 2.415, 5.2], [.006, .068, .096], tin)
  for (const dz of [-.038, .038]) rod(g, [off(east, .039), 2.415, 5.2 + dz], [off(east, .044), 2.415, 5.2 + dz], .004, screw, 6)
  wire(g, [[off(east, .02), 2.45, 5.2], [off(east, .018), 2.49, 5.32], [off(east, .03), 2.475, 5.5], [off(east, .078), 2.5, 5.67]], .0055, '#1b1a17')
  stain(g, 'smudge', [off(east, .0014), 2.33, 5.3], [1.1, .24], 'x-', '#242019', .5)

  // Slung under the pipes that run through the middle of the stretch (tunnels.ts), and clear of its lamp.
  bundle(g, insulator, 4.76, .095, 46)
  bundle(g, insulator, 5.62, .11, 57)
}
