import * as T from 'three'
import { box, rod, random, type XYZ } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Carrier bags of clothes and odds hung by their handles from nails on a batten, as on the bed frame in the
// family-room photograph (study-6): a yellow Wellcome supermarket bag, red thin plastic and a knitted bag.
// Origin on the floor at the wall, back to -Z.

// One bag: gathered at the neck, heavy and wide at the foot, creased all over.
function sack(finish: T.Material, wide: number, tall: number, deep: number, seed: number) {
  const geo = new T.SphereGeometry(.5, 18, 14)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = y + .5
    const neck = 1 - .8 * T.MathUtils.smoothstep(up, .55, 1)
    const fold = 1 + .09 * Math.sin(Math.atan2(z, x) * 7 + seed + up * 5) * (.4 + up) + .05 * Math.sin(x * 29 + y * 23 + seed)
    const flat = up < .18 ? (.18 - up) * .55 : 0
    // Crumples: coincident corners move together, so the film stays closed.
    const crumple = 1 + .11 * Math.sin(x * 61 + y * 37 + seed) * Math.sin(z * 53 - y * 71 + seed)
    p.setXYZ(i, x * wide * neck * fold * crumple, (y + flat) * tall, z * deep * neck * fold * crumple)
  }
  geo.computeVertexNormals()
  return new T.Mesh(geo, finish)
}
// The printed side of the supermarket bag, bent to the bag's front.
function label(wide: number, tall: number, deep: number) {
  const map = canvasMap(256, 192, c => {
    c.clearRect(0, 0, 256, 192)
    c.fillStyle = '#b8251c'
    c.beginPath()
    c.moveTo(36, 8)
    c.lineTo(224, 30)
    c.lineTo(206, 96)
    c.lineTo(30, 80)
    c.fill()
    c.fillStyle = '#f1d25a'
    c.textAlign = 'center'
    c.font = 'bold 42px serif'
    c.fillText('惠康', 128, 70)
    c.font = '900 46px Arial, sans-serif'
    c.strokeStyle = '#f6edd8'
    c.lineWidth = 8
    c.strokeText('WELLCOME', 128, 140, 244)
    c.fillStyle = '#b8251c'
    c.fillText('WELLCOME', 128, 140, 244)
    c.font = '16px Arial, sans-serif'
    c.fillText('SUPERMARKET', 128, 166)
  })
  const geo = new T.PlaneGeometry(wide, tall, 16, 6)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / wide
    p.setZ(i, deep * Math.sqrt(Math.max(0, 1 - 2.2 * x * x)))
  }
  geo.computeVertexNormals()
  return new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: .42, transparent: true, alphaTest: .4 }))
}

export function atticBags() {
  const g = new T.Group(), r = random(31)
  const plastic = (color: string) => new T.MeshStandardMaterial({ color, roughness: .17, metalness: .05, flatShading: true, transparent: true, opacity: .9 })
  const knit = new T.MeshStandardMaterial({ color: '#3f4254', roughness: 1 })
  box(g, [0, 1.93, .015], [.66, .05, .025], '#4a2e1e')
  const hang = (finish: T.Material, at: XYZ, wide: number, tall: number, deep: number, seed: number) => {
    const bag = sack(finish, wide, tall, deep, seed)
    bag.position.set(...at)
    bag.rotation.z = (r() - .5) * .14
    g.add(bag)
    const top = at[1] + tall * .47
    // The knot that ties the neck.
    const knot = new T.Mesh(new T.TorusKnotGeometry(.018, .008, 32, 6), finish)
    knot.position.set(at[0], top - .005, at[2])
    g.add(knot)
    for (const s of [-1, 1]) {
      rod(g, [at[0] + s * .012, top - .02, at[2]], [at[0] + s * .03, top + .06, at[2] - .03], .006, finish, 5)
      rod(g, [at[0] + s * .03, top + .06, at[2] - .03], [at[0], 1.93, .035], .005, finish, 5)
    }
    rod(g, [at[0], 1.93, .02], [at[0], 1.93, .06], .006, '#4c443a', 6)
  }
  hang(plastic('#d9ac3a'), [-.14, 1.5, .14], .34, .4, .2, 2)
  const print = label(.27, .2, .106)
  print.position.set(-.14, 1.45, .14)
  g.add(print)
  hang(plastic('#99323f'), [.19, 1.57, .12], .27, .38, .18, 5)
  hang(knit, [.02, 1.63, .08], .2, .3, .12, 9)
  hang(plastic('#cfc9bb'), [-.3, 1.64, .08], .18, .26, .11, 13)
  return g
}

