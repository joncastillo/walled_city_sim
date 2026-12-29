import * as T from 'three'
import { shopFinish } from '../../../materials/shop-finish'

// Millimetres in the forging drawing. Each half has a flat inside face.
const eyeX = -67, eyeZ = 19, axis = 3.3
export const ringSeat = (finger: boolean) => new T.Vector3(eyeX, finger ? -eyeZ : eyeZ, axis + (finger ? -1.61 : 1.61)).multiplyScalar(.001)

function forging(finger: boolean) {
  const outline = new T.Shape()
  outline.moveTo(10, .55)
  for (const x of [24, 40, 56, 72, 88, 98]) outline.lineTo(x, .55)
  outline.quadraticCurveTo(104, .55, 103, 1.25)
  outline.bezierCurveTo(100, 3, 34, 9, 10, 9)
  outline.bezierCurveTo(-3, 9, -6, 6, -14, 1)
  outline.bezierCurveTo(-25, -6, -42, -11, -53, -8)
  outline.bezierCurveTo(-61, -2, -76, -1, -84, -11)
  if (finger) {
    // The little finger rests on a swept extension of the bow.
    outline.bezierCurveTo(-90, -19, -83, -31, -96, -30)
    outline.bezierCurveTo(-99, -30, -99, -33, -96, -33)
    outline.bezierCurveTo(-90, -34, -86, -32, -82, -29)
  } else outline.bezierCurveTo(-89, -17, -87, -24, -82, -29)
  outline.bezierCurveTo(-72, -40, -49, -37, -48, -20)
  outline.bezierCurveTo(-47, -14, -34, -13, -15, -8)
  outline.bezierCurveTo(-6, -6, -3, -6, 2, -4.5)
  outline.bezierCurveTo(6, -3, 7, .55, 10, .55)
  const eye = new T.Path(), bore = new T.Path()
  eye.absellipse(eyeX, -eyeZ, 14.6, 11.9, 0, 2 * Math.PI, false, -.09)
  bore.absarc(0, 0, 2.15, 0, 2 * Math.PI, false)
  outline.holes.push(eye, bore)

  const geometry = new T.ExtrudeGeometry(outline, {
    depth: 2, bevelSize: .55, bevelThickness: .55, bevelSegments: 2, curveSegments: 9,
  })
  const p = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getY(i), depth = 2.55 - p.getZ(i)
    const taper = 1 - .72 * T.MathUtils.smoothstep(x, 14, 104)
    // Leave the inside flat. Grind the outer face down to a narrow lip at the cutting edge.
    const grind = T.MathUtils.smoothstep(x, 6, 10) * (1 - T.MathUtils.smoothstep(z, 0, .55))
    const y = (depth + .06) * taper * (1 - .93 * grind)
    p.setXYZ(i, x * .001, (axis + y) * .001, z * .001)
    uv.setXY(i, x * .009, (z + y) * .023)
  }
  geometry.computeVertexNormals()
  if (finger) geometry.translate(0, -axis * .001, 0).rotateX(Math.PI).translate(0, axis * .001, 0)
  return geometry
}

function pivot() {
  const screw = new T.Group()
  const patina = shopFinish('zinc', .42, .8, '#8d877b', .3)
  const rim = shopFinish('zinc', .21, .91, '#d6d2c6', .12)
  // A pin through the two bores, with a shoulder and two raised cheeks around the screwdriver slot.
  const section = [[0, .08], [1.5, .08], [1.5, 6.51], [4.2, 6.51], [4.2, 6.76], [3.9, 7], [0, 7]]
  const pin = new T.LatheGeometry(section.map(([r, h]) => new T.Vector2(r * .001, h * .001)), 32)
  screw.add(new T.Mesh(pin, patina))
  for (const side of [0, Math.PI]) {
    const shape = new T.Shape()
    shape.absarc(0, 0, .0032, .16, Math.PI - .16, false)
    shape.closePath()
    const cheek = new T.ExtrudeGeometry(shape, {
      depth: .00032, bevelSize: .00014, bevelThickness: .00014, bevelSegments: 2,
    })
    cheek.rotateX(-Math.PI / 2).rotateY(.7 + side).translate(0, .00715, 0)
    screw.add(new T.Mesh(cheek, rim))
  }
  return screw
}

/** Flat on the counter in metres, pivot at the origin, points along +x. Half opening in radians. */
export function scissors(open = .13) {
  const pair = new T.Group()
  const satin = shopFinish('zinc', .31, .89, '#d8d7cf', .18)
  const polished = shopFinish('zinc', .15, .95, '#fffdf6', .05)
  for (const finger of [true, false]) {
    const half = new T.Group()
    // The counter batches meshes by material. Keep the flat faces and polished edges separate.
    const blank = forging(finger)
    for (const { start, count, materialIndex } of blank.groups) {
      const part = new T.BufferGeometry()
      for (const name of ['position', 'normal', 'uv']) {
        const { array, itemSize } = blank.getAttribute(name)
        part.setAttribute(name, new T.BufferAttribute(array.slice(start * itemSize, (start + count) * itemSize), itemSize))
      }
      half.add(new T.Mesh(part, materialIndex === 0 ? satin : polished))
    }
    half.rotation.y = finger ? open : -open
    pair.add(half)
  }
  pair.add(pivot())
  return pair
}
