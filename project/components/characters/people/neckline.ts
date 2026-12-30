import * as T from 'three'
import necklines from './necklines.json'

// The shirt and neck are open surfaces. Even a good portrait can leave
// daylight between them when the chin lifts. Join their actual boundary
// edges with a narrow strip. The shirt end follows the shirt weights,
// the neck end follows the head, including after a close-up has loaded.
// tools/faces/necklines.py records negative indices for shirt vertices.
type Ring = { head: number, shirt: number, triangles: number[][] }
export function neckline(head: T.Mesh) {
  if (!(head instanceof T.SkinnedMesh) || !head.parent) return
  const name = head.name.slice(0, -4)
  const ring = (necklines as Record<string, Ring>)[name]
  const shirt = head.parent.getObjectByName(name + 'Top')
  if (!ring || !(shirt instanceof T.SkinnedMesh) || ring.head !== head.geometry.attributes.position.count ||
      ring.shirt !== shirt.geometry.attributes.position.count) return

  const skin = head.material as T.MeshPhysicalMaterial
  const finish = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: skin.roughness })
  const geometry = new T.BufferGeometry()
  geometry.userData.live = true
  const size = ring.triangles.length * 3
  const points = new T.BufferAttribute(new Float32Array(size * 3), 3)
  const normal = new T.BufferAttribute(new Float32Array(size * 3), 3)
  const uv = new T.BufferAttribute(new Float32Array(size * 2), 2)
  const joints = new T.BufferAttribute(new Uint16Array(size * 4), 4)
  const weights = new T.BufferAttribute(new Float32Array(size * 4), 4)
  geometry.setAttribute('position', points).setAttribute('normal', normal).setAttribute('uv', uv)
  geometry.setAttribute('skinIndex', joints).setAttribute('skinWeight', weights)
  const seam = new T.SkinnedMesh(geometry, finish)
  seam.name = name + 'Neckline'
  seam.bind(head.skeleton, head.bindMatrix)
  seam.frustumCulled = false
  head.parent.add(seam)

  const cloth = shirt.geometry.attributes
  let ready = false
  function fit() {
    finish.color.copy(skin.color)
    finish.emissive.copy(skin.emissive)
    finish.emissiveMap = skin.emissiveMap
    finish.map = skin.map
    finish.needsUpdate = true
    const neck = head.geometry.attributes
    let offset = 0
    for (const triangle of ring.triangles) {
      const edge = triangle.find(index => index >= 0)!
      for (const index of triangle) {
        const attr = index < 0 ? cloth : neck
        const source = index < 0 ? ~index : index
        const shade = index < 0 ? edge : source
        const p = attr.position
        if (index >= 0 || !ready) points.setXYZ(offset, p.getX(source), p.getY(source), p.getZ(source))
        if (!ready) {
          const ids = attr.skinIndex, blend = attr.skinWeight
          joints.setXYZW(offset, ids.getX(source), ids.getY(source), ids.getZ(source), ids.getW(source))
          weights.setXYZW(offset, blend.getX(source), blend.getY(source), blend.getZ(source), blend.getW(source))
        }
        uv.setXY(offset, neck.uv.getX(shade), neck.uv.getY(shade))
        normal.setXYZ(offset, neck.normal.getX(shade), neck.normal.getY(shade), neck.normal.getZ(shade))
        offset++
      }
    }
    points.needsUpdate = uv.needsUpdate = normal.needsUpdate = true
    ready = true
  }
  fit()
  return fit
}
