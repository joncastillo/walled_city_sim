import * as T from 'three'

// The tub faces the can's +X end. A shallow knock buckles the lower hoop
// and whitens the stretched plastic. Keep the standing rim level.
function wornTank(tank: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>) {
  const { position, normal } = tank.geometry.attributes
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const n = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const up = (y - .059) / .056, across = (z - .009) / .044
    const bend = x > .11 ? Math.max(0, 1 - up * up - across * across) : 0
    if (bend > 0) {
      const depth = .008
      position.setX(i, x - depth * bend ** 2)
      // Transform the mould's smooth normals by the same bend, including at UV seams.
      n.fromBufferAttribute(normal, i)
      const slope = 4 * depth * bend * n.x
      n.y -= slope * up / .056
      n.z -= slope * across / .044
      n.normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
    }

    // Wash residue settles along the upward-facing slopes of the recessed panels.
    const panel = y > .042 && y < .262 && Math.abs(x) < .099 && Math.abs(z) > .076
    const dirt = panel ? Math.max(0, normal.getY(i)) * (1 - y / .27) : 0
    const rub = bend * (1 - bend) * 4
    colors.setXYZ(i, 1 - .42 * dirt + .25 * rub, 1 - .32 * dirt + .65 * rub, 1 - .28 * dirt + .8 * rub)
  }
  tank.geometry.setAttribute('color', colors)
  tank.material = tank.material.clone()
  tank.material.vertexColors = true
}

// stand() supplies private geometry. The tank stands 1 mm above the slab in 1A.
export function bathCan(can: T.Object3D) {
  const tank = can.getObjectByName('Tank')
  if (tank instanceof T.Mesh) wornTank(tank)
  for (const child of can.children) {
    if (child instanceof T.Mesh && child.geometry instanceof T.PlaneGeometry && child.material instanceof T.MeshBasicMaterial)
      child.position.y = -.0005
  }
}
