import * as T from 'three'
import type { Person } from '../../../components/characters/people'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { tone } from './road-kit'

// P06: the man squatting at the kerb has busy hands. Here he is topping beans: an uncut bundle in a shallow bamboo
// tray on one side, the finished ones going into an enamel bowl, the stalks dropped on the paving.
export function sorting(body: Person, holder: T.Group) {
  const bones = body.bones
  // Forearms rest toward the knees and the hands come together over the bowl.
  for (const side of ['L', 'R'] as const) {
    const s = side === 'L' ? 1 : -1
    bones[`arm${side}`].rotation.set(.66, 0, .1 * s)
    bones[`elbow${side}`].rotation.set(.98, 0, 0)
    bones[`hand${side}`].rotation.set(-.2, s * .5, s * .15)
    body.close(side, .5)
  }
  bones.torso.rotation.x = -.36
  bones.neck.rotation.x = -.14; bones.head.rotation.x = -.2

  neckTowel(body, holder)

  const r = random(3120)
  const greens = [tone('#5c7a34', .55, 2), tone('#73903f', .55, 2), tone('#4d6b2c', .6, 2)]
  const stalk = tone('#a8ad6a', .8, 1)
  // A string bean: a slightly curved tapering pod.
  const bean = (length: number, curve: number) => {
    const path = new T.CatmullRomCurve3([new T.Vector3(-length / 2, 0, 0), new T.Vector3(0, 0, curve), new T.Vector3(length / 2, 0, curve * .2)])
    const geometry = new T.TubeGeometry(path, 8, .0055, 6)
    const at = geometry.attributes.position, p = new T.Vector3(), c = new T.Vector3()
    for (let i = 0; i < at.count; i++) {
      const t = Math.floor(i / 7) / 8
      path.getPointAt(Math.min(1, t), c)
      p.fromBufferAttribute(at, i).sub(c).multiplyScalar(.25 + .75 * Math.sin(Math.PI * (.08 + t * .84))).add(c)
      at.setXYZ(i, p.x, p.y, p.z)
    }
    return geometry
  }
  const shapes = [bean(.12, .012), bean(.095, -.009), bean(.11, .02)]
  const lay = (parent: T.Object3D, x: number, y: number, z: number, yaw: number, material = greens[Math.floor(r() * 3)]) => {
    const mesh = new T.Mesh(shapes[Math.floor(r() * 3)], material)
    mesh.position.set(x, y, z)
    mesh.rotation.set((r() - .5) * .2, yaw, (r() - .5) * .3, 'YXZ')
    parent.add(mesh)
    return mesh
  }
  const heap = (parent: T.Object3D, x: number, z: number, radius: number, base: number, high: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const a = r() * 7, far = Math.sqrt(r()) * radius
      lay(parent, x + Math.cos(a) * far, base + high * (1 - far / radius) * r() + .006, z + Math.sin(a) * far, r() * 7)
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
  bowl.position.set(0, 0, -.44)
  holder.add(bowl)
  heap(holder, 0, -.44, .1, .018, .04, 70)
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
  const dish = new T.Mesh(new T.LatheGeometry([[0, .006], [.15, .006], [.19, .045]].map(([x, y]) => new T.Vector2(x, y)), 36), plait)
  const rim = new T.Mesh(new T.TorusGeometry(.19, .011, 8, 40).rotateX(Math.PI / 2), tone('#8a6a36', .7, 2))
  rim.position.y = .047
  tray.add(dish, rim)
  heap(tray, 0, 0, .15, .012, .06, 130)
  tray.position.set(-.37, 0, -.22)
  holder.add(tray)
  // Topped ends and dropped beans on the paving.
  for (let i = 0; i < 46; i++) {
    const end = new T.Mesh(new T.CylinderGeometry(.002, .0045, .016 + r() * .012, 5).rotateZ(Math.PI / 2), i % 3 ? stalk : greens[0])
    end.position.set(.16 + (r() - .5) * .3, .005, -.4 + (r() - .5) * .34)
    end.rotation.y = r() * 7
    holder.add(end)
  }
  for (let i = 0; i < 7; i++) lay(holder, (r() - .5) * .5, .006, -.55 + r() * .2, r() * 7)
  // One bean between the two hands, and a few more bunched in the left.
  holder.updateMatrixWorld(true)
  const left = bones.gripL.getWorldPosition(new T.Vector3()), right = bones.gripR.getWorldPosition(new T.Vector3())
  holder.worldToLocal(left); holder.worldToLocal(right)
  const held = (from: T.Vector3, to: T.Vector3, parent: T.Object3D, lift: number) => {
    const mesh = lay(holder, (from.x + to.x) / 2, (from.y + to.y) / 2 + lift, (from.z + to.z) / 2, 0, greens[1])
    mesh.rotation.set(0, Math.atan2(from.z - to.z, to.x - from.x), 0)
    mesh.scale.set(Math.max(.9, from.distanceTo(to) / .11 * 1.15), 1, 1)
    holder.updateMatrixWorld(true)
    parent.attach(mesh)
  }
  held(left, right, bones.gripR, -.012)
  for (let i = 0; i < 3; i++) held(left.clone().add(new T.Vector3(-.05, -.02 - i * .006, .02 * i - .02)), left.clone().add(new T.Vector3(.05, .012 - i * .006, .012 * i - .02)), bones.gripL, -.012)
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
