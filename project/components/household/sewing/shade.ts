// Metres in the prop frame of awning() in tools/blender/b1/sewing-furniture.py.
import * as T from 'three'

const { sin, cos, PI } = Math
const { smoothstep } = T.MathUtils

function fold(x: number, y: number, z: number) {
  // The top spans from the wall to the bamboo. Let the middle settle, with
  // diagonal pulls from the tabs. Leave both ends and the side stays fixed.
  if (z < .35) {
    const span = smoothstep(z, .035, .35)
    const slack = sin(PI * span) * smoothstep(.73 - Math.abs(x), 0, .12)
    const across = x + .06 * (1 - span) * sin(7 * x + .8)
    const pull = cos(2 * PI * across / .175)
    const sag = .018 + .009 * sin(8 * x - .4) - .007 * pull
    return [y - slack * sag, z]
  }

  // Lift the canvas over the tabs (outer radius 22 mm) and carry the
  // skirt forward of the rod. Ease back to the original reach at the hem.
  const top = smoothstep(z, .35, .398) * smoothstep(y, 1.84, 1.899)
  const front = smoothstep(z, .378, .414) * smoothstep(y, 1.8, 1.882)
  const rise = top * (.032 + .55 * (1.92 - y))

  // Turn the free corners out and lift the torn scallop.
  const drop = smoothstep(1.89 - y, 0, .105)
  const phase = 36 * x + 1.2 * sin(9 * x) + drop * .6 * sin(13 * x)
  const corner = smoothstep(Math.abs(x), .65, .73)
  const tear = 1 - smoothstep(Math.abs(x - .304), .01, .079)
  const curl = .019 * sin(phase) + .007 * sin(2 * phase + .9) + .022 * corner - .012 * tear
  const lift = .012 * corner + .008 * tear + .006 * sin(14 * x + .5) + .004 * cos(phase)
  return [y + rise + drop * lift, z + .035 * front + drop * curl]
}

// The tabs share the stripe material. Both sheets have regular columns
// (1.46 m across 96 or 192 steps), wider than any edge around a tab.
function sheetVertices(geometry: T.BufferGeometry) {
  const p = geometry.getAttribute('position')
  const index = geometry.index
  const sheet = new Uint8Array(p.count)
  for (let i = 0; i < (index?.count ?? p.count); i += 3) {
    const a = index ? index.getX(i) : i
    const b = index ? index.getX(i + 1) : i + 1
    const c = index ? index.getX(i + 2) : i + 2
    const width = Math.max(p.getX(a), p.getX(b), p.getX(c)) - Math.min(p.getX(a), p.getX(b), p.getX(c))
    if (width > .006) sheet[a] = sheet[b] = sheet[c] = 1
  }
  return sheet
}

export function drapeShade(root: T.Object3D) {
  root.traverse(mesh => {
    if (!(mesh instanceof T.Mesh) || !/^sw-(awning|khaki|cotton-binding|cotton-twine)/.test(mesh.material.name)) return
    // b1Part shares geometry. Apply the same field to the patch, its stitches
    // and the frayed binding without changing the source or the striped UVs.
    const geometry = mesh.geometry.clone()
    const p = geometry.getAttribute('position')
    const sheet = mesh.material.name.startsWith('sw-awning') ? sheetVertices(geometry) : undefined
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      if (sheet && !sheet[i]) continue
      if (mesh.material.name.startsWith('sw-cotton-twine') && Math.abs(x) > .7) continue // end lashings
      const [y, z] = fold(x, p.getY(i), p.getZ(i))
      p.setXYZ(i, x, y, z)
    }
    geometry.computeVertexNormals()
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    mesh.geometry = geometry
  })
}
