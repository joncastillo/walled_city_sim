// What hangs under covered stretch C: two pipes clipped to the painted bay, one with a conduit on the head of the
// shop bay opposite, cables slung between them, a dead flex and a joint that weeps. Inferred; no reference shows this stretch.
import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../../engine/objects'
import { junctionBox } from '../../../../components/electrical/junction-box'
import { gateValve } from '../../../../components/plumbing/gate-valve'
import { coupling } from '../../../../components/plumbing/pipe-fittings'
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

// A run sags a little between the blocks that carry it: how far below its fixed height it hangs at z.
function sagAt(z: number, supports: number[], sag: number) {
  const i = supports.findIndex((end, k) => k > 0 && z <= end)
  if (i < 1 || z <= supports[0]) return 0
  return sag * Math.sin(Math.PI * (z - supports[i - 1]) / (supports[i] - supports[i - 1])) ** 2
}

// Gloss that has lifted off a pipe in a ragged patch to the old coat under it, with curls of the top coat still
// hanging on round the edge. Patches sit on the side and underside a walker sees.
function flaking(g: T.Object3D, centre: (z: number) => XYZ, radius: number, from: number, to: number, out: 1 | -1,
  paint: T.MeshStandardMaterial, seed: number) {
  // Scaled brown rust and dull primer, speckled so that a patch never reads as a hole in the pipe.
  const r = random(seed), rust = pipePaint('#7a4526').clone(), primer = pipePaint('#8a705a').clone(), curl = paint.clone()
  rust.side = primer.side = curl.side = T.DoubleSide
  rust.roughness = .9
  primer.roughness = .75
  const around = 36, rings = [.4, .75, 1]
  for (let n = 0; n < 6; n++) {
    const z = from + (to - from) * (n + .2 + r() * .6) / 6
    const turn = -1.15 + r() * 1.5, wide = .2 + r() ** 2 * .5, long = .007 + r() ** 2 * .026
    // A point `lift` proud of the paint, `a` radians round from facing the lane and `along` from the middle.
    const at = (a: number, along: number, lift: number) => {
      const [x, y] = centre(z + along), reach = radius + lift
      return [x + out * Math.cos(a) * reach, y + Math.sin(a) * reach, z + along] as XYZ
    }
    // A wandering outline: a few broad bays and a fine tear.
    const p = r() * 7, q = r() * 7
    const edge = Array.from({ length: around }, (_, i) => {
      const a = i / around * Math.PI * 2
      const far = .82 + .2 * Math.sin(a * 2 + p) + .13 * Math.sin(a * 5 + q) + (r() - .5) * .16
      return [Math.sin(a) * wide * far, Math.cos(a) * long * far] as const
    })
    // The primer shows as a narrow margin round the rust where only the top coat has gone.
    const skin = (scale: number, lift: number, material: T.Material) => {
      const points = [...at(turn, 0, lift)], index: number[] = []
      for (const far of rings) for (const [a, along] of edge)
        points.push(...at(turn + a * far * scale, along * far * scale, lift))
      for (let i = 0; i < around; i++) {
        const next = (i + 1) % around
        index.push(0, 1 + i, 1 + next)
        for (let k = 0; k < rings.length - 1; k++) {
          const a = 1 + k * around, b = a + around
          index.push(a + i, b + i, b + next, a + i, b + next, a + next)
        }
      }
      add(points, index, material)
    }
    const add = (points: number[], index: number[] | null, material: T.Material) => {
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
      const uv = []
      for (let i = 0; i < points.length; i += 3) uv.push(points[i + 2] / .3, points[i + 1] / .3)
      geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      if (index) geometry.setIndex(index)
      geometry.computeVertexNormals()
      g.add(new T.Mesh(geometry, material))
    }
    skin(1, .0005, primer)
    skin(.76, .0008, rust)
    // Short flaps of the top coat standing off the torn edge.
    const curls: number[] = []
    for (let i = Math.floor(r() * 9); i < around; i += 9 + Math.floor(r() * 9)) {
      const [a0, z0] = edge[i], [a1, z1] = edge[(i + 3) % around], [am, zm] = edge[(i + 1) % around]
      const lift = .0016 + r() * .0022
      const tip = at(turn + am * .72, zm * .72, lift), mid = at(turn + am, zm, .0011)
      curls.push(...at(turn + a0, z0, .001), ...mid, ...tip, ...mid, ...at(turn + a1, z1, .001), ...tip)
    }
    add(curls, null, curl)
  }
}

