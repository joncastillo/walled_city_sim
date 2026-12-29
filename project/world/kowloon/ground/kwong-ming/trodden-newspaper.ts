import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { newsprint } from '../../../../components/props/street-litter/paper'

// The large sheet on the right of the city3 passage. Metres above the paving rest height.
export function troddenNewspaper() {
  const sheet = new T.PlaneGeometry(.34, .27, 32, 24).rotateX(-Math.PI / 2)
  const p = sheet.attributes.position
  const tint = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  const r = random(903)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    const u = x / .17, v = z / .135

    // The old centre fold survives at the ends. A heel has pressed the middle flat.
    const pressed = Math.exp(-(((x + .015) / .08) ** 2 + ((z - .025) / .06) ** 2))
    const fold = Math.max(0, 1 - Math.abs(x) / .032)
    const ridge = .015 * fold ** 2 * (1 - .96 * pressed)
    const diagonal = Math.max(0, 1 - Math.abs(z - .45 * x + .027) / .021)
    const buckle = .007 * diagonal ** 2 * (1 - u) * .5
    const ripple = .0015 * (1 - pressed) * (1 + Math.sin(82 * x + 51 * z)) * Math.abs(Math.sin(73 * z - 24 * x))

    // Roll the exposed corner around a diagonal axis, shortening its footprint as it rises.
    const fray = Math.abs(u) > .999 ? .005 * r() ** 2 : 0
    const nick = Math.abs(v) > .999 ? .006 * r() ** 2 : 0
    const edgeX = x - u * fray, edgeZ = z - v * nick
    const radius = .042
    const arc = Math.max(0, edgeX - edgeZ - .22) * Math.SQRT1_2
    const angle = arc / radius
    const retreat = (arc - radius * Math.sin(angle)) * Math.SQRT1_2
    const curl = radius * (1 - Math.cos(angle))
    p.setXYZ(i, edgeX - retreat, ridge + buckle + ripple + curl, edgeZ + retreat)

    // Water wicked into the low edge. Leave broken pale fibres along the rubbed fold.
    const wet = Math.max(0, v - .58 + .09 * Math.sin(x * 91) + .12 * r()) * (1 - fold)
    const wear = fold ** 4 * (.08 + .27 * r())
    const tone = 1 + wear - .26 * pressed - .55 * wet - .07 * r()
    tint.setXYZ(i, tone, tone - .1 * wet, tone - .23 * wet)
  }
  sheet.setAttribute('color', tint)
  sheet.computeVertexNormals()
  const paper = newsprint(1)
  paper.vertexColors = true
  return new T.Mesh(sheet, paper)
}
