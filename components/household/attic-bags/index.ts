import * as T from 'three'
import { box, rod, random, type XYZ } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Carrier bags of clothes and odds hung by their handles from nails on a batten, as on the bed frame in the
// family-room photograph (study-6): a yellow Wellcome supermarket bag, red thin plastic and a knitted bag.
// Origin on the floor at the wall, back to -Z.

// One bag: gathered at the neck, heavy and wide at the foot, creased all over.
function sack(finish: T.Material, wide: number, tall: number, deep: number, seed: number) {
  const geo = new T.SphereGeometry(.5, 28, 22)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = y + .5
    const neck = 1 - .8 * T.MathUtils.smoothstep(up, .55, 1)
    const fold = 1 + .09 * Math.sin(Math.atan2(z, x) * 7 + seed + up * 5) * (.4 + up) + .05 * Math.sin(x * 29 + y * 23 + seed)
    const flat = up < .18 ? (.18 - up) * .55 : 0
    p.setXYZ(i, x * wide * neck * fold, (y + flat) * tall, z * deep * neck * fold)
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
    c.fillStyle = '#b8251c'
    c.font = '900 46px Arial, sans-serif'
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
  const plastic = (color: string) => new T.MeshStandardMaterial({ color, roughness: .34, metalness: 0 })
  const knit = new T.MeshStandardMaterial({ color: '#3f4254', roughness: 1 })
  box(g, [0, 1.93, .015], [.66, .05, .025], '#4a2e1e')
  const hang = (finish: T.Material, at: XYZ, wide: number, tall: number, deep: number, seed: number) => {
    const bag = sack(finish, wide, tall, deep, seed)
    bag.position.set(...at)
    bag.rotation.z = (r() - .5) * .14
    g.add(bag)
    const top = at[1] + tall * .47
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
