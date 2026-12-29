import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Radius and height in metres. Keep the drink and the pressed wall on the same taper.
const bore = (y: number) => .027 + (y - .012) * .006 / .079
const turn = (path: number[][]) => new T.LatheGeometry(path.map(([r, y]) => new T.Vector2(r, y)), 96)

function tumbler(level: number) {
  // Recessed underside, narrow bearing ring and twelve flutes that fade below the lip.
  const path = [[0, .0016], [.021, .0016], [.023, .0003], [.024, 0], [.026, 0], [.0275, .0005], [.0287, .002]]
  const start = path.length
  for (let i = 0; i <= 14; i++) {
    const y = .004 + i * .004
    path.push([bore(y) + .0027, y])
  }
  const end = path.length
  path.push([.0352, .087], [.0355, .091], [.0353, .0919], [.0347, .09245], [.034, .0925], [.0333, .0921], [.033, .091])
  // A broken wash of tannin on the inner face, below the drinking edge.
  const mark = Math.min(.085, level + .011)
  for (const dy of [.0012, .0003, 0, -.0008]) path.push([bore(mark + dy), mark + dy])
  path.push([.027, .012], [.026, .0105], [.022, .009], [0, .009])

  const shape = turn(path), p = shape.attributes.position
  const clear = new T.Color('#b1c7bf'), edge = new T.Color('#dce9df'), stain = new T.Color('#925322')
  const colors = new T.BufferAttribute(new Float32Array(p.count * 4), 4)
  for (let i = 0; i < p.count; i++) {
    const j = i % path.length, [r, y] = path[j], a = Math.atan2(p.getX(i), p.getZ(i))
    const ridge = Math.abs(Math.sin(6 * a))
    let tint = clear, alpha = y < .009 ? .25 : .065
    if (j >= start && j < end) {
      const depth = .00155 * Math.min(1, (y - .002) / .009, (.06 - y) / .014)
      const scale = 1 - depth * ridge / r
      p.setXYZ(i, p.getX(i) * scale, y, p.getZ(i) * scale)
      alpha += depth * 120 * (1 - ridge)
    } else if (y > .09) {
      tint = edge
      alpha = y > .092 ? .6 : .28
    } else if (j === end + 8 || j === end + 9) {
      tint = stain
      alpha = .15 + .12 * Math.sin(3 * a + Math.sin(7 * a)) + .02 * Math.cos(23 * a)
    }
    colors.setXYZW(i, tint.r, tint.g, tint.b, alpha)
  }
  shape.setAttribute('color', colors)
  shape.computeVertexNormals()
  // Both ends of the lathe share one ridge. Average its split normals.
  const n = shape.attributes.normal, last = n.count - path.length
  for (let j = 0; j < path.length; j++) {
    const normal = new T.Vector3().fromBufferAttribute(n, j).add(new T.Vector3().fromBufferAttribute(n, last + j)).normalize()
    n.setXYZ(j, normal.x, normal.y, normal.z)
    n.setXYZ(last + j, normal.x, normal.y, normal.z)
  }
  const shell = new T.Mesh(shape, new T.MeshPhysicalMaterial({
    vertexColors: true, transparent: true, roughness: .085, envMapIntensity: 1.4, side: T.DoubleSide, depthWrite: false,
  }))
  shell.renderOrder = 1
  return shell
}

// Curled leaves in loose layers. Reserve space for each one before bending it.
function teaLeaves(level: number) {
  const q = random(207), parts: T.BufferGeometry[] = []
  const layer = (y: number, count: number, radius: number) => {
    const spots: T.Vector2[] = []
    for (let i = 0; i < 100 && spots.length < count; i++) {
      const a = q() * Math.PI * 2, d = Math.sqrt(q()) * radius
      const spot = new T.Vector2(Math.cos(a) * d, Math.sin(a) * d)
      if (spots.some(other => other.distanceTo(spot) < .0095)) continue
      spots.push(spot)
      const length = .0023 + q() * .0022
      const leaf = new T.SphereGeometry(1, 8, 4).scale(length, .00032, length * (.24 + q() * .2))
      const p = leaf.attributes.position
      for (let k = 0; k < p.count; k++) {
        const t = p.getX(k) / length
        p.setY(k, p.getY(k) + t * t * .00085 + p.getZ(k) * t * .23)
      }
      leaf.computeVertexNormals()
      leaf.rotateY(q() * 6.28).translate(spot.x, y, spot.y)
      parts.push(leaf)
    }
  }
  layer(.0101, 15, .018)
  if (level > .017) layer(.0122, 11, .02)
  if (level > .026) {
    layer(level * .65, 3, .019)
    layer(level - .0014, 5, .021)
  }
  const merged = mergeGeometries(parts)!
  parts.forEach(part => part.dispose())
  return new T.Mesh(merged, new T.MeshStandardMaterial({ color: '#30270b', roughness: .56 }))
}

