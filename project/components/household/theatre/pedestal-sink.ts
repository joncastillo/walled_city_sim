// Operating room pedestal sink. Metres from the floor, with the wall at z = 0.
import * as T from 'three'
import { brass } from '../../../materials/brass'
import { age, flat, material, Parts, texture, type XYZ } from '../../props/parts'
import { dull, porcelain, rubber, steel } from './finishes'

const deck = .834
const centre = .235
const sides = 64

// One casting from the neck of the pedestal over the rolled lip to the waste.
// Each row gives height, half width, back, front and the superellipse exponent.
function basin(p: Parts) {
  const rows = [
    [.645, .095, .14, .33, 2],
    [.65, .139, .12, .35, 2.5],
    [.672, .19, .091, .378, 3],
    [.734, .245, .052, .418, 3.5],
    [.792, .274, .008, .439, 5],
    [.817, .28, .001, .445, 7],
    [.828, .278, .002, .443, 8],
    [deck, .27, .004, .435, 9],
    [deck, .25, .092, .411, 4],
    [.829, .24, .1, .402, 4],
    [.811, .233, .107, .395, 3.8],
    [.753, .211, .12, .375, 3.5],
    [.713, .176, .127, .35, 3],
    [.697, .14, .14, .33, 2.5],
    [.686, .044, .191, .279, 2],
    [.685, .029, .206, .264, 2],
  ]
  const points: number[] = [], uv: number[] = [], indices: number[] = []
  for (const [j, [y, width, back, front, n]] of rows.entries()) {
    for (let i = 0; i <= sides; i++) {
      const a = i * 2 * Math.PI / sides, x = Math.sin(a), z = Math.cos(a)
      const scale = (Math.abs(x) ** n + Math.abs(z) ** n) ** (-1 / n)
      points.push(width * x * scale, y, (back + front + (front - back) * z * scale) / 2)
      uv.push(i / sides, j / (rows.length - 1))
      if (j && i) {
        const d = j * (sides + 1) + i, b = d - sides - 1
        indices.push(b - 1, b, d - 1, d - 1, b, d)
      }
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  const normals = shape.attributes.normal
  for (let i = 0; i < normals.count; i += sides + 1) {
    const v = new T.Vector3().fromBufferAttribute(normals, i)
    v.add(new T.Vector3().fromBufferAttribute(normals, i + sides)).normalize()
    normals.setXYZ(i, v.x, v.y, v.z)
    normals.setXYZ(i + sides, v.x, v.y, v.z)
  }
  p.add(porcelain(), shape)
  p.turned(dull(), [[.029, .685], [.027, .687], [.019, .687], [.016, .684], [.016, .666]], [0, 0, centre], sides)
  p.add(rubber(), new T.CircleGeometry(.016, sides).rotateX(-Math.PI / 2), [0, .666, centre])
}

// Mineral trails start under the two collars and spread along the bottom of the glaze.
function splashback() {
  return material('or-sink-glaze', () => {
    const map = texture(512, 160, 932, (c, r, w, h) => {
      c.fillStyle = '#e4e2d6'
      c.fillRect(0, 0, w, h)
      age(c, r, w, h, .4)
      for (const tap of [-.15, .15]) {
        for (let i = 0; i < 24; i++) {
          let x = (.5 + tap / .52) * w + r() * 34 - 17
          const end = 108 + r() * 58
          c.beginPath()
          c.moveTo(x, 88)
          for (let y = 90; y < end; y += 4) c.lineTo(x += r() * 2 - 1, y)
          c.strokeStyle = i % 3 ? 'rgba(135,83,31,.07)' : 'rgba(74,105,79,.09)'
          c.lineWidth = 1 + r() ** 3 * 9
          c.stroke()
        }
      }
    })
    return new T.MeshStandardMaterial({ map, roughness: .21 })
  })
}

function tap(p: Parts, x: number) {
  const metal = brass(), y = .905
  const collar = [[0, 0], [.026, 0], [.026, .004], [.023, .007], [.014, .011], [.012, .018], [.012, .083]]
  const body = new T.LatheGeometry(collar.map(([r, h]) => new T.Vector2(r, h)), 24)
  p.add(metal, body.rotateX(Math.PI / 2), [x, y, .0245])
  const bend = new T.TorusGeometry(.036, .012, 24, 16, Math.PI / 2)
  p.add(metal, bend.rotateZ(Math.PI / 2).rotateY(Math.PI / 2), [x, y - .036, .1075])
  p.turned(metal, [[.008, .869], [.008, .856], [.014, .856], [.015, .859], [.012, .862], [.012, .869]], [x, 0, .1435])
  p.add(dull(), new T.CircleGeometry(.008, 24).rotateX(-Math.PI / 2), [x, .8689, .1435])
  const base: XYZ = [x, y + .012, .072]
  p.turned(metal, [[0, 0], [.012, 0], [.015, .005], [.012, .012], [.006, .014], [.006, .023],
    [.012, .026], [.012, .037], [.008, .04], [0, .04]], base)
  p.ball(porcelain(), [.015, .006, .015], [x, base[1] + .0431, base[2]])
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + x
    const arm = new T.LatheGeometry([new T.Vector2(.004, .012), new T.Vector2(.003, .025),
      new T.Vector2(.005, .032), new T.Vector2(.004, .036), new T.Vector2(0, .037)], 12)
    p.add(metal, arm.rotateZ(-Math.PI / 2).rotateY(a), [x, base[1] + .0315, base[2]])
  }
}

export function pedestalSink() {
  const p = new Parts()
  // The waste runs inside the column.
  p.turned(porcelain(), [[0, .001], [.117, .001], [.125, .006], [.125, .016], [.12, .023], [.116, .025],
    [.114, .035], [.09, .059], [.078, .095], [.062, .2], [.058, .45], [.064, .565], [.075, .615],
    [.095, .645]], [0, 0, centre], sides)
  basin(p)
  p.box(splashback(), [.52, .16, .023], [0, deck + .0805, .0125], .008)
  for (const x of [-.15, .15]) tap(p, x)
  p.box(flat('#b08a2c', .35), [.075, .026, .048], [-.196, deck + .0135, .059], .011)
  p.turned(rubber(), [[0, 0], [.018, 0], [.022, .012], [.021, .014], [0, .014]], [.196, deck + .0005, .059])
  // A bead chain lies on the shelf and climbs onto the plug.
  const chain: XYZ[] = [[0, .846, .0265], [0, .84, .04], [.021, .837, .06], [.09, .837, .05],
    [.149, .837, .067], [.165, .851, .064], [.179, .853, .06], [.196, .851, .059]]
  const curve = new T.CatmullRomCurve3(chain.map(point => new T.Vector3(...point)))
  const beads = curve.getSpacedPoints(32)
  for (const [i, point] of beads.entries()) {
    point.y = Math.max(point.y, deck + .0028)
    p.ball(steel(), [.0048, .0048, .0048], point.toArray(), 8)
    if (!i) continue
    const previous = beads[i - 1]
    const offset = point.clone().sub(previous).setLength(.0024)
    p.bar(dull(), previous.clone().add(offset).toArray(), point.clone().sub(offset).toArray(), .00065, .00065, 6)
  }
  return p.group()
}
