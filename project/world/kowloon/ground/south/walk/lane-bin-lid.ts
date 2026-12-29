import * as T from 'three'

// Radial sections in metres, from the hem to the centre. Both faces of the
// pressing follow the ribs. The flat central pad takes the handle feet.
const crown = [
  [.184, .0145], [.178, .017], [.164, .023], [.15, .029], [.135, .033],
  [.128, .034], [.125, .035], [.123, .038], [.121, .040], [.119, .0405],
  [.117, .040], [.114, .0385], [.111, .039], [.1, .0435], [.09, .047],
  [.08, .051], [.071, .052], [.068, .053], [.066, .056], [.064, .058],
  [.062, .0585], [.060, .0575], [.058, .057], [0, .057],
]
const outside = [
  [.189, -.013], [.190, -.015], [.192, -.0155], [.194, -.014], [.1945, -.012],
  [.1935, -.010], [.192, -.009], [.191, -.007], [.191, .008], [.190, .011],
  [.188, .013], ...crown,
]
const inside = [
  [.189, -.013], [.1895, -.008], [.1895, .008], [.1885, .010], [.187, .012],
  ...crown.map(([r, y]) => [r, y - .0015]),
]

function sheet(profile: number[][], hollow: number) {
  const mesh = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 96)
  const { position, uv } = mesh.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = position.getZ(i), y = position.getY(i)
    const radius = Math.hypot(x, z)
    // Confine the knock between the stiff centre and the seat on the bin mouth.
    const dx = x - Math.cos(hollow) * .095, dz = z - Math.sin(hollow) * .095
    const fade = T.MathUtils.smoothstep(radius, .06, .09) * (1 - T.MathUtils.smoothstep(radius, .12, .16))
    position.setY(i, y - .011 * fade * Math.exp(-(dx * dx + dz * dz) / .0016))
    // Unroll the vertical skirt into the outer strip of the zinc texture.
    const scale = radius > .184 ? (.184 + (.0145 - y) * 1.1) / radius : 1
    uv.setXY(i, .5 + x * scale / .44, .5 - z * scale / .44)
  }
  mesh.computeVertexNormals()
  // Join the lighting across the texture seam and the fan at the centre.
  const normal = mesh.attributes.normal
  for (let i = 0; i < profile.length - 1; i++) {
    const end = i + 96 * profile.length
    const n = new T.Vector3().fromBufferAttribute(normal, i).add(new T.Vector3().fromBufferAttribute(normal, end)).normalize()
    for (const j of [i, end]) normal.setXYZ(j, n.x, n.y, n.z)
  }
  for (let i = profile.length - 1; i < normal.count; i += profile.length) normal.setXYZ(i, 0, 1, 0)
  return mesh
}

// A single bent strip with short flat returns under the rivet heads.
function strap() {
  const path = new T.Shape()
  path.moveTo(-.056, 0)
  path.lineTo(-.041, 0)
  path.quadraticCurveTo(-.035, 0, -.033, .006)
  path.lineTo(-.027, .026)
  path.quadraticCurveTo(-.026, .030, -.021, .030)
  path.lineTo(.021, .030)
  path.quadraticCurveTo(.026, .030, .027, .026)
  path.lineTo(.033, .006)
  path.quadraticCurveTo(.035, 0, .041, 0)
  path.lineTo(.056, 0)
  path.lineTo(.056, .002)
  path.lineTo(.041, .002)
  path.quadraticCurveTo(.0365, .002, .035, .0065)
  path.lineTo(.029, .0265)
  path.quadraticCurveTo(.0275, .032, .021, .032)
  path.lineTo(-.021, .032)
  path.quadraticCurveTo(-.0275, .032, -.029, .0265)
  path.lineTo(-.035, .0065)
  path.quadraticCurveTo(-.0365, .002, -.041, .002)
  path.lineTo(-.056, .002)
  path.closePath()
  const strip = new T.ExtrudeGeometry(path, {
    depth: .017, curveSegments: 5, bevelSegments: 2, bevelSize: .0004, bevelThickness: .0004,
  })
  // Sample the iron at the scale of the strap instead of stretching a few pixels over it.
  const uv = strip.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + .5, uv.getY(i) * 12)
  return strip.translate(0, .0575, -.0085)
}

export function binLid(hollow: number, zinc: T.Material, lining: T.Material, iron: T.Material) {
  const lid = new T.Group()
  lid.add(new T.Mesh(sheet(outside, hollow), zinc), new T.Mesh(sheet(inside, hollow), lining))
  lid.add(new T.Mesh(strap(), iron))
  const head = new T.SphereGeometry(.0045, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .55, 1)
  for (const side of [-1, 1]) {
    const rivet = new T.Mesh(head, iron)
    rivet.position.set(side * .048, .060, 0)
    lid.add(rivet)
  }
  return lid
}
