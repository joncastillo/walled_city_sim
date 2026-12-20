import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { box, rod, random } from '../../../engine/objects'

// Where the factory's workers sleep, along the wall the room was widened by, after study-6: a red steel tube bunk with a
// checked sheet, a flowered quilt, bags on hooks and tins underneath. Model frame: x runs into the shop, z across it, and
// the wall's face is at z .465.
const cloth = (seed: number, ground: string, ink: string, check: boolean) => new T.MeshLambertMaterial({ map: canvasMap(128, 128, c => {
  const r = random(seed)
  c.fillStyle = ground; c.fillRect(0, 0, 128, 128)
  c.fillStyle = ink
  if (check) { c.globalAlpha = .55; for (let i = 0; i < 128; i += 32) { c.fillRect(i, 0, 16, 128); c.fillRect(0, i, 128, 16) } }
  else for (let i = 0; i < 42; i++) { const x = r() * 128, y = r() * 128; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + Math.cos(k * 1.26) * 4, y + Math.sin(k * 1.26) * 4, 3, 0, 7); c.fill() } }
  c.globalAlpha = .12; c.fillStyle = '#2a2016'
  for (let i = 0; i < 260; i++) c.fillRect(r() * 128, r() * 128, 2 + r() * 8, 1 + r() * 3)
}), side: T.DoubleSide })

export function noodleBeds(model: T.Group) {
  const frame = '#6e1f1a', wood = '#5a4330'
  const sheet = cloth(61, '#b9b7aa', '#38598a', true), quilt = cloth(62, '#a3512a', '#d8b98a', false), blanket = cloth(63, '#4f6a55', '#c9c2a0', true)
  const soft = (at: [number, number, number], size: [number, number, number], mat: T.Material, turn = 0) => {
    const mesh = new T.Mesh(new T.SphereGeometry(.5, 16, 10), mat)
    mesh.position.set(...at); mesh.scale.set(...size); mesh.rotation.y = turn
    model.add(mesh)
  }
  const x0 = 3.45, x1 = 5.37, z0 = -.27, z1 = .43, mid = (x0 + x1) / 2
  for (const x of [x0, x1]) for (const z of [z0, z1]) rod(model, [x, 0, z], [x, 1.78, z], .022, frame, 8)
  for (const y of [.4, 1.36]) {
    for (const z of [z0, z1]) rod(model, [x0, y, z], [x1, y, z], .02, frame, 8)
    for (const x of [x0, x1]) for (const up of [0, .26]) rod(model, [x, y + up, z0], [x, y + up, z1], .016, frame, 8)
    box(model, [mid, y + .02, .08], [x1 - x0, .03, z1 - z0], wood)
    box(model, [mid, y + .07, .08], [x1 - x0 - .06, .07, z1 - z0 - .04], sheet)
    soft([x1 - .26, y + .15, .08], [.34, .13, .5], cloth(64, '#c4a878', '#7a3c2c', true))
  }
  soft([3.95, .55, .12], [.85, .2, .5], quilt, .12)
  soft([3.75, .6, .02], [.45, .16, .4], quilt, -.3)
  soft([3.9, 1.52, .14], [.7, .24, .46], blanket)
  for (let k = 0; k < 4; k++) rod(model, [x0 + .02, .42 + k * .26, z0 - .02], [x0 + .28, .42 + k * .26, z0 - .02], .012, frame, 6) // ladder
  rod(model, [x0 + .28, 0, z0 - .02], [x0 + .28, 1.45, z0 - .02], .014, frame, 6)
  // A faded curtain drawn part way along the lower bunk.
  const curtain = new T.PlaneGeometry(.82, .9, 24, 1), p = curtain.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 46) * .028)
  curtain.computeVertexNormals()
  const hung = new T.Mesh(curtain, cloth(65, '#8f8a72', '#5d6b55', false))
  hung.position.set(x1 - .44, .86, z0 - .03)
  model.add(hung)
  rod(model, [x0, 1.33, z0 - .03], [x1, 1.33, z0 - .03], .007, '#8d8f88', 6)
  // Under the bed: tins, a bottle and an enamel basin.
  for (let k = 0; k < 6; k++) rod(model, [3.7 + k * .2, 0, .24 - (k % 2) * .13], [3.7 + k * .2, .14 + (k % 3) * .04, .24 - (k % 2) * .13], .055, ['#8d8f88', '#8c2a20', '#77683f'][k % 3], 10)
  rod(model, [5.05, 0, .02], [5.05, .07, .02], .15, '#b9bcb2', 18)
  // Hooks with work clothes and plastic bags.
  box(model, [2.62, 1.72, .45], [1.2, .05, .025], wood)
  const shirt = (x: number, colour: string, tall: number) => {
    const s = new T.Shape([[-.09, 0], [-.2, -.08], [-.17, -.2], [-.12, -.17], [-.14, -tall], [.13, -tall + .03], [.12, -.17], [.17, -.21], [.2, -.07], [.08, 0]].map(([a, b]) => new T.Vector2(a, b)))
    const mesh = new T.Mesh(new T.ExtrudeGeometry(s, { depth: .025, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1 }), new T.MeshLambertMaterial({ color: colour }))
    mesh.position.set(x, 1.68, .41)
    model.add(mesh)
  }
  shirt(2.2, '#9a978a', .66); shirt(2.6, '#34455e', .72)
  for (const [x, colour, y] of [[2.98, '#a5453f', 1.45], [3.14, '#c2a94e', 1.36]] as const) {
    soft([x, y, .39], [.18, .25, .13], new T.MeshLambertMaterial({ color: colour }))
    rod(model, [x, y + .1, .39], [x, 1.72, .44], .004, '#cfc8b4', 4)
  }
  // A small shelf: mugs, a tin and a clock.
  box(model, [2.55, 2.03, .39], [.7, .025, .15], wood)
  for (let k = 0; k < 3; k++) rod(model, [2.3 + k * .13, 2.04, .38], [2.3 + k * .13, 2.13, .38], .038, ['#d9d6c8', '#3f6b52', '#d9d6c8'][k], 12)
  box(model, [2.75, 2.11, .39], [.13, .13, .07], '#8c2a20')
  box(model, [2.75, 2.11, .352], [.09, .09, .004], '#d9d6c8')
  // A stool with the thermos, and two pairs of slippers on the floor.
  box(model, [3.0, .43, .28], [.26, .035, .26], wood)
  for (const x of [2.9, 3.1]) for (const z of [.18, .38]) rod(model, [x, 0, z], [x, .42, z], .016, wood, 6)
  rod(model, [3.0, .45, .28], [3.0, .77, .28], .065, '#a5453f', 14)
  rod(model, [3.0, .77, .28], [3.0, .83, .28], .045, '#b9bcb2', 12)
  for (const [x, z, turn, colour] of [[2.3, .28, .2, '#31574a'], [2.45, .3, -.1, '#31574a'], [2.62, .22, .35, '#6b3a2c'], [2.75, .25, .15, '#6b3a2c']] as const) {
    const sole = box(model, [x, .015, z], [.09, .025, .23], colour)
    sole.rotation.y = turn
    const strap = box(model, [x, .045, z - .02], [.095, .03, .05], '#1e1b18')
    strap.rotation.y = turn
  }
}
