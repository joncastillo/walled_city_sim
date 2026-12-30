import * as T from 'three'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { cotton } from '../bedding'

// Keep the check scale of the household cotton. Bind the cut edges and
// darken the short end unevenly where it has been dipped in the bath.
function towelCotton() {
  const cloth = cotton('checks').clone()
  const checks = cloth.map!.image as HTMLCanvasElement
  cloth.map = canvasMap(384, 576, c => {
    c.drawImage(checks, 0, 0, checks.width * 240 / 512, checks.height * 360 / 512, 0, 0, 384, 576)
    c.strokeStyle = '#dcc9a0bc'
    c.lineWidth = 16
    c.strokeRect(0, 0, 384, 576)
    c.strokeStyle = '#73483d99'
    c.lineWidth = 2
    c.strokeRect(9, 16, 366, 544)
    c.setLineDash([4, 3])
    c.strokeStyle = '#ffefcc'
    c.strokeRect(10, 17, 364, 542)
    for (let x = 0; x < 384; x++) {
      const end = 94 + 14 * Math.sin(x * .042) + 6 * Math.sin(x * .13)
      const wet = c.createLinearGradient(0, 0, 0, end)
      wet.addColorStop(0, '#38252182')
      wet.addColorStop(.74, '#42282457')
      wet.addColorStop(1, '#42282400')
      c.fillStyle = wet
      c.fillRect(x, 0, 1, end)
    }
  })
  if (cloth.bumpMap) cloth.bumpMap = cloth.map
  return cloth
}

const across = 48
const stride = across + 1

// The first surface faces the tub. Add thickness away from the rim and
// join the two skins around the perimeter, with extra cloth at the hems.
function bindEdges(sheet: T.PlaneGeometry, down: number) {
  sheet.computeVertexNormals()
  const { position, normal, uv } = sheet.attributes
  const count = position.count
  const points = Array.from(position.array)
  const coords = Array.from(uv.array)
  const faces: number[] = []
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / stride), col = i % stride
    const hem = row <= 1 || row >= down - 1 || col === 0 || col === across
    const p = new T.Vector3().fromBufferAttribute(position, i)
    p.addScaledVector(new T.Vector3().fromBufferAttribute(normal, i), hem ? .0028 : .0016)
    points.push(p.x, p.y, p.z)
    coords.push(uv.getX(i), uv.getY(i))
  }
  const index = sheet.index!
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2)
    faces.push(c, b, a, a + count, b + count, c + count)
  }
  function edge(a: number, b: number) {
    faces.push(a, b, b + count, a, b + count, a + count)
  }
  for (let i = 0; i < across; i++) {
    edge(i + 1, i)
    edge(down * stride + i, down * stride + i + 1)
  }
  for (let i = 0; i < down * stride; i += stride) {
    edge(i, i + stride)
    edge(i + across + stride, i + across)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(coords, 2))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  return geo
}

export function towel() {
  // Estimated radius, height and slack from the free hem over the rolled lip.
  const rows = [
    [.351, .145, 1], [.352, .152, 1], [.351, .154, .99], [.35, .165, .97],
    [.349, .209, .8], [.352, .254, .55], [.364, .283, .25], [.365, .299, .18],
    [.363, .305, .12], [.358, .309, .08], [.35, .3095, .08], [.337, .309, .08],
    [.329, .308, .1], [.325, .304, .12], [.322, .295, .2], [.315, .27, .4],
    [.304, .231, .55], [.301, .224, .6], [.3, .222, .6], [.299, .215, .6],
  ]
  const down = rows.length - 1
  const sheet = new T.PlaneGeometry(1, 1, across, down)
  const { position, uv } = sheet.attributes
  const distance = [0]
  for (let j = 1; j <= down; j++) {
    distance.push(distance[j - 1] + Math.hypot(rows[j][0] - rows[j - 1][0], rows[j][1] - rows[j - 1][1]))
  }
  for (const [j, [r, y, slack]] of rows.entries()) {
    for (let k = 0; k <= across; k++) {
      const u = k / across, a = (u - .5) * .53 - .43
      const fold = Math.cos(21 * u + slack + Math.sin(8 * u)) + .4 * Math.sin(39 * u)
      const radius = r + .007 * slack * fold
      const height = y + slack ** 2 * (.019 * (u - .5) + .003 * fold)
      position.setXYZ(j * stride + k, Math.sin(a) * radius, height, -Math.cos(a) * radius)
      uv.setXY(j * stride + k, u, distance[j] / distance[down])
    }
  }
  const mesh = new T.Mesh(bindEdges(sheet, down), towelCotton())
  mesh.name = 'Checked bath towel'
  return mesh
}
