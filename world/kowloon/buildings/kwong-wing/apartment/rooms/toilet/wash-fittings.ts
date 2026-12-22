import * as T from 'three'
import { random, rod } from '../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { metal, turned } from '../../../../../../../components/household/fittings'

// Glazed porcelain and spun steel both show mineral deposits in the well.
// The latitude bands correspond to the lip, inside wall and plug recess.
const finishes = new Map<boolean, T.MeshPhongMaterial>()
function vesselFinish(steel: boolean) {
  if (finishes.has(steel)) return finishes.get(steel)!
  const map = canvasMap(512, 256, c => {
    const r = random(steel ? 89 : 52)
    const bands = c.createLinearGradient(0, 0, 0, 256)
    const shades = steel
      ? ['#554d3d','#848678','#787669','#414849','#d2d2bf','#777e79','#404340','#76776c','#3d413c']
      : ['#978262','#cdc3aa','#d3cbb9','#ada28a','#eee8d2','#b4aa94','#e4dcc6','#c9bfaa','#908978']
    shades.forEach((color, i) => bands.addColorStop(i / 8, color))
    c.fillStyle = bands
    c.fillRect(0, 0, 512, 256)
    if (steel) {
      const reflection = c.createLinearGradient(0, 0, 512, 0)
      for (const [i, a] of [0,.1,.46,.07,.18,.01,.25,.56,.16,.02,.31,.03,0].entries())
        reflection.addColorStop(i / 12, 'rgba(233,238,238,' + a + ')')
      c.fillStyle = reflection
      c.fillRect(0, 0, 512, 256)
    }
    for (let i = 0; i < 4700; i++) {
      c.fillStyle = i % 2 ? '#fefde627' : '#2b241620'
      c.fillRect(r() * 512, r() * 256, 1 + r() ** 4 * (steel ? 42 : 5), .7)
    }
    for (let i = 0; i < 40; i++) {
      const x = r() * 512, y = i < 10 ? 123 + r() * 5 : 5 + r() ** 2 * 56
      for (let j = 0; j < 24; j++) {
        c.fillStyle = i < 10 ? '#39231241' : '#945b2329'
        c.fillRect(x + (r() - .5) * 9, y + (r() - .5) * 4, 1.3, 1.5)
      }
    }
  })
  const material = new T.MeshPhongMaterial({ map, specular: '#776d5a', shininess: steel ? 29 : 44 })
  finishes.set(steel, material)
  return material
}

export function rolledBasin(g: T.Group, x: number, y: number, z: number, steel: boolean, bay: number) {
  const bowl = turned(g, 'Rolled basin and rim', [x, y, z], [
    [0, -.145], [.082, -.141], [.108, -.13], [.126, -.112], [.138, -.058],
    [.143, 0], [.164, 0], [.17, .005], [.17, .01], [.165, .014],
    [.141, .014], [.134, .011], [.13, .002], [.122, -.076], [.112, -.105],
    [.098, -.116], [.08, -.122], [.032, -.13], [.026, -.133], [0, -.133],
  ], vesselFinish(steel), 32)
  const k = steel ? 1 : .14 / .17
  bowl.scale.setScalar(k)
  const uv = bowl.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + bay / 3)
  const base = y - .133 * k
  const drain = turned(g, 'Strainer flange', [x, base, z], [
    [.031, .003], [.031, .005], [.024, .006], [.021, .003], [.021, .001], [0, .001],
  ], metal('#68685e'), 24)
  drain.scale.setScalar(k)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    const slot = turned(g, 'Waste slot', [x + .014 * k * Math.cos(a), base + .0013 * k,
      z + .014 * k * Math.sin(a)], [[.0036, 0], [0, 0]], '#27251f', 8)
    slot.scale.set(1.4 * k, 1, k)
    slot.rotation.y = -a
  }
  rod(g, [x, base + .001 * k, z], [x, base + .004 * k, z], .005 * k, metal('#948465'), 8)
}

