import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { layout } from './layout'

// The crowd of things along the counter in study-9: spray bottles, cans, cups, tubs, brushes and combs.
export function counterStock(room: T.Object3D) {
  const x = -layout.depth, top = .891, r = random(917)
  const finishes = new Map<string, T.MeshStandardMaterial>()
  const paint = (color: string, rough = .45, metal = 0) => {
    const key = color + rough + metal
    if (!finishes.has(key)) finishes.set(key, new T.MeshStandardMaterial({ color, roughness: rough, metalness: metal }))
    return finishes.get(key)!
  }
  const turned = (at: [number, number], profile: number[][], finish: T.Material) => {
    const shape = new T.Mesh(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), tier === 'low' ? 10 : 20), finish)
    shape.position.set(x + at[0], top, at[1])
    room.add(shape)
  }
  const spray = (dx: number, z: number, yaw: number) => {
    turned([dx, z], [[0, 0], [.052, 0], [.064, .022], [.052, .072], [.028, .128], [.025, .165], [0, .167]], paint('#4f9a52', .3))
    const head = new T.Group()
    head.position.set(x + dx, top, z)
    head.rotation.y = yaw
    room.add(head)
    rod(head, [0, .165, 0], [0, .218, 0], .019, paint('#181714'), 10)
    box(head, [0, .226, .018], [.034, .03, .095], paint('#181714'))
    wire(head, [[0, .212, .045], [0, .185, .056], [0, .16, .082]], .006, paint('#181714'))
  }
  const can = (dx: number, z: number, h: number, body: string) => {
    turned([dx, z], [[0, 0], [.039, 0], [.04, .006], [.04, h], [.03, h + .012], [0, h + .014]], paint(body, .3, .35))
    turned([dx, z], [[.041, h * .32], [.041, h * .62]], paint('#d9d4c4', .4, .2))
    rod(room, [x + dx, top + h + .012, z], [x + dx, top + h + .036, z], .013, paint('#e4e0d0'), 10)
  }
  const jar = (dx: number, z: number, rad: number, h: number, body: string, lid: string) => {
    turned([dx, z], [[0, 0], [rad, 0], [rad * 1.05, h * .5], [rad, h], [0, h]], paint(body))
    turned([dx, z], [[rad * 1.07, h], [rad * 1.07, h + .02], [0, h + .022]], paint(lid))
  }
  const mug = (dx: number, z: number, color: string) => {
    turned([dx, z], [[0, 0], [.037, 0], [.043, .09], [.039, .09], [.034, .01], [0, .01]], paint(color, .25))
    wire(room, [[x + dx, top + .07, z + .04], [x + dx, top + .06, z + .068], [x + dx, top + .025, z + .042]], .007, paint(color, .25))
  }
  spray(.09, .2, .3)
  spray(.21, -1.02, -.5)
  can(.1, -.33, .24, '#2455a0')
  can(.09, -.47, .2, '#1f4a8c')
  if (tier === 'low') return
  can(.08, .63, .17, '#a7332a')
  can(.1, -1.38, .19, '#c8c4b4')
  mug(.19, -.64, '#e8b81f')
  mug(.1, -.72, '#ded8c6')
  mug(.12, 1.33, '#b64634')
  jar(.1, -.09, .042, .07, '#e9e3d0', '#2f6b4c')
  jar(.22, -.36, .034, .05, '#d8cfae', '#a23228')
  jar(.08, .8, .045, .085, '#cfa23a', '#39352c')
  jar(.2, -1.24, .03, .045, '#e6ded0', '#27457a')
  jar(.09, -.9, .036, .1, '#8b5a34', '#ded8c8')
  // Combs and clips lying where they were put down.
  for (const [i, z] of [-.58, -.42, -.24, .02, .58, .72].entries()) {
    const comb = new T.Group()
    comb.position.set(x + .24 + r() * .04, top + .004, z)
    comb.rotation.y = 1.2 + (r() - .5) * 1.3
    room.add(comb)
    const finish = paint(['#e2b61c', '#1d1c19', '#9e352a'][i % 3], .35)
    box(comb, [0, 0, 0], [.15, .006, .018], finish)
    for (let k = 0; k < 12; k++) box(comb, [-.068 + k * .0124, 0, .02], [.004, .004, .024], finish)
  }
  // Two hair brushes and a hand dryer.
  for (const [z, yaw] of [[-.16, .5], [.9, -.8]]) {
    const brush = new T.Group()
    brush.position.set(x + .2, top + .016, z)
    brush.rotation.y = yaw
    room.add(brush)
    rod(brush, [-.11, 0, 0], [.01, 0, 0], .011, paint('#6a4125', .5), 8)
    rod(brush, [.01, 0, 0], [.1, 0, 0], .024, paint('#c8bda2', .9), 12)
  }
  rod(room, [x + .11, top + .045, .46], [x + .22, top + .045, .43], .045, paint('#b9b2a0', .35, .3), 16)
  rod(room, [x + .14, top, .46], [x + .13, top + .045, .46], .018, paint('#2a2824'), 10)
}
