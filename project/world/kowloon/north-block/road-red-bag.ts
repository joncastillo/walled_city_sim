import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { tone } from './road-kit'

// A market carrier bag of thin red plastic, held by its two handles: a creased sack sagging under its load, with
// greens from the stall sticking out of the mouth. The origin is the grip; it hangs down -Y and is wide along Z,
// so it lies flat against the leg of whoever carries it.
export function redBag() {
  const g = new T.Group(), r = random(4411)
  g.name = 'red-bag'
  const plastic = new T.MeshPhysicalMaterial({ roughness: .34, clearcoat: .5, clearcoatRoughness: .25, side: T.DoubleSide, map: canvasMap(512, 256, c => {
    const q = random(77)
    c.fillStyle = '#b92f28'
    c.fillRect(0, 0, 512, 256)
    // Thin film shows paler where it is stretched and darker where it folds on itself.
    for (let i = 0; i < 260; i++) {
      const x = q() * 512, y = q() * 256
      c.strokeStyle = q() < .5 ? 'rgba(255,190,170,.22)' : 'rgba(75,6,4,.25)'
      c.lineWidth = .6 + q() * 3
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (q() - .5) * 46, y + (q() - .3) * 60); c.stroke()
    }
    // A shop's gold print, half rubbed off.
    c.fillStyle = 'rgba(232,190,96,.82)'
    c.font = '700 40px serif'
    c.textAlign = 'center'
    for (const x of [128, 384]) { c.fillText('\u{7f8e}\u{6771}', x, 130); c.font = '20px serif'; c.fillText('\u{8857}\u{5e02}\u{9bae}\u{83dc}', x, 156); c.font = '700 40px serif' }
  }) })
  const around = 40, up = 22, top = -.07, bottom = -.36
  const position: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= up; j++) {
    const t = j / up
    // Narrow at the mouth, full low down and tucked under at the base.
    const belly = Math.sin(Math.min(1, t * 1.12) * Math.PI * .55), base = 1 - T.MathUtils.smoothstep(t, .86, 1) * .78
    const long = T.MathUtils.lerp(.085, .15, belly) * base, thick = T.MathUtils.lerp(.022, .078, belly) * base
    for (let i = 0; i <= around; i++) {
      const a = i / around * Math.PI * 2, cos = Math.cos(a), sin = Math.sin(a)
      const lump = 1 + (.045 * Math.sin(a * 3 + Math.sin(t * 7) * 2) + .02 * Math.sin(a * 9 + 4 * Math.sin(a * 2 + t * 13))) * Math.sin(Math.PI * t)
      // The mouth edge dips between the handles.
      const dip = j === 0 || j === 1 ? Math.abs(cos) < .5 ? 0 : .016 * (1 - j) : 0
      const y = T.MathUtils.lerp(top, bottom, t) + dip + (j === up ? Math.sin(a * 3) * .006 : 0)
      position.push(Math.sign(sin) * Math.abs(sin) ** .8 * thick * lump, y, Math.sign(cos) * Math.abs(cos) ** .8 * long * lump)
      uv.push(i / around, 1 - t)
      if (j && i) {
        const at = j * (around + 1) + i
        index.push(at - around - 2, at - 1, at, at - around - 2, at, at - around - 1)
      }
    }
  }
  const floor = position.length / 3, last = up * (around + 1)
  position.push(0, bottom + .004, 0); uv.push(.5, 0)
  for (let i = 0; i < around; i++) index.push(floor, last + i + 1, last + i)
  const sack = new T.BufferGeometry()
  sack.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  sack.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  sack.setIndex(index)
  sack.computeVertexNormals()
  g.add(new T.Mesh(sack, plastic))
  // Two handles, each a flat strip from the corners of the mouth, gathered into the fist.
  for (const side of [-1, 1]) {
    const path = new T.CatmullRomCurve3([[.016, -.075, -.078], [.01, -.035, -.038], [.004, 0, 0], [.01, -.035, .038], [.016, -.075, .078]]
      .map(([x, y, z]) => new T.Vector3(x * side, y, z)))
    g.add(new T.Mesh(new T.TubeGeometry(path, 24, .0065, 6), plastic))
  }
  // Choi sum: pale stems and crinkled leaves lolling over the edge.
  const stem = tone('#b9c98a', .7, 1), leaves = [tone('#3f6a2c', .6, 2), tone('#557f31', .6, 2), tone('#2f5424', .6, 2)]
  for (let i = 0; i < 16; i++) {
    const z = (r() - .5) * .12, x = (r() - .5) * .026, lean = (r() - .5) * .9 + z * 4, rise = .035 + r() * .055
    const path = new T.CatmullRomCurve3([[x, -.19, z * .7], [x, -.085, z], [x * 1.8, -.085 + rise * Math.cos(lean), z + rise * Math.sin(lean) * .7]].map(p => new T.Vector3(...p)))
    g.add(new T.Mesh(new T.TubeGeometry(path, 8, .0038, 5), stem))
    const blade = new T.PlaneGeometry(.042 + r() * .018, .07 + r() * .03, 6, 8), at = blade.attributes.position
    for (let k = 0; k < at.count; k++) {
      const u = at.getX(k), v = at.getY(k), h = blade.parameters.height, across = Math.max(.08, Math.sin((v / h + .5) * Math.PI * .92 + .1))
      at.setXYZ(k, u * across * (1 + .08 * Math.sin(v * 260)), v + h / 2, u * u * 9 + Math.sin(v * 130 + u * 90) * .0035 - v * v * 4)
    }
    blade.computeVertexNormals()
    const leaf = new T.Mesh(blade, leaves[i % 3].clone())
    leaf.material.side = T.DoubleSide
    leaf.position.copy(path.getPoint(1))
    leaf.rotation.set(Math.sin(lean) * .9, r() * Math.PI, (r() - .5) * .8, 'YXZ')
    g.add(leaf)
  }
  return g
}
