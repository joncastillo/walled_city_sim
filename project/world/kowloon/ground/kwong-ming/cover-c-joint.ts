// Inferred repair on the west main. Local z follows the pipe, +x faces the lane.
import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { limePlaster, pipePaint } from '../../../../materials/service-finishes'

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

// A continuous ridge of scale. The longest tooth and its bead share one tip.
function seep(g: T.Group, barrel: number) {
  const crust = new T.PlaneGeometry(1, 1, 28, 24), r = random(80)
  const { position, uv } = crust.attributes
  const tip = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i) * 2 - 1, v = uv.getY(i) * 2 - 1
    const a = u * (.72 + .17 * Math.sin(5 * v + 1) + .06 * Math.sin(13 * v) + .08 * r())
    const z = .018 * v + .0014 * Math.sin(9 * u) + .0006 * Math.sin(17 * u)
    const edge = (1 - u * u) * (1 - v * v)
    const tooth = (centre: number) => Math.exp(-115 * Math.abs(u) ** 1.6 - 260 * (v - centre) ** 2)
    const reach = barrel + .00055 + edge * (.002 + .003 * r() + .033 * tooth(-2 / 3) + .008 * tooth(.25))
    const x = reach * Math.sin(a), y = -reach * Math.cos(a)
    position.setXYZ(i, x, y, z)
    if (y < tip.y) tip.set(x, y, z)
  }
  crust.computeVertexNormals()
  g.add(new T.Mesh(crust, limePlaster('#b9b59c')))
  const water = new T.MeshStandardMaterial({ color: '#adc7be', roughness: .06, transparent: true, opacity: .72 })
  const profile = [[0, -.009], [.002, -.0085], [.0033, -.007], [.0036, -.005], [.003, -.0035], [.0013, -.001], [0, 0]]
  const drop = new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 14), water)
  drop.position.copy(tip)
  drop.userData.excludeFromBake = true
  g.add(drop)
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
  g.add(new T.Mesh(socket, pipePaint('#745039')))
  binding(g, radius)
  seep(g, barrel)
  g.position.set(x, y, z)
  return g
}
