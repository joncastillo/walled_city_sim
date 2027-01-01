import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { shopFinish } from '../../../materials/shop-finish'

// The red basin in group C of the city4 pavement notes. The joinery and moulding are inferred.
// Metres, pavement at y = 0. The foot ring rests across all four upper rails.
export function basinStand(radius = .27, height = .74) {
  const g = new T.Group()
  const plastic = shopFinish('mouldplastic', .35, 0, '#c22a20', .18)
  const sides = 80
  // Radius as a fraction of bowl size, height above the rails in metres.
  const profile = [
    [0, .007], [.69, .007], [.71, .006], [.715, .0015], [.72, .0004], [.748, .0004], [.755, .002],
    [.76, .006], [.79, .009], [.81, .014], [.825, .021], [.968, .117],
    [.98, .122], [1.04, .126], [1.05, .125], [1.054, .118], [1.065, .117], [1.07, .119],
    [1.07, .13], [1.065, .134], [1.05, .136], [1.025, .136], [.97, .132],
    [.956, .129], [.945, .123], [.803, .025], [.79, .02], [.77, .016], [.73, .014], [0, .014],
  ]
  const shell = new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(radius * x, y)), sides)
  const bowl = new T.Mesh(shell, plastic)
  bowl.position.y = height
  g.add(bowl)

  // Align the water polygon with the inner wall, just inside its sloping face.
  const level = .075
  const fill = radius * T.MathUtils.mapLinear(level, .025, .123, .803, .945) - .0003
  const water = new T.Mesh(new T.CircleGeometry(fill, sides).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: '#9aa29a', roughness: .05, transparent: true, opacity: .35, depthWrite: false }))
  water.position.y = height + level
  g.add(water)
  addStand(g, radius, height)
  return g
}

function addStand(g: T.Group, radius: number, height: number) {
  const timber = shopFinish('rosewood', .72, 0, '#c8bba3', .23).clone()
  timber.vertexColors = true
  const post = .038
  const spread = (y: number) => radius * (.72 - .12 * y / height)
  const reach = (y: number) => spread(y) - post / 2 - .0004

  // Splay the frame without tilting the feet or the seat. Rail ends follow the inner faces of the posts.
  function piece(x: number, z: number, centre: number, tall: number) {
    const leg = x !== 0 && z !== 0
    const span = reach(centre)
    const width = x ? (leg ? post : .022) : 2 * span
    const depth = z ? (leg ? post : .022) : 2 * span
    const shape = new RoundedBoxGeometry(width, tall, depth, 1, .0018)
    const { position, normal, uv } = shape.attributes
    const colors: number[] = []
    const n = new T.Vector3()
    const slope = -.12 * radius / height
    const offset = .21 * x + .32 * z + centre
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i), v = position.getY(i), w = position.getZ(i)
      const y = centre + v, at = spread(y), taper = reach(y) / span
      position.setXYZ(i, x ? x * at + u : u * taper, y, z ? z * at + w : w * taper)
      const along = leg ? v : x ? w : u
      const across = leg ? u + w : v + (x ? u : w)
      // A separate projection on the cut ends keeps the grain from stretching into stripes.
      const faceAxis = Math.floor(i * 3 / position.count)
      const end = faceAxis === (leg ? 1 : x ? 2 : 0)
      if (end) uv.setXY(i, offset + (leg ? u : v) / .22, offset + (x && !leg ? u : w) / .22)
      else uv.setXY(i, offset + along / .58, offset + across / .36)

      // Transform the bevel normals with the same splay as the timber.
      n.fromBufferAttribute(normal, i)
      const edge = Math.max(Math.abs(n.x), Math.abs(n.y), Math.abs(n.z))
      if (!x) n.x /= taper
      if (!z) n.z /= taper
      n.y -= slope * ((x || u / span) * n.x + (z || w / span) * n.z)
      n.normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
      // Darkened feet and lighter rubbed arrises on the exposed edges.
      const tone = (y < .01 ? .45 : 1) * (edge < .95 ? 1.35 : 1)
      colors.push(tone, tone, tone)
    }
    shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.add(new T.Mesh(shape, timber))
  }

  for (const sign of [-1, 1]) {
    for (const other of [-1, 1]) piece(sign, other, height / 2, height)
    for (const [y, tall] of [[height - .025, .05], [height * .35, .035]]) {
      piece(sign, 0, y, tall)
      piece(0, sign, y, tall)
    }
  }
}
