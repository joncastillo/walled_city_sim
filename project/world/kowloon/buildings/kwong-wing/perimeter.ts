import * as T from 'three'
import { lot, rearWall } from './plan'
import { backEdge, northEdge, slope, southEdge } from './footprint'

// Fit the edges of the structural panels, keeping the inboard room grid,
// window reveals, stair opening and surface-light UV charts intact.
export function fitPanel(mesh: T.Mesh) {
  const p = mesh.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) + mesh.position.x, b = p.getZ(i) + mesh.position.z
    const rear = a < lot.west - .01
    const west = a < lot.west + .001
    const end = (x: number) => b < lot.north - .01 ? northEdge(x) :
      b > lot.south + .1 ? southEdge(x) : b
    let x = a, z = end(x)
    // Intersect the sloping end and rear boundaries at the corner.
    if (west) for (let j = 0; j < 3; j++) {
      x = rear ? backEdge(z) : rearWall(z)
      z = end(x)
    }
    p.setXYZ(i, x - mesh.position.x, p.getY(i), z - mesh.position.z)
  }
  mesh.geometry.computeVertexNormals()
  return mesh
}

// Move the wall fittings with their anchors. Preserve the models' local
// dimensions and the original hierarchy used for lighting and picking.
export function mountOnBack(o: T.Object3D) {
  const skew = new T.Matrix4().set(1,0,slope,rearWall(0)-lot.west, 0,1,0,0, 0,0,1,0, 0,0,0,1)
  o.updateMatrix()
  o.matrix.premultiply(skew)
  o.matrixAutoUpdate = false
  o.matrixWorldNeedsUpdate = true
}
