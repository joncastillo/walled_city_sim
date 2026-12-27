// The low work table behind the standing woman in city2, with what is heaped on it, a stool at its left and
// another pushed under it. Faces +Z: the worker sits at its back edge.
import { T, box, rod, place, random } from './kit'
import { reclaimed } from '../../../../materials/reclaimed'
import { glossy } from '../../../../materials/shop-reflection'

const matte = (color: string, roughness = .8) => new T.MeshStandardMaterial({ color, roughness })
export const TABLE = .744

function stool(g: T.Object3D, x: number, z: number, high: number, wood: T.Material, turn = 0) {
  const s = place(g, new T.Group(), x, 0, z, turn)
  box(s, [0, high - .018, 0], [.24, .036, .22], wood)
  for (const a of [-1, 1]) for (const b of [-1, 1]) rod(s, [a * .098, 0, b * .088], [a * .082, high - .036, b * .074], .014, wood, 8)
  for (const a of [-1, 1]) rod(s, [a * .093, high * .3, -.084], [a * .093, high * .3, .084], .008, wood, 6)
  for (const b of [-1, 1]) rod(s, [-.09, high * .42, b * .081], [.09, high * .42, b * .081], .008, wood, 6)
}

function heap(g: T.Object3D, count: number, size: [number, number, number], tones: string[], at: (r: () => number) => [number, number, number], seed: number) {
  const r = random(seed), bits = new T.InstancedMesh(new T.BoxGeometry(...size), matte('#ffffff', .55), count), o = new T.Object3D(), c = new T.Color()
  for (let i = 0; i < count; i++) {
    o.position.set(...at(r))
    o.rotation.set((r() - .5) * 1.6, r() * 6.3, (r() - .5) * 1.6)
    o.scale.setScalar(.6 + r() * .8)
    o.updateMatrix()
    bits.setMatrixAt(i, o.matrix)
    bits.setColorAt(i, c.set(tones[Math.floor(r() * tones.length)]))
  }
  g.add(bits)
}

export function passageTable() {
  const g = new T.Group(), r = random(45)
  const wood = (reclaimed(2) as T.MeshStandardMaterial).clone(), dark = wood.clone()
  wood.color.set('#b4604a')
  wood.roughness = .35
  dark.color.multiplyScalar(.45)
  const w = .7, d = .46
  box(g, [0, TABLE - .016, 0], [w, .032, d], wood)
  for (const s of [-1, 1]) {
    box(g, [0, TABLE - .058, s * (d / 2 - .035)], [w - .08, .05, .02], dark)
    box(g, [s * (w / 2 - .035), TABLE - .059, 0], [.02, .048, d - .11], dark)
    for (const t of [-1, 1]) rod(g, [s * (w / 2 - .045), 0, t * (d / 2 - .045)], [s * (w / 2 - .045), TABLE - .03, t * (d / 2 - .045)], .019, dark, 10)
  }

  // The white-rimmed tray of red pieces in front of the worker's hands.
  const tray = place(g, new T.Group(), .06, TABLE, -.05)
  const enamel = glossy({ color: '#dcd8cc' }, .4)
  box(tray, [0, .004, 0], [.3, .008, .2], matte('#7c1c14', .5))
  for (const s of [-1, 1]) {
    box(tray, [s * .155, .016, 0], [.012, .032, .224], enamel)
    box(tray, [0, .016, s * .106], [.296, .032, .012], enamel)
  }
  heap(tray, 190, [.018, .008, .012], ['#a02418', '#c4341c', '#7c160e', '#d8582c'], q => [(q() - .5) * .27, .012 + q() * .018, (q() - .5) * .17], 71)

  // Cream blocks and slips of paper scattered at the near left.
  for (let i = 0; i < 16; i++) {
    const b = box(g, [.19 + r() * .13, TABLE + .008 + (i % 2) * .0006, -.19 + r() * .12], [.022 + r() * .03, .014, .018 + r() * .02], matte(i % 3 ? '#dcd2b4' : '#c8bc9c'))
    b.rotation.y = r() * 3
  }

  // Pink and lilac flower parts heaped on the right.
  heap(g, 620, [.024, .0035, .015], ['#e4b8cc', '#d89ab8', '#f0d8e0', '#c8a0c8', '#eee4e4'], q => {
    const a = q() * 6.28, far = Math.sqrt(q()) * .13
    return [.22 + Math.cos(a) * far * .8, TABLE + .006 + q() * .09 * (1 - far / .14), .07 + Math.sin(a) * far]
  }, 72)

  // Flat lidded boxes stacked at the far end on a red-painted stand, a white bottle above them.
  const red = glossy({ color: '#b83818' }, .3)
  rod(g, [-.25, TABLE, .16], [-.25, TABLE + .09, .16], .015, red, 10)
  const stack = place(g, new T.Group(), -.21, TABLE + .09, .13, .12)
  for (let i = 0; i < 3; i++) {
    const y = i * .036, x = (r() - .5) * .014, turn = (r() - .5) * .12
    const tray = place(stack, new T.Group(), x, y, 0, turn)
    box(tray, [0, .015, 0], [.22, .03, .16], red)
    box(tray, [0, .032, 0], [.19, .004, .13], matte('#e4d8b0'))
    box(tray, [0, .0344, 0], [.08, .0008, .05], matte('#c46a28'))
  }
  const white = glossy({ color: '#e8e6de' }, .4)
  const bottle = [[0, 0], [.028, 0], [.03, .012], [.03, .1], [.014, .13], [.012, .165], [.016, .17], [0, .172]].map(([x, y]) => new T.Vector2(x, y))
  place(g, new T.Mesh(new T.LatheGeometry(bottle, 20), white), -.17, TABLE + .09 + .108, .12)

  const seat = matte('#6a3e20', .55)
  stool(g, -.52, -.1, .42, seat, .3)
  stool(g, .12, .16, .34, dark, -.1)
  return g
}
