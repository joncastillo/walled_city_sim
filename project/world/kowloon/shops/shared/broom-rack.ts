import * as T from 'three'
import { broom, type BroomKind } from '../../../../components/household/broom'
import { aged } from '../../../../materials/oxidation'
import cardUrl from './prints/broom-price.webp'
import { cartonCard } from '../../../../components/retail/carton-card'
import { random } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'

// Brooms for sale stand head up in a drum inside the window, out of the rain.
export function broomRack(g: T.Group) {
  const rack = new T.Group(), tin = aged('#7d8480') as T.MeshStandardMaterial
  rack.position.set(1.43, .012, 2.2)
  g.add(tag(rack, 'shop-brooms'))
  const wall = [[0, .012], [.125, .012], [.142, .4], [.149, .404], [.142, .408], [.134, .4], [.118, .02], [0, .02]]
  rack.add(new T.Mesh(new T.LatheGeometry(wall.map(([x, y]) => new T.Vector2(x, y)), 28), tin))
  const stock: [BroomKind, number, number, number][] = [['plastic', -.09, .1, .4], ['grass', .02, -.1, 1.2], ['twig', .09, .07, -.5]]
  for (const [i, [kind, leanX, leanZ, yaw]] of stock.entries()) {
    const stand = new T.Group(), one = broom(31 + i * 17, kind)
    one.position.y = 1.44
    one.rotation.set(Math.PI, yaw, 0)
    stand.add(one)
    stand.position.y = .02
    stand.rotation.set(leanX, 0, leanZ)
    rack.add(stand)
  }
  //<broom-price
  // A torn carton card brushed with the price, hung on two strings from twine tied round the drum.
  // The sign group turns to face the street; inside it +z points straight out from the drum's axis.
  const sign = new T.Group()
  sign.rotation.y = Math.PI - .14
  rack.add(tag(sign, 'shop-broom-price'))
  // Outer radius of the tapering drum wall at a given height.
  const radius = (y: number) => T.MathUtils.mapLinear(y, .012, .4, .125, .142)
  // Transfer the ink from the existing print. Its pale holes and torn border
  // belong to the flat picture and would duplicate the cuts in the board.
  const { card, holes, thick } = cartonCard(cardUrl, .2, .13, 7, (c, picture) => {
    const { width, height } = c.canvas
    c.drawImage(picture, 0, 0, width, height)
    const pixels = c.getImageData(0, 0, width, height)
    const data = pixels.data, grain = random(31)
    for (let i = 0; i < data.length; i += 4) {
      const x = (i / 4) % width, y = Math.floor(i / 4 / width)
      const inside = x > width * .2 && x < width * .8 && y > height * .08 && y < height * .94
      const ink = inside ? 1 - T.MathUtils.smoothstep(data[i + 1], 64, 139) : 0
      const fibre = 24 * (grain() - .5) + 4 * Math.cos(x * Math.PI / 7.68)
      data[i] = T.MathUtils.lerp(215 + fibre, data[i], ink)
      data[i + 1] = T.MathUtils.lerp(173 + fibre, data[i + 1], ink)
      data[i + 2] = T.MathUtils.lerp(114 + fibre, data[i + 2], ink)
    }
    c.putImageData(pixels, 0, 0)
  })
  // It rests against the tin, so it leans with the taper and hangs a touch crooked.
  card.position.set(0, .235, radius(.235) + thick / 2 + .0005)
  card.rotation.set(Math.atan(.017 / .388), 0, .035)
  card.updateMatrix()
  sign.add(card)

  const twine = new T.MeshLambertMaterial({ color: '#b99b69', vertexColors: true })
  // Sample by control point so a tight turn gets as much detail as a long drop.
  function cord(path: T.Vector3[], size: number, steps: number) {
    const curve = new T.CatmullRomCurve3(path)
    curve.getPointAt = curve.getPoint
    curve.getTangentAt = curve.getTangent
    const tube = new T.TubeGeometry(curve, steps, size, 6)
    const colors = []
    for (let i = 0; i <= steps; i++) for (let j = 0; j <= 6; j++) {
      const tone = .83 + .16 * Math.cos(j * Math.PI * 2 / 3 - i * 1.7)
      colors.push(tone, tone, tone)
    }
    tube.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    sign.add(new T.Mesh(tube, twine))
  }

  // Two turns of one cord. Allow for the straight chords between samples
  // on the tapered tin. The loose ends turn out before dropping past the band.
  const tied = .328, pitch = .0039, side = .95
  const around = (angle: number, y: number, lift: number) => {
    const reach = radius(y) + lift
    return new T.Vector3(Math.sin(angle) * reach, y, Math.cos(angle) * reach)
  }
  const band = [around(side - .09, tied - .034, .004), around(side - .04, tied - .006, .005)]
  for (let i = 0; i <= 128; i++) {
    const lift = .0021 + .0008 * Math.max(0, 1 - Math.min(i, 128 - i) / 2)
    band.push(around(side + i * Math.PI / 32, tied + pitch * i / 64, lift))
  }
  band.push(around(side + .035, tied + .006, .007), around(side + .05, tied - .002, .007),
    around(side + .075, tied - .024, .004))
  cord(band, .0017, (band.length - 1) * 2)

  // Work in card space through the bore. Curl each free end back round its
  // own stem to make a stopper, then let it hang clear of the bent liner.
  for (const [i, hole] of holes.entries()) {
    const point = (x: number, y: number, z: number) =>
      hole.clone().add(new T.Vector3(i ? x : -x, y, z)).applyMatrix4(card.matrix)
    const back = point(0, 0, -thick / 2 - .005)
    const angle = Math.asin(back.x / (radius(tied) + .0021))
    const height = tied + pitch * (angle - side + 2 * Math.PI) / (2 * Math.PI)
    const start = around(angle, height - .0029, .00225)
    const path = [start, start.clone().lerp(back, .8), back, point(0, 0, 0),
      point(0, 0, .006), point(.003, 0, .008), point(.0045, .003, .006),
      point(0, .0045, .004), point(-.004, .001, .004), point(-.003, -.003, .004),
      point(.002, -.004, .0045), point(.005, -.008, .004), point(i ? .004 : .008, i ? -.017 : -.013, .004)]
    cord(path, .0012, (path.length - 1) * 5)
  }
  //broom-price>
}
