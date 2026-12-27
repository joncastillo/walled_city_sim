import * as T from 'three'
import { alleyBMetres, alleyWidth } from '../plan'

// Bake on a level patch enclosing the ribbon. Project by world position so
// the pit and gutter vertices share a continuous map around every bend.
export function pavement(material: T.Material) {
  const xs = alleyBMetres.map(p => p[0]), zs = alleyBMetres.map(p => p[1])
  const margin = alleyWidth / 2 + .1
  const x = Math.min(...xs) - margin, z = Math.min(...zs) - margin
  const width = Math.max(...xs) + margin - x, depth = Math.max(...zs) + margin - z
  const geometry = new T.PlaneGeometry(width, depth)
  geometry.rotateX(-Math.PI / 2).translate(x + width / 2, .012, z + depth / 2)
  const patch = new T.Mesh(geometry, material)
  patch.userData.bakeQuads = 'rows'
  function project(floor: T.Mesh) {
    const uv = geometry.attributes.uv1, p = floor.geometry.attributes.position
    const out = new T.BufferAttribute(new Float32Array(p.count * 2), 2)
    for (let i = 0; i < p.count; i++) {
      const a = (p.getX(i) - x) / width, b = (p.getZ(i) - z) / depth
      out.setXY(i, T.MathUtils.lerp(uv.getX(0), uv.getX(1), a), T.MathUtils.lerp(uv.getY(0), uv.getY(2), b))
    }
    floor.geometry.setAttribute('uv1', out)
    floor.material = patch.material
  }
  return { patch, project }
}
