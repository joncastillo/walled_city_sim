import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Resting dough: a pale egg yellow skin, mottled, pricked and dusted with patches of dry flour.
export function doughSkin(seed: number) {
  const r = random(seed + 90)
  const map = canvasMap(512, 256, c => {
    c.fillStyle = '#dfc78c'
    c.fillRect(0, 0, 512, 256)
    const blot = (colour: string, size: number) => {
      const x = r() * 512, y = r() * 256, fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, colour)
      fade.addColorStop(1, colour.slice(0, 7) + '00')
      c.fillStyle = fade
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 260; i++) blot(i % 2 ? '#c9a96a55' : '#ecdcae66', 6 + r() * 22)
    for (let i = 0; i < 70; i++) blot('#f4eeda99', 4 + r() * 20)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 3 ? '#f7f2e2aa' : '#a8884c88'
      c.fillRect(r() * 512, r() * 256, 1.4, 1.4)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .6, roughness: .72 })
}

// A tinplate flour scoop left lying in the bed, heaped with flour. Origin on the flour; the handle runs to +Z.
export function scoop(g: T.Object3D, x: number, y: number, z: number, seed: number) {
  const r = random(seed + 91), one = new T.Group()
  const tin = new T.MeshStandardMaterial({ color: '#c9ccc2', metalness: .3, roughness: .32, emissive: '#1d1e1b', side: T.DoubleSide })
  const white = new T.MeshStandardMaterial({ color: '#e6dfca', roughness: .95 })
  const shell = new T.CylinderGeometry(.042, .048, .095, 18, 1, true, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2)
  const body = new T.Mesh(shell, tin)
  body.scale.y = -.8
  body.position.y = .036
  const back = new T.Mesh(new T.CircleGeometry(.048, 18, Math.PI, Math.PI), tin)
  back.scale.y = .8
  back.position.set(0, .036, .0475)
  const grip = new T.Mesh(new T.CylinderGeometry(.009, .011, .07, 10), tin)
  grip.rotation.x = Math.PI / 2 - .18
  grip.position.set(0, .03, .082)
  const load = new T.SphereGeometry(.036, 20, 10), at = load.attributes.position
  for (let i = 0; i < at.count; i++) at.setY(i, at.getY(i) * .5 + (r() - .5) * .004)
  load.computeVertexNormals()
  const flour = new T.Mesh(load, white)
  flour.position.set(0, .012, -.005)
  flour.scale.z = 1.2
  one.add(body, back, grip, flour)
  one.position.set(x, y, z)
  one.rotation.y = -.5
  g.add(one)
}

// Flour caught along the tops of the walls and the end rails.
export function spilt(g: T.Object3D, width: number, length: number, height: number, seed: number) {
  const r = random(seed + 92), count = 1100
  const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: '#b5a98d', roughness: 1 }), count)
  const at = new T.Object3D()
  for (let i = 0; i < count; i++) {
    const side = r() < .5 ? -1 : 1, end = r() < .4, spread = (r() - .5) * (r() < .8 ? .016 : .03)
    at.position.set(end ? (r() - .5) * width : side * (width / 2 - .013) + spread, height + (end ? .0045 : .0005), end ? side * (length / 2 - .004) + spread : (r() - .5) * (length - .05))
    at.scale.set(.001 + r() * r() * .0038, .0005, .001 + r() * r() * .0038)
    at.rotation.y = r() * 3
    at.updateMatrix()
    mesh.setMatrixAt(i, at.matrix)
  }
  mesh.userData.live = true
  g.add(mesh)
}
