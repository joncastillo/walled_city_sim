import * as T from 'three'

// The portrait changes the eye line, lid clearance and surface planes. These
// corrections belong to its own clone, never to the shared expressions.
export function fitSurface(mesh: T.Mesh, geometry: T.BufferGeometry) {
  const { position, normal, uv } = geometry.attributes
  if (mesh.name.endsWith('Eyes')) {
    // Both UV islands read in the same direction across the face.
    for (let i = 0; i < uv.count; i++) {
      // Preserve a round iris through the shallower almond opening.
      uv.setX(i, uv.getX(i) - Math.sign(position.getX(i)) * .0018)
      uv.setY(i, .935 + (uv.getY(i) - .933) * .85)
    }
    return
  }
  if (!mesh.name.endsWith('Head')) return
  const blink = mesh.morphTargetDictionary?.blink
  const lid = blink !== undefined && geometry.morphTargetsRelative ? geometry.morphAttributes.position?.[blink] : null
  const previous = mesh.geometry.attributes.normal
  const v = new T.Vector3(), old = new T.Vector3()
  geometry.computeVertexNormals()
  for (let i = 0; i < normal.count; i++) {
    // Retain continuous normals across the split UV seams on the scalp and neck.
    const weight = T.MathUtils.smoothstep(position.getZ(i), -.026, -.01)
    old.fromBufferAttribute(previous, i)
    v.fromBufferAttribute(normal, i).lerp(old, weight).normalize()
    normal.setXYZ(i, v.x, v.y, v.z)
    if (lid && lid.getY(i) < 0) {
      const cover = T.MathUtils.smoothstep(-lid.getY(i), .0001, .006)
      lid.setY(i, lid.getY(i) * .876)
      lid.setZ(i, lid.getZ(i) - .0012 * cover)
    }
  }
}