// A pipe along z that bends back into the wall at both ends, each entry made good with a rough dab of mortar.
// `blocks` are where it is carried. It returns the height of its middle at any z.
function run(g: T.Object3D, wall: Wall, y: number, radius: number, from: number, to: number, blocks: number[],
  sag: number, material: T.MeshStandardMaterial, mortar: T.Material) {
  const x = off(wall, stand + radius), bend = .07
  const height = (z: number) => y - sagAt(z, blocks, sag)
  const v = (px: number, py: number, pz: number) => new T.Vector3(px, py, pz)
  const straight = Array.from({ length: 41 }, (_, i) => {
    const z = from + bend + (to - from - 2 * bend) * i / 40
    return v(x, height(z), z)
  })
  // One length from wall to wall, so no seam shows where the bends start.
  const path = new T.CurvePath<T.Vector3>()
  path.add(new T.QuadraticBezierCurve3(v(off(wall, .004), y, from), v(x, y, from), v(x, y, from + bend)))
  path.add(new T.CatmullRomCurve3(straight))
  path.add(new T.QuadraticBezierCurve3(v(x, y, to - bend), v(x, y, to), v(off(wall, .004), y, to)))
  const tube = new T.TubeGeometry(path, 120, radius, 18)
  const uv = tube.attributes.uv, long = path.getLength() / material.userData.grain
  for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * long, uv.getY(k) * .25)
  g.add(new T.Mesh(tube, material))
  const hemp = limePlaster('#7d6c4c'), crust = aged('#6e3d20')
  for (const [i, [end, way]] of ([[from, 1], [to, -1]] as const).entries()) {
    // The socket where the bend was screwed on, with the hemp of the joint squeezed out and rusted at its mouth.
    rod(g, [x, y, end + way * (bend - .012)], [x, y, end + way * (bend + .016)], radius * 1.18, material, 14)
    for (const [along, ring, look] of [[bend + .018, radius * 1.02, hemp], [bend - .014, radius * 1.04, crust]] as const) {
      const collar = new T.Mesh(new T.TorusGeometry(ring, radius * .09, 6, 22), look)
      collar.position.set(x, y, end + way * along)
      g.add(collar)
    }
    g.add(wallPatch([wall.face, y, end], wall.out, radius * 3, radius * 4, .008, mortar, 31 + i + Math.round(y * 100)))
    // Brown water has run down the wall from the entry.
    stain(g, 'run', [off(wall, .0019 + i * .0002), y - radius - .035, end + way * .012], [.035, .07],
      wall.out > 0 ? 'x+' : 'x-', '#4a2c18', .5)
  }
  return height
}

