// The 1A fanlight. Rib pitch, sheet thickness and putty profile are inferred.
import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

const bead = .008
const halfThickness = .002

function finishes() {
  const r = random(803)
  // One strip per light. The lower rebate collects more dirt than the head.
  const film = canvasMap(1536, 256, c => {
    for (let i = 0; i < 3; i++) {
      c.save()
      c.translate(i * 512, 0)
      c.beginPath()
      c.rect(0, 0, 512, 256)
      c.clip()
      c.fillStyle = '#99b5afa0'
      c.fillRect(0, 0, 512, 256)
      for (let j = 0; j < 4; j++) {
        const reach = [16, 11, 32, 11][j]
        const stain = c.createLinearGradient(0, 0, 0, reach)
        stain.addColorStop(0, '#352d21ed')
        stain.addColorStop(.28, '#62543b70')
        stain.addColorStop(1, '#77674a00')
        c.fillStyle = stain
        c.fillRect(0, 0, 512, reach)
        c.translate(j % 2 ? 256 : 512, 0)
        c.rotate(Math.PI / 2)
      }
      for (let j = 0; j < 42; j++) {
        const x = r() * 512, y = r() * 236, length = 12 + r() ** 2 * 125
        const run = c.createLinearGradient(x, y, x, y + length)
        run.addColorStop(0, '#57462a00')
        run.addColorStop(1, '#57462a32')
        c.fillStyle = run
        c.fillRect(x, y, 1 + r() ** 3 * 5, length)
      }
      for (let j = 0; j < 5200; j++) {
        const x = r() * 512, y = 256 * (1 - r() ** 3)
        c.fillStyle = j % 3 ? '#49362652' : '#f9ecc648'
        c.beginPath()
        c.ellipse(x, y, .25 + r() ** 4, .45 + 3 * r() ** 8, 0, 0, 2 * Math.PI)
        c.fill()
      }
      c.restore()
    }
  })
  film.wrapS = film.wrapT = T.ClampToEdgeWrapping
  const glass = new T.MeshStandardMaterial({
    map: film, transparent: true, depthWrite: false, roughness: .24,
    bumpMap: film, bumpScale: .00016, vertexColors: true,
  })
  const chalk = canvasMap(256, 64, c => {
    c.fillStyle = '#998e74'
    c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 9500; i++) {
      c.fillStyle = i % 3 ? '#44372752' : '#fff7d666'
      c.fillRect(r() * 256, r() * 64, 1 + r() ** 5 * 8, 1)
    }
  })
  const putty = new T.MeshStandardMaterial({
    map: chalk, bumpMap: chalk, bumpScale: .00035, roughness: .92, side: T.DoubleSide,
  })
  return { glass, putty }
}

let materials: ReturnType<typeof finishes> | undefined

// Each face ends flush against the mitred putty. Only the near face draws,
// so looking through the sheet from either side applies the tint once.
function sheet(w: number, h: number, index: number, side: number) {
  const ribs = Math.round(w / .0085)
  const face = new T.PlaneGeometry(w, h, ribs * 8, 3)
  const { position, uv } = face.attributes
  const colors = []
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i), row = Math.round(uv.getY(i) * 3)
    const v = [0, .075, .925, 1][row]
    position.setY(i, (v - .5) * h)
    uv.setY(i, v)
    const phase = u * ribs * 2 * Math.PI
    const fade = row === 0 || row === 3 ? 0 : 1
    const depth = .00047 + .000045 * Math.sin(phase * .073 + index + v)
    const rise = (1 - Math.cos(phase)) * depth * fade
    position.setZ(i, halfThickness + rise)
    uv.setX(i, (index + (side > 0 ? u : 1 - u)) / 3)
    const shade = 1 - .17 * Math.sin(phase) ** 2 * fade
    colors.push(shade, shade, shade)
  }
  face.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  face.computeVertexNormals()
  if (side < 0) face.rotateY(Math.PI)
  return face
}

function bedding(w: number, h: number) {
  const points = [], uv = [], triangles = []
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  for (let edge = 0; edge < 4; edge++) {
    const start = points.length / 3
    for (const end of [0, 1]) {
      const [x, y] = corners[(edge + end) % 4]
      const u = end * (edge % 2 ? h : w) / .11
      for (const side of [-1, 1]) {
        points.push(x * w / 2, y * h / 2, side * halfThickness)
        points.push(x * (w / 2 + bead), y * (h / 2 + bead), side * .012)
        uv.push(u, 0, u, .5)
      }
      // Return across the thickness of the sheet inside the rebate.
      points.push(x * w / 2, y * h / 2, -halfThickness, x * w / 2, y * h / 2, halfThickness)
      uv.push(u, .5, u, .65)
    }
    for (const a of [start, start + 2, start + 4]) triangles.push(a, a + 1, a + 6, a + 6, a + 1, a + 7)
  }
  const rim = new T.BufferGeometry()
  rim.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  rim.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  rim.setIndex(triangles)
  rim.computeVertexNormals()
  return rim
}

// Clear opening in metres, centred on the original glazing plane.
export function windowGlass1A(width: number, height: number, index: number) {
  const { glass, putty } = materials ??= finishes()
  const pane = new T.Group()
  const w = width - 2 * bead, h = height - 2 * bead
  pane.add(new T.Mesh(bedding(w, h), putty))
  for (const side of [-1, 1]) pane.add(new T.Mesh(sheet(w, h, index, side), glass))
  return pane
}