// Brass supply taps in U17. The cast wheel, packing nut and spout fittings
// are inferred details for the domestic taps.
export function handwheel(g: T.Group, x: number, y: number, z: number, bay: number) {
  const paint = metal(['#823421', '#335952', '#67362c'][bay])
  const wheel = new T.Mesh(new T.TorusGeometry(.028, .0055, 7, 25), paint)
  const points = wheel.geometry.attributes.position
  for (let i = 0; i < points.count; i++) {
    const angle = Math.atan2(points.getY(i), points.getX(i))
    const lobes = 1 - .054 * Math.cos(angle * 5)
    points.setXY(i, points.getX(i) * lobes, points.getY(i) * lobes)
  }
  wheel.geometry.computeVertexNormals()
  wheel.rotation.x = Math.PI / 2
  wheel.position.set(x, y, z)
  wheel.name = 'Cast stopcock wheel'
  g.add(wheel)
  for (let i = 0; i < 3; i++) {
    const angle = i * Math.PI * 2 / 3
    rod(g, [x, y, z], [x + .028 * Math.cos(angle), y, z + .028 * Math.sin(angle)], .004, paint, 6)
  }
  rod(g, [x, y - .008, z], [x, y + .006, z], .011, paint)
  rod(g, [x, y + .006, z], [x, y + .01, z], .007, metal('#a58b57'), 6)
  rod(g, [x, y - .029, z], [x, y - .019, z], .015, metal('#876535'), 6)
}

export function nozzle(g: T.Group, x: number, y: number, z: number) {
  turned(g, 'Spout coupling', [x, y, z], [
    [.011, 0], [.016, 0], [.016, .006], [.017, .008], [.017, .016], [.014, .019],
  ], metal('#8e8775'), 16)
  turned(g, 'Spout throat', [x, y, z], [[0, .001], [.012, .001]], '#262723', 14)
}

// Surface-mounted branch from the wall to the underside of the pillar tap.
// Keep the stop valve above and to one side of the return from the trap.
export function coldFeed(g: T.Group, x: number, y: number, z: number) {
  const stock = metal('#676454'), brass = metal('#866839')
  const h = y - .197, back = z - .202
  rod(g, [x - .161, h, z - .25], [x - .161, h, back], .012, stock)
  rod(g, [x - .161, h, z - .25], [x - .161, h, z - .242], .028, stock, 16)
  rod(g, [x - .161, h, back], [x, h, back], .012, stock)
  rod(g, [x, h, back], [x, y - .08, back], .012, stock)
  for (const dx of [0, -.161]) {
    const join = turned(g, 'Pipe elbow', [x + dx, h, back], [
      [0, -.017], [.013, -.013], [.017, 0], [.013, .013], [0, .017],
    ], stock, 12)
    join.scale.y = 1.16
  }
  rod(g, [x, y - .106, back], [x, y - .08, back], .019, brass, 6)
  const mid = x - .086
  rod(g, [mid - .033, h, back], [mid + .033, h, back], .019, brass, 8)
  rod(g, [mid, h, back], [mid, h, back + .044], .011, brass)
  rod(g, [mid - .033, h, back + .044], [mid + .033, h, back + .044], .007, '#872f21')
}

let rose: T.Material
export function showerPlate(g: T.Group, x: number, y: number, z: number) {
  if (!rose) {
    const map = canvasMap(192, 192, c => {
      c.fillStyle = '#aaa18d'
      c.fillRect(0, 0, 192, 192)
      c.translate(96, 96)
      c.strokeStyle = '#72634c'
      for (const [radius, holes] of [[26, 9], [49, 17], [73, 25]]) {
        c.beginPath()
        c.arc(0, 0, radius + 10, 0, Math.PI * 2)
        c.stroke()
        for (let i = 0; i < holes; i++) {
          c.rotate(Math.PI * 2 / holes)
          c.fillStyle = '#cfc9b7'
          c.beginPath()
          c.arc(radius, 0, 5.5, 0, Math.PI * 2)
          c.fill()
          c.fillStyle = '#312b22'
          c.beginPath()
          c.arc(radius, 0, 3.5, 0, Math.PI * 2)
          c.fill()
        }
      }
    })
    rose = new T.MeshPhongMaterial({ map, shininess: 24 })
  }
  const face = new T.Mesh(new T.CircleGeometry(.059, 24), rose)
  face.rotation.x = Math.PI / 2
  face.name = 'Perforated spray plate'
  face.position.set(x, y - .0006, z)
  g.add(face)
  rod(g, [x, y - .004, z], [x, y, z], .007, metal('#6b624e'), 6)
}