// A wooden block plugged to the wall, with a tin strap screwed over each pipe it carries. A pipe marked `tied`
// has lost its strap and is lashed back to the block with wire.
function fixing(g: T.Object3D, wall: Wall, z: number, pipes: (readonly [y: number, radius: number, tied?: boolean])[],
  timber: T.Material, tin: T.Material, screw: T.Material) {
  // The bay opposite ends just under its pipes, so its blocks and runs are kept shorter.
  const [margin, long] = wall.out > 0 ? [.032, .085] : [.025, .05]
  const ys = pipes.map(p => p[0]), low = Math.min(...ys) - margin, high = Math.max(...ys) + .042
  const r = random(Math.round(z * 1000))
  // Offcuts, none quite plumb, split along the grain and nailed at head and foot.
  const block = box(g, [off(wall, .002 + (stand - .002) / 2), (low + high) / 2, z], [stand - .002, high - low, .042], timber)
  block.rotation.x = (r() - .5) * .07
  wire(g, [[off(wall, stand + .0004), high - .006, z + .015], [off(wall, stand + .0004), high - .024, z + .012],
    [off(wall, stand + .0004), high - .05, z + .016]], .0007, '#24170d')
  for (const y of [high - .01, low + .01])
    rod(g, [off(wall, stand - .001), y, z - .014], [off(wall, stand + .0035), y, z - .014], .0036, screw, 7)
  for (const [y, radius, tied] of pipes) {
    const x = off(wall, stand + radius)
    if (tied) {
      for (const [i, dz] of [-.007, 0, .006].entries()) {
        const turn = new T.Mesh(new T.TorusGeometry(radius + .0016, .0014, 5, 22), screw)
        turn.position.set(x, y, z + dz)
        turn.rotation.y = (i - 1) * .14
        g.add(turn)
      }
      wire(g, [[x + wall.out * (radius + .002), y, z], [x + wall.out * (radius + .014), y - .012, z + .008],
        [x + wall.out * (radius + .01), y - .028, z + .005]], .0014, screw)
      continue
    }
    const rr = radius + .0015
    // Only the half toward the lane is strapped.
    const band = new T.Mesh(new T.CylinderGeometry(rr, rr, .018, 14, 1, true, wall.out > 0 ? 0 : Math.PI, Math.PI), tin)
    band.rotation.x = Math.PI / 2
    // The cylinder's quarter turn leaves its half circle facing along x, either way.
    band.position.set(x, y, z)
    g.add(band)
    for (const s of [-1, 1]) {
      box(g, [(x + off(wall, stand + .0015)) / 2, y + s * rr, z], [radius, .0025, .018], tin)
      // Bedded a little into the block, so their faces never share a plane.
      box(g, [off(wall, stand + .0012), y + s * (rr + .006), z], [.003, .012, .018], tin)
      rod(g, [off(wall, stand + .003), y + s * (rr + .007), z], [off(wall, stand + .007), y + s * (rr + .007), z], .0038, screw, 6)
    }
  }
  // Rust washed down the wall from the block.
  waterMark(g, 'rust', [off(wall, .0012), low + .006, z + .006], .06, long, wall.out)
}

