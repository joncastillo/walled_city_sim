import * as T from 'three'
import type { Person } from '../../../components/characters/people'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { tone } from './road-kit'
import { squat } from './road-man-pose'

// P06: the man squatting at the kerb has busy hands. Here he is topping beans: an uncut bundle in a shallow bamboo
// tray on one side, the finished ones going into an enamel bowl, the stalks dropped on the paving.
export function sorting(body: Person, holder: T.Group) {
  const [left, right] = squat(body)
  neckTowel(body, body.model)

  const r = random(3120)
  const greens = [tone('#5c7a34', .55, 2), tone('#73903f', .55, 2), tone('#4d6b2c', .6, 2)]
  const stalk = tone('#a8ad6a', .8, 1)
  // A pod rests flat. Neighbouring pods in a handful curve the same way.
  const bean = (length: number, curve: number) => {
    const path = new T.CatmullRomCurve3([
      new T.Vector3(-length / 2, 0, 0), new T.Vector3(0, 0, curve), new T.Vector3(length / 2, 0, curve * .2),
    ])
    return podAlong(path, 12, .0055)
  }
  const shapes = [bean(.12, .012), bean(.095, -.009), bean(.11, .016)]
  const heap = (parent: T.Object3D, base: number, widths: number[]) => {
    let yaw = r() * Math.PI
    for (const [layer, width] of widths.entries()) {
      const shape = shapes[Math.floor(r() * shapes.length)]
      yaw += .55 + r() * 1.2
      const row = new T.Group()
      row.position.y = base + .0057 + layer * .0113
      row.rotation.y = yaw
      for (let i = -width; i <= width; i++) {
        const mesh = new T.Mesh(shape, greens[Math.floor(r() * 3)])
        mesh.position.set((r() - .5) * .004, 0, i * .0145 - shape.parameters.path.getPoint(.5).z / 2)
        row.add(mesh)
      }
      parent.add(row)
    }
  }
  // The enamel bowl in front of his feet: white, blue rimmed, chipped to black iron.
  const enamel = new T.MeshStandardMaterial({ roughness: .22, side: T.DoubleSide, map: canvasMap(256, 64, c => {
    const q = random(9)
    c.fillStyle = '#e4e3da'; c.fillRect(0, 0, 256, 64)
    c.fillStyle = '#2c4b7a'; c.fillRect(0, 0, 256, 4)
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 3 ? '#25211d' : '#7a4a28'; c.beginPath(); c.ellipse(q() * 256, i < 10 ? 3 : q() * 64, 1 + q() * 4, 1 + q() * 2, 0, 0, 7); c.fill() }
    for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(80,70,50,.14)'; c.fillRect(q() * 256, 30 + q() * 34, 2, 2) }
  }) })
  const bowl = new T.Mesh(new T.LatheGeometry([[0, .004], [.075, .004], [.09, 0], [.094, .008], [.122, .05], [.14, .078], [.146, .08], [.136, .074], [.116, .05], [.086, .014], [0, .012]]
    .map(([x, y]) => new T.Vector2(x, y)).reverse(), 32), enamel)
  bowl.position.set(0, .001, -.49)
  holder.add(bowl)
  heap(bowl, .014, [3, 4, 4, 5, 4, 3, 1])
  // The bamboo tray of beans still to do, plaited, with a bound rim.
  const plait = new T.MeshStandardMaterial({ roughness: .75, side: T.DoubleSide, map: canvasMap(256, 256, c => {
    c.fillStyle = '#6d5229'; c.fillRect(0, 0, 256, 256)
    const q = random(44)
    for (let y = 0; y < 256; y += 10) for (let x = 0; x < 256; x += 20) {
      c.fillStyle = ['#b9975a', '#a98646', '#c5a466'][Math.floor(q() * 3)]
      c.fillRect(x + (y / 10 % 2) * 10, y + 1, 17, 8)
    }
  }) })
  const tray = new T.Group()
  const dish = new T.Mesh(new T.LatheGeometry([[0, .006], [.15, .006], [.182, .038]].map(([x, y]) => new T.Vector2(x, y)), 36), plait)
  const rim = new T.Mesh(new T.TorusGeometry(.19, .011, 8, 40).rotateX(Math.PI / 2), tone('#8a6a36', .7, 2))
  rim.position.y = .047
  tray.add(dish, rim)
  heap(tray, .006, [8, 8, 8, 7, 6, 4, 2])
  tray.position.set(-.425, -.005, -.22)
  holder.add(tray)
  // Leave the toe space and the bowl clear. Discarded ends lie to his right.
  const scraps: T.Vector3[] = []
  for (let i = 0; i < 90 && scraps.length < 28; i++) {
    const point = new T.Vector3(.225 + r() * .19, .005, -.32 - r() * .22)
    if (scraps.some(other => point.distanceTo(other) < .032)) continue
    scraps.push(point)
    const end = new T.Mesh(new T.CylinderGeometry(.002, .0045, .016 + r() * .012, 6).rotateZ(Math.PI / 2), i % 3 ? stalk : greens[0])
    end.position.copy(point)
    end.rotation.y = r() * 7
    holder.add(end)
  }
  // Fit one pod through both pinches in model space. The whole gesture
  // follows the torso as he breathes, without stretching one end away.
  const axis = right.clone().sub(left).normalize()
  const middle = left.clone().lerp(right, .5)
  middle.z -= .008
  const path = new T.CatmullRomCurve3([
    left.clone().addScaledVector(axis, -.024).add(new T.Vector3(0, -.005, .004)),
    left, middle, right, right.clone().addScaledVector(axis, .015),
  ])
  const held = new T.Mesh(podAlong(path, 24, .0046), greens[1])
  body.model.add(held)
  body.bones.torso.attach(held)
}

