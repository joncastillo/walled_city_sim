import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Split cane crossing over and under in alternate rows. The same relief drives the fine highlights.
function weave(seed: number) {
  const r = random(seed)
  return canvasMap(1024, 256, c => {
    c.fillStyle = '#695643'
    c.fillRect(0, 0, 1024, 256)
    for (let row = 0; row < 32; row++) {
      for (let col = 0; col < 128; col++) {
        c.save()
        c.translate(col * 8 + 4, row * 8 + 4)
        if ((row + col) % 2) c.rotate(Math.PI / 2)
        const shade = 202 + Math.floor(r() * 47)
        c.fillStyle = `rgb(${shade},${shade - 4},${shade - 12})`
        c.fillRect(-4, -3.5, 8, 7)
        c.fillStyle = '#fff9e565'
        c.fillRect(-4, -2.6, 8, 1)
        c.fillStyle = '#53301545'
        c.fillRect(-4, 1 + r(), 8, .7)
        c.restore()
      }
    }
  })
}

// Striped dome on the low box at the right of study-5.jpg. The cane work is inferred.
// Metres, rim on y 0. One continuous skin so the ribs die into the bindings without crossing.
export function foodCover(radius = .2, high = .17, seed = 4) {
  const g = new T.Group(), r = random(seed)
  const ribs = Array.from({ length: 36 }, (_, i) => ({
    angle: i * Math.PI / 18 + (r() - .5) * .022,
    color: new T.Color(i % 3 === 0 ? '#e1d8c1' : '#bd935d').multiplyScalar(.82 + r() * .27),
  }))
  const cane = new T.Color('#b48b55'), binding = new T.Color('#967045'), pale = new T.Color('#d4c6a6')
  const positions: number[] = [], colors: number[] = [], uv: number[] = [], indices: number[] = []
  const stride = ribs.length * 5 + 1
  // Follow the profile so the weave does not stretch across the nearly horizontal crown.
  let lastWidth = .947, lastY = .044, distance = 0
  // Start and end each sector in the valley between two raised strips.
  const ring = (width: number, y: number, tone: T.Color, relief = 0, shade = 1) => {
    distance += Math.hypot((width - lastWidth) * radius, (y - lastY) * high)
    lastWidth = width
    lastY = y
    const start = positions.length / 3
    for (let j = 0; j < stride; j++) {
      const i = Math.floor(j / 5) % ribs.length, k = j % 5
      const rib = ribs[i], h = [0, 0, .9, 1, 0][k]
      const a = rib.angle + [-.087, -.035, -.019, .019, .035][k]
      const lift = relief * h
      const rad = radius * width * (1 + .018 * lift)
      positions.push(rad * Math.cos(a), high * y, rad * Math.sin(a))
      const color = tone.clone().lerp(rib.color, lift).multiplyScalar(shade)
      colors.push(color.r, color.g, color.b)
      uv.push((j - k + [0, 1.5, 2, 3, 3.5][k]) / (stride - 1), distance)
      if (start && j) {
        const b = start + j, a = b - stride
        indices.push(a - 1, b - 1, a, a, b - 1, b)
      }
    }
  }

  // Rolled lower edge, darkened where it rests on the wood.
  ring(.947, .044, binding, 0, .6)
  ring(.956, .009, binding, 0, .68)
  ring(.978, 0, binding, 0, .74)
  ring(.997, .014, binding)
  ring(1, .048, binding)
  ring(.985, .072, binding)
  // Two raised courses around the dome. Fade the ribs as the circumference narrows.
  for (let step = 0; step <= 24; step++) {
    const t = .08 + step * .056
    const width = .967 * Math.cos(t), y = .94 * Math.sin(t)
    if (step === 8 || step === 17) {
      const band = step === 8 ? binding : pale
      ring(width + .01, y - .016, band, 0, .78)
      ring(width + .026, y, band)
      ring(width + .013, y + .014, band)
    } else {
      ring(width, y, cane, Math.min(1, width * 2.6), .82 + .18 * y)
    }
  }
  // Gather the ends under a small bound crown.
  ring(.12, .936, binding, 0, .75)
  ring(.114, .967, binding)
  ring(.086, .989, cane)
  ring(.045, .998, cane)
  const tip = positions.length / 3
  positions.push(0, high, 0)
  colors.push(cane.r, cane.g, cane.b)
  const length = distance + lastWidth * radius
  for (let i = 1; i < uv.length; i += 2) uv[i] /= length
  uv.push(.5, 1)
  for (let i = tip - stride; i < tip - 1; i++) indices.push(i, tip, i + 1)

  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  mesh.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  mesh.setIndex(indices)
  mesh.computeVertexNormals()
  // The two ends of a UV row share a position and should catch the same light.
  const normals = mesh.getAttribute('normal'), n = new T.Vector3()
  for (let i = 0; i < tip; i += stride) {
    const end = i + stride - 1
    n.fromBufferAttribute(normals, i).add(new T.Vector3().fromBufferAttribute(normals, end)).normalize()
    normals.setXYZ(i, n.x, n.y, n.z)
    normals.setXYZ(end, n.x, n.y, n.z)
  }
  const map = weave(seed)
  g.add(new T.Mesh(mesh, new T.MeshStandardMaterial({
    vertexColors: true, map, bumpMap: map, bumpScale: .00065, roughness: .76, side: T.DoubleSide,
  })))
  return g
}
