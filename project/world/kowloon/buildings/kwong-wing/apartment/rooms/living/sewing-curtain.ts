import * as T from 'three'
import { suspend } from '../../../../../../../../engine/cloth'
import { rod } from '../../../../../../../../engine/objects'
import { lightGraphics } from '../../../../../../../../engine/quality'
import { cotton } from '../../layouts/bedding'

const rail = 1.92
const ringCentre = rail - .009
const wire = ringCentre - .017
const heading = wire - .013
const drop = 1.56
// The last few rings bunch up at the drawn edge. Local +X faces the door.
const rings = [-.56, -.453, -.35, -.244, -.138, -.037, .061, .157, .244, .319, .38]

// A narrow tape doubles back over the bottom wire. Both ends meet the
// same edge of the heading, which stays pinned when the sheet moves.
function tape(group: T.Object3D, x: number, fabric: T.Material) {
  const loop = new T.PlaneGeometry(.006, 1, 1, 10)
  const p = loop.attributes.position
  for (let row = 0; row <= 10; row++) {
    const a = (row - 1) * Math.PI / 8
    const end = row === 0 || row === 10
    const y = end ? heading : wire + .0027 * Math.sin(a)
    const z = end ? 0 : .0027 * Math.cos(a)
    for (const side of [0, 1]) p.setXYZ(row * 2 + side, x + (side - .5) * .006, y, z)
  }
  const uv = loop.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .016, uv.getY(i) * .09)
  loop.computeVertexNormals()
  group.add(new T.Mesh(loop, fabric))
}

function panel() {
  const steps = lightGraphics ? 8 : 14
  const rows = lightGraphics ? 18 : 32
  // Give the turned edges their own narrow rows on the same surface.
  const depths = [0, .015, .018, .021]
  for (let j = 1; j < rows; j++) depths.push(drop * j / rows)
  depths.push(drop - .027, drop - .024, drop - .021, drop - .004, drop)
  const spans = rings.length - 1
  const cols = spans * steps + 2
  const sheet = new T.PlaneGeometry(1, 1, cols, depths.length - 1)
  const { position, uv } = sheet.attributes
  const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  for (let col = 0; col <= cols; col++) {
    const s = (col - 1) / steps
    const span = T.MathUtils.clamp(Math.floor(s), 0, spans - 1)
    const t = s - span
    const gap = rings[span + 1] - rings[span]
    const x = rings[span] + gap * t
    const u = s / spans
    // Leave a level seat across the width of each tape.
    const sag = Math.abs(s - Math.round(s)) * steps < 1.01 ? 0 : .011 * Math.sin(Math.PI * t) ** 2
    const fullness = Math.sqrt(.119 ** 2 - gap ** 2)
    for (const [row, depth] of depths.entries()) {
      const k = row * (cols + 1) + col
      const v = depth / drop
      const release = 1 - Math.exp(-depth * 12)
      const phase = s * 2 * Math.PI + v * (1.3 * Math.sin(11 * u + v) + .8)
      const fold = Math.sin(phase) + .19 * Math.sin(2 * phase + v * 4)
      const flare = .062 * u ** 3 * v + .012 * v * Math.sin(8 * u + 3 * v)
      const hem = .013 * Math.sin(10 * u + .6) + .006 * Math.cos(phase) + .018 * u ** 5
      const y = heading - depth - sag * (1 - release) + hem * v ** 2
      const seam = Math.min(Math.abs(depth - .018), Math.abs(drop - depth - .024))
      const ridge = seam < .001 ? -.001 : seam < .004 ? .001 : 0
      const curl = col === 0 || col === cols ? .004 : 0
      const z = release * (.31 * fullness * fold + .012 * v * Math.sin(9 * u + v * 3) + curl) + ridge
      position.setXYZ(k, x + flare, y, z)
      uv.setXY(k, .119 * s / .36, 1 - depth / .36)

      // Faded handhold and a slightly grubby lower turn, following the folds.
      const rub = Math.exp(-(((depth - .79) / .19) ** 2 + ((1 - u) / .07) ** 2))
      const dirt = v ** 18 * (.08 + .04 * Math.sin(phase + 1))
      const turn = depth < .018 || depth > drop - .024 || curl ? .07 : 0
      const shade = .92 - turn - dirt - .13 * (1 - release) - (ridge < 0 ? .18 : 0)
      colors.setXYZ(k, shade + .09 * rub, shade + .13 * rub, shade + .14 * rub - dirt * .45)
    }
  }
  sheet.setAttribute('color', colors)
  sheet.computeVertexNormals()
  return sheet
}

// 1C only. Heights in metres above the sewing flat floor.
export function sewingCurtain(group: T.Object3D, ceiling: number) {
  group.clear()
  const steel = new T.MeshStandardMaterial({ color: '#83786c', roughness: .49, metalness: .56 })
  rod(group, [-.59, rail, 0], [.59, rail, 0], .006, steel, 12)
  for (const x of [-.55, .55]) rod(group, [x, rail + .006, 0], [x, ceiling - .002, 0], .006, steel)
  const fabric = cotton('checks').clone()
  fabric.side = T.DoubleSide
  for (const x of rings) {
    const ring = new T.Mesh(new T.TorusGeometry(.017, .002, 8, 32), steel)
    ring.rotation.y = Math.PI / 2
    ring.position.set(x, ringCentre, 0)
    group.add(ring)
    tape(group, x, fabric)
  }
  const print = fabric.clone()
  print.vertexColors = true
  const curtain = new T.Mesh(panel(), print)
  suspend(curtain, 1.19, drop, .035, .012, 1.5)
  group.add(curtain)
}
