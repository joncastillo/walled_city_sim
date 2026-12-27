import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { aged } from '../../../../../materials/oxidation'
import { reclaimed } from '../../../../../materials/reclaimed'

// The ironwork and belongings that make the welded cage read as built and lived in. Same frame as homeCage: the wall is z = 0, out is -z,
// the floor plate's top is y = .62 and the front bars stand at z = -.79.

export type Opening = [left: number, right: number, sill: number, head: number]

export function cageFittings(g: T.Group, metal: T.Material, rail: T.Material, opening: Opening) {
  const rust = aged('#7a4b2c')
  const bolt = (x: number, y: number, z: number) => rod(g, [x, y, z], [x, y, z - .012], .009, rust, 6)
  // Flange plates where the frame and its braces are anchored to the wall.
  for (const x of [-1.34, 1.34]) for (const y of [.12, .65, 1.05, 1.85, 2.24]) {
    box(g, [x, y, -.006], [.075, .085, .01], rust)
    for (const dy of [-.026, .026]) bolt(x, y + dy, -.011)
  }
  // Angle iron under the floor plate: two along it and joists across.
  for (const z of [-.775, -.05]) box(g, [0, .535, z], [2.72, .045, .03], rail)
  for (let x = -1.34; x <= 1.35; x += .447) box(g, [x, .537, -.41], [.03, .04, .74], rail)
  // A hinged hatch in the front, the way out in a fire, shut with a brass padlock.
  for (const x of [.335, .87]) box(g, [x, 1.45, -.806], [.026, .83, .016], metal)
  for (const y of [1.05, 1.85]) box(g, [.6025, y, -.806], [.56, .026, .016], metal)
  for (const y of [1.17, 1.73]) rod(g, [.335, y - .04, -.82], [.335, y + .04, -.82], .012, rust, 8)
  box(g, [.875, 1.45, -.818], [.075, .022, .008], rust)
  box(g, [.888, 1.385, -.828], [.042, .05, .018], aged('#9a7a3a'))
  const shackle = new T.Mesh(new T.TorusGeometry(.015, .004, 6, 14, Math.PI), aged('#9a9a92'))
  shackle.position.set(.888, 1.41, -.828)
  g.add(shackle)
  // Hooks that carry the drying pole, each over a flat welded across the side bars, and a second thin pole outside.
  for (const x of [-1.34, 1.34]) box(g, [x, 1.99, -.455], [.012, .018, .15], metal)
  for (const x of [-1.33, 1.33]) wire(g, [[x, 1.99, -.48], [x, 1.93, -.46], [x, 1.922, -.48], [x, 1.94, -.502]], .004, rust)
  rod(g, [-1.52, 1.035, -.835], [1.47, 1.06, -.835], .013, '#9a8356', 8)
  for (const x of [-1.07, -.13, .2, 1.21]) rod(g, [x, 1.028, -.835], [x, 1.068, -.835], .016, '#4a3a26', 8)
  // On the floor: an enamel wash basin with a red lip, and a low stool.
  const enamel = new T.MeshStandardMaterial({ color: '#c9c6b8', roughness: .3, side: T.DoubleSide })
  const basin = new T.Mesh(new T.LatheGeometry([[0, 0], [.12, 0], [.165, .075], [.178, .078]].map(([x, y]) => new T.Vector2(x, y)), 28), enamel)
  basin.position.set(.75, .616, -.24)
  g.add(basin)
  const lip = new T.Mesh(new T.TorusGeometry(.178, .007, 6, 28), new T.MeshStandardMaterial({ color: '#8c2a22', roughness: .35 }))
  lip.rotation.x = Math.PI / 2
  lip.position.set(.75, .694, -.24)
  g.add(lip)
  const wood = reclaimed(2)
  box(g, [.3, .834, -.2], [.27, .028, .2], wood)
  for (const x of [-.1, .1]) for (const z of [-.06, .06]) rod(g, [.3 + x, .824, -.2 + z], [.3 + x * 1.3, .616, -.2 + z * 1.35], .012, wood, 6)
  wallStains(g, opening)
}

// Shade held under the roof and behind the floor, and rust washed down the wall from every anchor.
function wallStains(g: T.Group, [left, right, sill, head]: Opening) {
  const w = 3.1, h = 3, top = 2.4, r = random(131)
  const map = canvasMap(512, 512, c => {
    const x = (m: number) => (m / w + .5) * 512, y = (m: number) => (top - m) / h * 512
    for (const [from, to, alpha] of [[2.3, 1.75, .5], [.6, .08, .62]]) {
      const shade = c.createLinearGradient(0, y(from), 0, y(to))
      shade.addColorStop(0, `rgba(6,5,3,${alpha})`)
      shade.addColorStop(1, 'rgba(6,5,3,0)')
      c.fillStyle = shade
      c.fillRect(x(-1.38), y(from), x(1.38) - x(-1.38), y(to) - y(from))
    }
    const anchors = [[-1.34, .1], [1.34, .1], [-1.34, .6], [1.34, .6]]
    for (let i = 0; i < 9; i++) anchors.push([(r() - .5) * 2.6, .55])
    for (const [ax, ay] of anchors) for (let k = 0; k < 7; k++) {
      const length = .08 + r() ** 2 * .65, px = x(ax) + (r() - .5) * 16
      const run = c.createLinearGradient(0, y(ay), 0, y(ay - length))
      run.addColorStop(0, `rgba(108,54,22,${.25 + r() * .4})`)
      run.addColorStop(1, 'rgba(108,54,22,0)')
      c.fillStyle = run
      c.fillRect(px, y(ay), 1 + r() * 3.5, length / h * 512)
    }
    // Nothing is painted over the window: there is no wall there to stain. The canvas runs from the frame's +x.
    c.clearRect(x(-right), y(head), x(-left) - x(-right), y(sill) - y(head))
  })
  // The plane stands just off the wall and faces out, so its left is the frame's +x.
  const stains = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false }))
  stains.position.set(0, top - h / 2, -.014)
  stains.rotation.y = Math.PI
  g.add(stains)
}
