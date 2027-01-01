// Inferred repair on the west main. Local z follows the pipe, +x faces the lane.
import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { limePlaster, pipePaint, settleDust } from '../../../../materials/service-finishes'

function sacking() {
  const map = canvasMap(128, 128, c => {
    const r = random(83)
    c.fillStyle = '#897655'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 4) {
      c.fillStyle = 'rgba(39,26,15,.36)'
      c.fillRect(i, 0, 1, 128)
      c.fillRect(0, i, 128, 1)
      for (let j = 0; j < 128; j += 4) {
        c.fillStyle = 'rgba(244,219,167,' + r() * .46 + ')'
        if ((i + j) % 8) c.fillRect(i + 1, j, 2, 4)
        else c.fillRect(i, j + 1, 4, 2)
      }
    }
    for (let i = 0; i < 90; i++) {
      c.fillStyle = 'rgba(46,27,12,.16)'
      c.fillRect(r() * 128, r() * 128, r() * 4, 2 + r() * 22)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .00045, roughness: .76, side: T.DoubleSide })
}

// The same folds guide the winding and the end of the strip that hangs loose.
function binding(g: T.Group, radius: number) {
  const rag = sacking(), iron = aged('#63422b')
  const surface = (a: number, z: number, lift = 0) => {
    const fold = .0015 * Math.sin(4 * a + 213 * z) + .001 * Math.cos(7 * a - 134 * z)
    const pinch = T.MathUtils.smoothstep(z, .073, .085)
    const rolled = 1 - T.MathUtils.smoothstep(z, .026, .031)
    const outer = radius + .013 + fold
    const rim = T.MathUtils.lerp(outer, radius * 1.32 + .00065, rolled)
    const reach = T.MathUtils.lerp(rim, radius + .0022, pinch) + lift
    return new T.Vector3(Math.cos(a) * reach, Math.sin(a) * reach, z)
  }
  const wrap = new T.PlaneGeometry(1, 1, 64, 24)
  const { position, uv } = wrap.attributes
  for (let i = 0; i < position.count; i++) {
    const a = uv.getX(i) * Math.PI * 2, t = uv.getY(i)
    const z = .024 + t * .061 + .0015 * Math.sin(3 * a) + .0007 * Math.sin(11 * a)
    const p = surface(a, z)
    position.setXYZ(i, p.x, p.y, p.z)
    uv.setXY(i, a * 10 / (2 * Math.PI), t * 2.5)
  }
  wrap.computeVertexNormals()
  g.add(new T.Mesh(wrap, rag))

  // One winding, with a short bent cut end facing out.
  const points = Array.from({ length: 161 }, (_, i) => {
    const t = i / 160
    return surface(t * Math.PI * 10, .032 + .03 * t + .0007 * Math.sin(t * 12), .00155)
  })
  const end = points[160]
  points.push(end.clone().add(new T.Vector3(.002, .006, .001)), end.clone().add(new T.Vector3(.009, .009, -.001)),
    end.clone().add(new T.Vector3(.011, .014, -.004)))
  g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 272, .00125, 6), iron))

  const tail = new T.PlaneGeometry(1, 1, 12, 20), r = random(187)
  const q = tail.attributes.position, tex = tail.attributes.uv
  for (let i = 0; i < q.count; i++) {
    const u = tex.getX(i), v = 1 - tex.getY(i), start = surface(0, .066 + .017 * u)
    const fold = .003 * Math.sin(u * 9 + v * 6) + .004 * Math.sin(v * 8)
    // The wet strip twists as it drops and narrows into separated threads at the hem.
    const twist = .012 * (u - .5) * Math.sin(v * 3)
    const x = start.x + .008 * Math.min(1, v * 5) + fold * v + twist
    const y = -.102 * v + (v === 1 ? r() * .004 : 0)
    q.setXYZ(i, x, y, start.z + v * (.008 - .006 * u) + .004 * Math.sin(v * 6))
    tex.setXY(i, u * .7, v * 4)
  }
  const fringe = new T.BufferGeometry(), fibres: number[] = []
  for (let i = q.count - 13; i < q.count - 1; i++) {
    const root = new T.Vector3().fromBufferAttribute(q, i)
    const next = new T.Vector3().fromBufferAttribute(q, i + 1)
    const thread = root.clone().lerp(next, .55)
    const tip = root.clone().lerp(thread, .5)
    tip.y -= .003 + r() * .011
    fibres.push(...root.toArray(), ...thread.toArray(), ...tip.toArray())
  }
  fringe.setAttribute('position', new T.Float32BufferAttribute(fibres, 3))
  fringe.setAttribute('uv', new T.Float32BufferAttribute(Array.from({ length: 12 }, () => [0, 0, .04, 0, .02, .4]).flat(), 2))
  fringe.computeVertexNormals()
  tail.computeVertexNormals()
  const soaked = rag.clone()
  soaked.color.set('#9a8973')
  soaked.roughness = .42
  g.add(new T.Mesh(tail, soaked), new T.Mesh(fringe, soaked))
}