// The wall of hung things by the bed, after the same photograph: a woven basket with a red checked cloth over its
// rim, a white rice bag printed in red and a red plastic basin, with folded cloths on a shelf below.
export function atticHung() {
  const g = new T.Group()
  const weave = canvasMap(256, 256, c => {
    c.fillStyle = '#6d5229'
    c.fillRect(0, 0, 256, 256)
    for (let y = 0; y < 256; y += 8) for (let x = 0; x < 256; x += 16) {
      c.fillStyle = (x / 16 + y / 8) % 2 ? '#b8955a' : '#9a7a42'
      c.fillRect(x + 1, y + 1, 14, 6)
    }
  })
  const check = canvasMap(64, 64, c => {
    c.fillStyle = '#e4d8c4'
    c.fillRect(0, 0, 64, 64)
    c.fillStyle = 'rgba(176,40,34,.62)'
    for (let i = 0; i < 64; i += 16) { c.fillRect(i, 0, 8, 64); c.fillRect(0, i, 64, 8) }
  })
  const rice = canvasMap(256, 256, c => {
    c.fillStyle = '#dedbd0'
    c.fillRect(0, 0, 256, 256)
    c.strokeStyle = c.fillStyle = '#b02a22'
    c.textAlign = 'center'
    c.lineWidth = 5
    // The print faces the room: a quarter of the way round the bag.
    c.strokeRect(30, 80, 68, 96)
    c.font = 'bold 52px serif'
    c.fillText('\u{9999}', 64, 126)
    c.fillText('\u{7c73}', 64, 168)
    c.fillRect(34, 188, 60, 6)
  })
  const basket = new T.MeshStandardMaterial({ map: weave, roughness: .9, side: T.DoubleSide })
  const red = new T.MeshStandardMaterial({ color: '#a8281c', roughness: .3, side: T.DoubleSide })
  const lathe = (profile: [number, number][], finish: T.Material, at: XYZ) => {
    const m = new T.Mesh(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 28), finish)
    m.position.set(...at)
    m.rotation.x = Math.PI / 2
    g.add(m)
    return m
  }
  box(g, [0, 1.98, .015], [1.3, .05, .025], '#4a2e1e')
  const nail = (x: number, y: number) => rod(g, [x, y, .02], [x, 1.98, .02], .004, '#352a20', 4)
  lathe([[0, 0], [.1, .005], [.18, .045], [.22, .11], [.232, .125]], basket, [-.36, 1.62, .03])
  const rim = new T.Mesh(new T.TorusGeometry(.228, .012, 8, 32), basket)
  rim.position.set(-.36, 1.62, .155)
  g.add(rim)
  nail(-.36, 1.85)
  const cloth = new T.PlaneGeometry(.24, .2, 12, 10)
  const p = cloth.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 55) * .012 - Math.max(0, p.getY(i)) * .25)
  cloth.computeVertexNormals()
  const over = new T.Mesh(cloth, new T.MeshStandardMaterial({ map: check, roughness: .96, side: T.DoubleSide }))
  over.position.set(-.36, 1.79, .18)
  over.rotation.z = .12
  g.add(over)
  const bag = sack(new T.MeshStandardMaterial({ map: rice, roughness: .25, flatShading: true }), .3, .46, .16, 21)
  bag.position.set(.07, 1.52, .11)
  g.add(bag)
  nail(.07, 1.73)
  lathe([[0, 0], [.09, 0], [.13, .06], [.146, .088], [.156, .086]], red, [.45, 1.68, .03])
  nail(.45, 1.82)
  box(g, [0, 1.02, .1], [1.3, .028, .2], '#6e4a30')
  for (const x of [-.55, .55]) box(g, [x, .95, .02], [.018, .14, .02], '#352a20')
  for (const [x, tall, color] of [[-.45, .11, '#54707c'], [-.14, .07, '#8c4a3c'], [.22, .14, '#d2cbb4'], [.5, .09, '#6d7a52']] as const) {
    for (let i = 0; i * .035 < tall; i++) box(g, [x + (i % 2) * .008, 1.052 + i * .035, .1], [.22 - i * .006, .031, .17], color)
  }
  return g
}
