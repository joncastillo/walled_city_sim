import * as T from 'three'

// The six tyres share one mesh. These centres and the rib profile come from
// wheel() and running_gear() in red-lorry.py, in metres before placement.
const radius = .37
const { smoothstep } = T.MathUtils

export function dressTyres(geometry: T.BufferGeometry) {
  const { position, normal, uv } = geometry.attributes
  const colour = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const n = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i)
    const front = x > 0
    const dx = x - (front ? 1.92 : -1.45)
    const centre = front ? .815 : Math.abs(z) > .73 ? .84 : .615
    const offset = Math.abs(z) - centre
    const across = Math.abs(offset) / (front ? .1 : .095)
    const r = Math.hypot(dx, y - radius)

    // Flatten the bottom three rows of the 32-sided casing. Move the
    // groove floors with the tread so the channels stay open at the road.
    const load = 1 - smoothstep(Math.abs(dx), .073, .16)
    const flex = load * (1 - smoothstep(y, .04, .13))
    const tread = smoothstep(r, .338, .357)
    if (flex > 0) {
      const drop = flex * tread * (y - (radius - r))
      const bulge = .006 * flex * smoothstep(across, .65, .95)
      position.setY(i, Math.max(0, y - drop))
      position.setZ(i, z + Math.sign(z * offset) * bulge)
      // Keep the exported smooth sidewalls and sharp groove edges.
      n.fromBufferAttribute(normal, i)
      n.x += n.y * dx / r * flex * tread
      n.normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
    }

    // Pale road dust catches the raised ribs and the scuffed sidewall.
    // The recessed tread and the bead against the rim stay dark.
    const rib = smoothstep(r, .358, .37)
    const wall = smoothstep(r, .24, .3) * (1 - smoothstep(r, .318, .36))
    const scuff = wall * (.45 + .55 * Math.sin(13 * dx + 8 * y + z) ** 2)
    const dust = .65 * rib + scuff
    const shade = .65 + .35 * smoothstep(r, .23, .26) - .44 * tread * (1 - rib)
    colour.setXYZ(i, shade + dust, shade + .83 * dust, shade + .58 * dust)
    // The default projection spans two metres. Keep the grit fine at kerb height.
    uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 4)
  }
  geometry.setAttribute('color', colour)
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
}