// Mineral deposits grow in ridges along the wet channels. Keep the colour and
// relief on one surface so the thin margins cannot peel away from the crust.
function deposit(columns: number, rows: number, seed: number,
  sample: (u: number, v: number, grit: number) => { point: T.Vector3, wet: number, iron: number }) {
  const geometry = new T.PlaneGeometry(1, 1, columns, rows)
  const { position, uv } = geometry.attributes
  const colours = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const chalk = new T.Color('#d5cba9'), oxide = new T.Color('#97542a'), damp = new T.Color('#52634c')
  const r = random(seed)
  for (let i = 0; i < position.count; i++) {
    const u = 2 * uv.getX(i) - 1, v = 2 * uv.getY(i) - 1
    const grit = r()
    const { point, wet, iron } = sample(u, v, grit)
    position.setXYZ(i, point.x, point.y, point.z)
    const tint = chalk.clone().lerp(oxide, iron).lerp(damp, wet).multiplyScalar(.65 + .45 * grit)
    colours.setXYZ(i, tint.r, tint.g, tint.b)
    uv.setXY(i, u * .36, v * .36)
  }
  geometry.setAttribute('color', colours)
  geometry.computeVertexNormals()
  const finish = limePlaster('#eee8d9').clone()
  finish.vertexColors = true
  finish.bumpScale = .48
  finish.roughness = .78
  return new T.Mesh(geometry, finish)
}

const ridge = (distance: number) => 1 / (1 + distance ** 2)

function seep(g: T.Group, barrel: number) {
  const tip = new T.Vector3()
  const crust = deposit(48, 48, 80, (u, v, grit) => {
    // Stay between the rolled lips. Fall vertically below the curved underside.
    const a = u * (.94 + .12 * Math.sin(8 * v) + .06 * Math.cos(21 * v) + .06 * grit)
    const z = .019 * v + .0004 * Math.sin(9 * u) + .0002 * Math.sin(19 * u)
    const edge = (1 - u * u) * (1 - v ** 6)
    const reach = barrel + .00032 + edge * (.0012 + .0008 * grit)
    const run = ridge((v + .54) * 6) * ridge(u * 7)
    const side = ridge((v - .26) * 9) * ridge((u - .13) * 9)
    const flutes = .0012 * Math.cos(32 * v + Math.sin(a * 7)) + .0007 * Math.sin(53 * v + a * 3)
    const depth = edge * (.0023 + flutes + .001 * grit + .019 * run + .01 * side)
    const point = new T.Vector3(reach * Math.sin(a), -reach * Math.cos(a) - depth, z)
    if (point.y < tip.y) tip.copy(point)
    return { point, wet: .5 * run, iron: .8 * (1 - edge) + .15 * grit }
  })
  g.add(crust)
  const water = new T.MeshPhysicalMaterial({
    color: '#c2ddd3', roughness: .09, transparent: true, opacity: .42, depthWrite: false, clearcoat: 1,
  })
  const profile = [[0, -.007], [.0014, -.0067], [.00235, -.006], [.0028, -.005], [.0028, -.0042],
    [.0024, -.0032], [.0015, -.0019], [.00085, -.0008], [0, 0]]
  const drop = new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 24), water)
  drop.position.copy(tip)
  drop.userData.excludeFromBake = true
  g.add(drop)
  return tip
}

// The water lands off centre, then tracks around the lane side of the smaller pipe.
export function splashScale(drip: T.Vector3, x: number, height: (z: number) => number, radius: number) {
  const impact = Math.asin((drip.x - x) / radius)
  return deposit(40, 32, 96, (u, v, grit) => {
    const a = impact + .64 - 1.43 * u + .09 * Math.sin(11 * v) + .04 * grit
    const spread = .007 + .016 * ridge((a - impact) * 2.6) + .0012 * Math.sin(17 * a) + .0008 * Math.cos(29 * a)
    const z = drip.z + spread * v + .001 * Math.sin(4 * (a - impact))
    const channel = ridge(5 * v + .55 * Math.sin(7 * a))
    const edge = (1 - u ** 4) * (1 - v * v)
    const reach = radius + .00032 + edge * (.0003 + .00065 * grit + .00085 * channel + .00022 * Math.cos(24 * v + a))
    const point = new T.Vector3(x + Math.sin(a) * reach, height(z) + Math.cos(a) * reach, z)
    return { point, wet: edge * (.26 + .69 * channel), iron: .65 * (1 - edge) }
  })
}

export function boundJoint(x: number, y: number, z: number, radius: number) {
  const g = new T.Group(), barrel = radius * 1.2
  // Turn the socket and both rolled lips in one piece. Leave the bore open over the sagging pipe.
  const profile = [
    [radius + .001, -.034], [barrel, -.034], [barrel + .003, -.032], [barrel + .003, -.024],
    [barrel, -.021], [barrel, .021], [barrel + .003, .024], [barrel + .003, .032],
    [barrel, .034], [radius + .001, .034],
  ]
  const socket = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 40)
  socket.rotateX(Math.PI / 2)
  const sleeve = pipePaint('#67432e').clone()
  sleeve.roughness = .72
  const mesh = new T.Mesh(socket, sleeve)
  g.add(mesh)
  binding(g, radius)
  settleDust(g)
  const drip = seep(g, barrel)
  g.position.set(x, y, z)
  return { group: g, drip: drip.add(g.position) }
}