// A dead flex left stapled under the pipes, slack between its staples, with the cut end hanging.
function deadFlex(g: T.Object3D, wall: Wall, y: number, from: number, to: number, look: T.Material, staple: T.Material) {
  const r = random(204), x = off(wall, .0075), points: XYZ[] = [], stops = [from]
  while (stops[stops.length - 1] < to - .3) stops.push(stops[stops.length - 1] + .2 + r() * .14)
  stops.push(to)
  const heights = stops.map(() => y + (r() - .5) * .014)
  for (let i = 0; i < stops.length - 1; i++) {
    const drop = .006 + r() * .016
    for (let k = 0; k < 6; k++) {
      const t = k / 6
      points.push([x, T.MathUtils.lerp(heights[i], heights[i + 1], t) - 4 * drop * t * (1 - t),
        T.MathUtils.lerp(stops[i], stops[i + 1], t)])
    }
  }
  const end = heights[heights.length - 1]
  points.push([x, end, to], [x, end - .012, to + .022], [x + wall.out * .006, end - .055, to + .028])
  wire(g, points, .0042, look)
  for (const [i, z] of stops.entries())
    box(g, [off(wall, .0066), heights[i], z], [.0118, .014, .005], staple)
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
  const dull = pipePaint('#5f5e55')
  const mortar = limePlaster()
  const timber = sawnTimber(), tin = aged('#96938a'), screw = aged('#80583a')

  // West, above the brushed characters (their top is at 2.26 m): a water main and a smaller line under it.
  const main = { y: 2.49, radius: .026 }, small = { y: 2.4, radius: .015 }
  const x = off(west, stand + main.radius)
  // The first block stands clear of the insulator block beside it.
  const blocks = [4.855, 5.3, 5.8]
  const mainY = run(g, west, main.y, main.radius, 4.64, 6.04, blocks, .006, painted, mortar)
  const smallY = run(g, west, small.y, small.radius, 4.69, 5.97, blocks, .005, primer, mortar)
  for (const [i, z] of blocks.entries())
    fixing(g, west, z, [[main.y, main.radius], [small.y, small.radius, i === 2]], timber, tin, screw)
  flaking(g, z => [x, mainY(z), z], main.radius, 5.09, 5.27, west.out, painted, 12)
  flaking(g, z => [x, mainY(z), z], main.radius, 5.63, 5.75, west.out, painted, 19)
  flaking(g, z => [off(west, stand + small.radius), smallY(z), z], small.radius, 4.9, 5.25, west.out, primer, 27)
  const tap = mainY(4.99), leak = mainY(5.52)
  // The wheel points into the lane and a little down, to be reached from below.
  const valve = gateValve({ radius: main.radius, turn: -Math.PI / 2 - .45, wheel: '#8c2a1e', dry: true, seed: 71 })
  valve.position.set(x, tap, 4.99)
  g.add(valve)
  coupling(g, [x, leak, 5.52], 'z', main.radius, aged('#66503a'))
  weep(g, x, leak, 5.52, main.radius)
  // Where the drip lands on the smaller line it has furred it with lime and turned the paint green.
  const splash = smallY(5.5), furred = off(west, stand + small.radius), r = random(96)
  const salt = limePlaster('#b9b59c'), green = limePlaster('#66745a'), grain = new T.SphereGeometry(1, 8, 6)
  for (let i = 0; i < 34; i++) {
    const a = (r() - .35) * 1.6, size = .0016 + r() ** 2 * .0032
    const bead = new T.Mesh(grain, i % 4 ? salt : green)
    bead.position.set(furred + Math.sin(a) * small.radius, splash + Math.cos(a) * small.radius, 5.499 + (r() - .5) * .05 * r())
    bead.scale.set(size, size * .5, size * 1.2)
    bead.rotation.z = -a
    g.add(bead)
  }
  // Wet, lime and green on the wall under the joint. They stop above the lettering.
  waterMark(g, 'wet', [off(west, .0016), 2.5, 5.51], .26, .22, west.out)
  waterMark(g, 'moss', [off(west, .0021), 2.47, 5.535], .12, .19, west.out)
  waterMark(g, 'lime', [off(west, .0026), 2.47, 5.505], .1, .19, west.out)
  // Years of dust and damp have left a dark band on the wall behind the lines.
  stain(g, 'smudge', [off(west, .0008), 2.44, 5.34], [1.55, .25], 'x+', '#242019', .55)
  deadFlex(g, west, 2.33, 4.74, 5.88, cableSheath('#48413a'), aged('#453629'))

  // East, on the head of the shop bay: one pipe, a conduit below it and a tin joint box with its flex.
  const pipe = { y: 2.335, radius: .022 }, conduit = { y: 2.285, radius: .009 }
  const props = [4.9, 5.44, 5.93], grey_x = off(east, stand + pipe.radius)
  const greyY = run(g, east, pipe.y, pipe.radius, 4.73, 6.06, props, .004, grey, mortar)
  run(g, east, conduit.y, conduit.radius, 4.8, 5.98, props, .006, dull, mortar)
  for (const z of props) fixing(g, east, z, [[pipe.y, pipe.radius], [conduit.y, conduit.radius]], timber, tin, screw)
  flaking(g, z => [grey_x, greyY(z), z], pipe.radius, 4.96, 5.38, east.out, grey, 33)
  flaking(g, z => [grey_x, greyY(z), z], pipe.radius, 5.76, 5.89, east.out, grey, 41)
  coupling(g, [grey_x, greyY(5.68), 5.68], 'z', pipe.radius, aged('#5e5546'))
  const joint = junctionBox(.11, .08, .036, { tone: '#6c7468', seed: 9, label: false })
  joint.position.set(off(east, .02), 2.415, 5.2)
  joint.rotation.y = east.out * Math.PI / 2
  g.add(joint)
  wire(g, [[off(east, .02), 2.45, 5.2], [off(east, .018), 2.49, 5.32], [off(east, .03), 2.475, 5.5], [off(east, .078), 2.5, 5.67]], .0055, cableSheath('#34322e'))
  stain(g, 'smudge', [off(east, .0014), 2.33, 5.3], [1.1, .24], 'x-', '#242019', .5)
  // Rust off the box's lugs and screws.
  stain(g, 'run', [off(east, .0017), 2.325, 5.19], [.07, .11], 'x-', '#5a3218', .65)

  // Slung under the pipes that run through the middle of the stretch (tunnels.ts), and clear of its lamp.
  bundle(g, insulator, 4.76, .095, 46)
  bundle(g, insulator, 5.62, .11, 57)
  settleDust(g)
}
