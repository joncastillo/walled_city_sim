// Provisional carving for the three shrine images. Paint and relief share coordinates:
// angle from the nose in radians, height above the cheeks in head radii.
import * as T from 'three'
import { age, material, type Parts, texture, type XYZ } from './kit'

const pi = Math.PI
const bottom = -1.4, top = 1.3

function enamel(skin: string, guard: boolean) {
  return material('altar-head-' + skin + guard, () => {
    const map = texture(512, 256, guard ? 38 : 41, (c, random, w, h) => {
      c.fillStyle = skin
      c.fillRect(0, 0, w, h)
      c.save()
      c.translate(w / 2, h * top / (top - bottom))
      c.scale(w / (2 * pi), -h / (top - bottom))
      function oval(a: number, y: number, width: number, height: number, colour: string) {
        c.fillStyle = colour
        c.beginPath()
        c.ellipse(a, y, width, height, 0, 0, 2 * pi)
        c.fill()
      }
      const ink = '#21120f'
      for (const side of [-1, 1]) {
        c.save()
        c.scale(side, 1)
        // Swept hairline around the temples, leaving the lobes bare.
        c.fillStyle = '#190f0b'
        c.beginPath()
        c.moveTo(-.01, .69)
        c.bezierCurveTo(.65, .82, 1.04, .65, 1.23, -.18)
        c.lineTo(1.4, .26)
        c.quadraticCurveTo(1.7, .42, 1.78, -.65)
        c.lineTo(pi, -.82)
        c.lineTo(pi, top)
        c.lineTo(-.01, top)
        c.fill()
        oval(1.53, -.02, .075, .19, '#4e1c154d')
        const blush = c.createRadialGradient(.59, -.16, 0, .59, -.16, .36)
        blush.addColorStop(0, '#b3211d55')
        blush.addColorStop(1, '#b3211d00')
        c.fillStyle = blush
        c.fillRect(.22, -.53, .74, .74)

        const lift = guard ? .12 : .04
        c.fillStyle = ink
        c.beginPath()
        c.moveTo(.14, .31)
        c.quadraticCurveTo(.37, .49 + lift, .82, .36 + lift)
        c.quadraticCurveTo(.42, .42 + lift, .17, guard ? .19 : .26)
        c.fill()
        c.translate(.42, .095)
        c.rotate(lift * 1.7)
        const opening = guard ? .105 : .064
        oval(0, 0, .22, opening, ink)
        oval(0, -.012, .177, opening * .7, '#e5d6ae')
        oval(-.018, -.005, opening * .8, opening * .91, ink)
        oval(-.035, .018, .014, .014, '#fff2cf')
        c.restore()
        oval(side * .1, -.23, .044, .019, '#491e19')
        oval(side * .076, -.438, .122, .047, '#81231c')
      }
      oval(0, -.497, .173, .055, '#b43b2c')
      oval(0, -.465, .191, .014, '#521611')
      c.restore()
      age(c, random, w, h, .55)
    })
    return new T.MeshStandardMaterial({ map, roughness: .39 })
  })
}

function bump(distance: number, spread: number) {
  return Math.exp(-((distance / spread) ** 2))
}

function relief(angle: number, y: number, guard: boolean) {
  const patch = (a: number, level: number, width: number, height: number) =>
    bump(angle - a, width) * bump(y - level, height)
  const brow = guard ? .23 + angle * .24 : .36
  return .11 * patch(.42, brow, .36, .12) - .095 * patch(.44, .13, .31, .17)
    + .075 * patch(.42, .08, .2, .08) + .09 * patch(.64, -.17, .31, .21)
    + .13 * patch(0, .02, .14, .35) + .18 * patch(0, -.17, .13, .102)
    + .08 * patch(.14, -.21, .08, .07) + .07 * patch(0, -.43, .21, .055)
    + .064 * patch(0, -.51, .17, .046) + .07 * patch(0, -.72, .32, .13)
    + .23 * patch(1.54, -.05, .17, .32) - .105 * patch(1.54, -.01, .08, .19)
}

export function carvedHead(p: Parts, at: XYZ, skin: string, guard: boolean) {
  const r = guard ? .028 : .036
  // Height, half width, forward extent and rear extent. End rings meet the robe and headpiece.
  const rings = [
    [guard ? -.032 : -.048, guard ? .013 : .016, guard ? .013 : .016, guard ? .013 : .016],
  ]
  function ring(y: number, width: number, front: number, rear: number) {
    rings.push([y * r, width * r, front * r, rear * r])
  }
  ring(-1.04, .42, .48, .44)
  ring(-.94, .5, .67, .48)
  ring(-.83, .61, .78, .56)
  for (let i = -19; i <= 18; i++) {
    const y = i / 25
    const jaw = Math.max(0, -y)
    ring(y, .88 - (guard ? .21 : .34) * jaw ** 2 - .08 * y ** 2, .85 - .09 * y ** 2, .91 - .43 * jaw ** 2)
  }
  if (guard) {
    ring(.89, .76, .72, .79)
    ring(1.06, .58, .53, .59)
    rings.push([.034, .009, .009, .009])
  } else rings.push([.03, .031, .031, .031])

  const sides = 80
  const shape = new T.PlaneGeometry(1, 1, sides, rings.length - 1)
  const { position, uv } = shape.attributes
  rings.reverse().forEach(([height, width, front, rear], row) => {
    const y = height / r
    for (let j = 0; j <= sides; j++) {
      const angle = (j / sides * 2 - 1) * pi
      const i = row * (sides + 1) + j
      const d = row && row < rings.length - 1 ? r * relief(Math.abs(angle), y, guard) : 0
      const depth = Math.cos(angle) >= 0 ? front : rear
      position.setXYZ(i, Math.sin(angle) * (width + d), height, Math.cos(angle) * (depth + d))
      uv.setXY(i, j / sides, (y - bottom) / (top - bottom))
    }
  })
  shape.computeVertexNormals()
  p.add(enamel(skin, guard), shape, at)
}