function podAlong(path: T.CatmullRomCurve3, steps: number, thickness: number) {
  const pod = new T.TubeGeometry(path, steps, thickness, 8)
  const points = pod.attributes.position
  const centre = new T.Vector3(), point = new T.Vector3()
  for (let ring = 0; ring <= steps; ring++) {
    const t = ring / steps
    path.getPointAt(t, centre)
    const taper = T.MathUtils.smoothstep(Math.min(t, 1 - t), 0, .1)
    const radius = taper * (.95 + .05 * Math.cos(12 * Math.PI * t))
    for (let j = 0; j <= 8; j++) {
      const i = ring * 9 + j
      point.fromBufferAttribute(points, i).sub(centre).multiplyScalar(radius).add(centre)
      points.setXYZ(i, point.x, point.y, point.z)
    }
  }
  pod.computeVertexNormals()
  return pod
}

// A labourer's sweat towel: round the back of the neck, both ends lying on the chest. It follows the singlet, so the
// chest is measured on the posed figure.
function neckTowel(body: Person, holder: T.Group) {
  holder.updateMatrixWorld(true)
  const bones = body.bones
  const local = (bone: T.Object3D) => holder.worldToLocal(bone.getWorldPosition(new T.Vector3()))
  const neck = local(bones.neck)
  const points: T.Vector3[] = [], p = new T.Vector3()
  holder.traverse(part => {
    if (!(part instanceof T.SkinnedMesh) || !part.name.endsWith('Top')) return
    part.skeleton.update()
    for (let i = 0; i < part.geometry.attributes.position.count; i++) points.push(part.getVertexPosition(i, p).clone())
  })
  // The frontmost point of the shirt near a given height and side.
  const front = (x: number, y: number) => points.reduce((z, q) => Math.abs(q.x - x) < .028 && Math.abs(q.y - y) < .028 ? Math.min(z, q.z) : z, neck.z)
  const drop = (side: number, down: number) => {
    const x = side * (.052 + down * .1), y = neck.y - .025 - down
    return new T.Vector3(x, y, front(x, y) - .012)
  }
  const path = new T.CatmullRomCurve3([
    drop(-1, .2), drop(-1, .12), drop(-1, .05),
    new T.Vector3(-.076, neck.y + .012, neck.z - .035),
    new T.Vector3(-.05, neck.y + .038, neck.z + .046), new T.Vector3(0, neck.y + .044, neck.z + .066), new T.Vector3(.05, neck.y + .038, neck.z + .046),
    new T.Vector3(.076, neck.y + .012, neck.z - .035),
    drop(1, .05), drop(1, .11), drop(1, .16),
  ])
  const long = 70, wide = 6, position: number[] = [], uv: number[] = [], index: number[] = []
  const at = new T.Vector3(), way = new T.Vector3(), across = new T.Vector3(), out = new T.Vector3()
  for (let j = 0; j <= long; j++) {
    const t = j / long
    path.getPointAt(t, at); path.getTangentAt(t, way)
    // The cloth lies flat on the body: its width runs square to the path and to the way out from the neck.
    out.set(at.x - neck.x, 0, at.z - neck.z).normalize()
    across.crossVectors(way, out).normalize()
    for (let i = 0; i <= wide; i++) {
      const u = i / wide - .5, fold = Math.sin(u * 12 + t * 7) * .0045
      position.push(at.x + across.x * u * .085 + out.x * fold, at.y + across.y * u * .085, at.z + across.z * u * .085 + out.z * fold)
      uv.push(i / wide, t)
      if (i && j) {
        const k = j * (wide + 1) + i
        index.push(k - wide - 2, k - 1, k, k - wide - 2, k, k - wide - 1)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const towel = new T.Mesh(geometry, new T.MeshStandardMaterial({ roughness: .97, side: T.DoubleSide, map: canvasMap(128, 1024, c => {
    const q = random(12)
    c.fillStyle = '#d9d5c6'; c.fillRect(0, 0, 128, 1024)
    for (const y of [34, 58, 948, 972]) { c.fillStyle = '#2f5f86'; c.fillRect(0, y, 128, 13) }
    // Terry loops, and the grey of a morning's sweat where it lies on the neck.
    for (let i = 0; i < 9000; i++) { c.fillStyle = q() < .5 ? 'rgba(255,255,250,.3)' : 'rgba(80,74,58,.18)'; c.fillRect(q() * 128, q() * 1024, 2, 2) }
    const sweat = c.createLinearGradient(0, 300, 0, 724)
    sweat.addColorStop(0, 'rgba(116,100,66,0)'); sweat.addColorStop(.5, 'rgba(116,100,66,.3)'); sweat.addColorStop(1, 'rgba(116,100,66,0)')
    c.fillStyle = sweat; c.fillRect(0, 300, 128, 424)
  }) }))
  holder.add(towel)
  holder.updateMatrixWorld(true)
  bones.torso.attach(towel)
}
