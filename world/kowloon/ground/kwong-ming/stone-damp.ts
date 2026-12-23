import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Where a stone has lain by a standpipe: a dark wet ring on the floor under it and moss on its top and foot.
let wet: T.Material | undefined, moss: T.Material | undefined
export function dampStone(g: T.Object3D, stone: T.Mesh, radius: number, seed: number) {
  const r = random(seed * 17 + 5)
  wet ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .12, map: canvasMap(128, 128, c => {
    const fade = c.createRadialGradient(64, 64, 12, 64, 64, 63)
    fade.addColorStop(0, 'rgba(12,11,8,.85)')
    fade.addColorStop(.7, 'rgba(14,13,9,.5)')
    fade.addColorStop(1, 'rgba(14,13,9,0)')
    c.fillStyle = fade
    c.fillRect(0, 0, 128, 128)
  }) })
  moss ??= new T.MeshStandardMaterial({ color: '#323b1b', roughness: 1 })
  const stain = new T.Mesh(new T.PlaneGeometry(radius * 4.2, radius * 3.4).rotateX(-Math.PI / 2), wet)
  stain.position.set(stone.position.x, .004 + seed * .0002, stone.position.z)
  g.add(stain)
  // Moss takes on the real surface: tufts sit on upward and low side vertices of the broken stone, in two patches.
  const at = stone.geometry.attributes.position, normal = stone.geometry.attributes.normal
  stone.updateMatrix()
  const patch = new T.Vector3(r() - .5, .2, r() - .5).normalize(), p = new T.Vector3(), n = new T.Vector3()
  const tufts: T.Matrix4[] = [], one = new T.Object3D()
  for (let i = 0; i < at.count; i++) {
    n.fromBufferAttribute(normal, i)
    if (n.dot(patch) < .35 && at.getY(i) > -radius * .2) continue
    p.fromBufferAttribute(at, i).applyMatrix4(stone.matrix)
    for (let k = 0; k < 6; k++) {
      one.position.set(p.x + (r() - .5) * .018, p.y + (r() - .5) * .006, p.z + (r() - .5) * .018)
      one.scale.set(.0012 + r() * .0035, .0007 + r() * .0012, .0012 + r() * .0035)
      one.updateMatrix()
      tufts.push(one.matrix.clone())
    }
  }
  const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), moss, tufts.length)
  tufts.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
  mesh.userData.live = true
  g.add(mesh)
}