/** Pressed tea glass standing on y = 0. Preview on the counter at ?start=salon. */
export function teaGlass(fill = .65) {
  const g = new T.Group(), level = .0095 + .078 * T.MathUtils.clamp(fill, .05, 1)
  // The meniscus climbs the bore. Leave a hair of clearance even at its highest edge.
  const top = bore(level) - .00015
  const middle = .012 + (level - .012) * .63
  const drink = turn([
    [0, .0092], [.0219, .0092], [.0258, .0107], [.02685, .012], [bore(middle) - .00015, middle],
    [top, level + .00095], [top - .00035, level + .00031], [top - .0015, level + .00008], [0, level + .00008],
  ])
  const deep = new T.Color('#361102'), pale = new T.Color('#a94c0b'), mix = new T.Color()
  const tones: number[] = [], p = drink.attributes.position
  for (let i = 0; i < p.count; i++) {
    const t = Math.min(1, (p.getY(i) - .009) / (level - .009))
    tones.push(...mix.copy(deep).lerp(pale, t * t).toArray())
  }
  drink.setAttribute('color', new T.Float32BufferAttribute(tones, 3))
  const tea = new T.MeshStandardMaterial({
    vertexColors: true, transparent: true, opacity: .91, roughness: .12, envMapIntensity: .32, depthWrite: false,
  })
  g.add(tumbler(level), new T.Mesh(drink, tea), teaLeaves(level))
  return g
}

function glaze() {
  const map = canvasMap(512, 512, c => {
    const q = random(512)
    c.fillStyle = '#eee9d9'
    c.fillRect(0, 0, 512, 512)
    c.translate(256, 256)
    // Two underglaze strokes follow the turned rim. The glass leaves a broken, off-centre stain.
    const arc = (r: number, width: number, ink: string, a = 0, span = Math.PI * 2) => {
      c.beginPath()
      c.arc(0, 0, r, a, a + span)
      c.lineWidth = width
      c.strokeStyle = ink
      c.stroke()
    }
    arc(226, 6, '#365181')
    arc(217, 1.6, '#49618b')
    c.translate(7, -4)
    for (let i = 0; i < 150; i++) {
      const angle = q() * 4.8 - .6
      arc(114 + q() * 4, .6 + q() * 3, 'rgba(128,65,15,.09)', angle, q() * .27)
    }
    for (let i = 0; i < 380; i++) {
      arc(70 + q() * 112, .45 + q(), 'rgba(110,87,55,.08)', q() * 6.28, q() * .21)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .24, bumpMap: map, bumpScale: .00004 })
}

/** Glazed saucer on y = 0. The flat well takes the glass at .004 m. */
export function saucer() {
  const g = new T.Group()
  const dish = turn([
    [0, .0019], [.032, .0019], [.034, .0015], [.035, .0002], [.0355, 0], [.037, 0], [.0376, .0003],
    [.038, .001], [.041, .002], [.049, .0054], [.0559, .0088], [.0569, .0096], [.057, .0103],
    [.0567, .0109], [.056, .0112], [.055, .0111], [.052, .0098], [.044, .0058], [.039, .0041],
    [.036, .0038], [0, .0038],
  ])
  const { position, uv } = dish.attributes
  for (let i = 0; i < position.count; i++) {
    // Sample clean glaze around the outer edge for the entire underside.
    const a = uv.getX(i) * Math.PI * 2
    if (uv.getY(i) < .6) uv.setXY(i, .5 + .475 * Math.sin(a), .5 + .475 * Math.cos(a))
    else uv.setXY(i, .5 + position.getX(i) / .12, .5 + position.getZ(i) / .12)
  }
  g.add(new T.Mesh(dish, glaze()))
  return g
}
