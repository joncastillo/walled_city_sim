import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { aged } from '../../../../../materials/oxidation'

// What makes the welded cage read as built and lived in. Same frame as homeCage: the wall is z = 0, out is -z,
// the floor plate's top is y = .62 and the front bars stand at z = -.79.

// A corrugated sheet roof, falling a little away from the wall, with an uneven front edge.
export function cageRoof(g: T.Group) {
  const sheet = new T.PlaneGeometry(2.9, .93, 304, 4).rotateX(-Math.PI / 2)
  const p = sheet.attributes.position, r = random(57)
  const ragged = Array.from({ length: 39 }, () => (r() - .5) * .022)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), rib = Math.max(0, Math.floor((x + 1.45) / .076))
    const out = .465 - z
    p.setXYZ(i, x, 2.335 - out * .055 + .012 * Math.sin(x * Math.PI * 2 / .076), z - .465 + (out > .92 ? ragged[rib % 39] : 0))
  }
  sheet.computeVertexNormals()
  const tin = aged('#6f6d64').clone()
  tin.side = T.DoubleSide
  g.add(new T.Mesh(sheet, tin))
}

export function cageFittings(g: T.Group, metal: T.Material, rail: T.Material) {
  const rust = aged('#7a4b2c'), r = random(83)
  const bolt = (x: number, y: number, z: number) => rod(g, [x, y, z], [x, y, z - .012], .009, rust, 6)
  // Flange plates where the frame and its braces are anchored to the wall.
  for (const x of [-1.34, 1.34]) for (const y of [.12, .65, 1.05, 1.85, 2.24]) {
    box(g, [x, y, -.006], [.075, .085, .01], rust)
    for (const dy of [-.026, .026]) bolt(x, y + dy, -.011)
  }
  // Angle iron under the floor plate: two along it and joists across.
  for (const z of [-.775, -.05]) box(g, [0, .535, z], [2.72, .045, .03], rail)
  for (let x = -1.34; x <= 1.35; x += .447) box(g, [x, .537, -.41], [.03, .04, .74], rail)
  // Weld beads where the bars cross the rails.
  const bead = new T.OctahedronGeometry(.0125, 1)
  for (let i = -10; i <= 10; i++) for (const y of [.65, 1.05, 1.85, 2.24]) {
    const weld = new T.Mesh(bead, rust)
    weld.position.set(i * .134 + (r() - .5) * .006, y + (r() - .5) * .008, -.8)
    weld.scale.set(1, .8 + r() * .5, .7)
    g.add(weld)
  }
  // A hinged hatch in the front, the way out in a fire, shut with a brass padlock.
  for (const x of [.335, .87]) box(g, [x, 1.45, -.806], [.026, .83, .016], metal)
  for (const y of [1.05, 1.85]) box(g, [.6025, y, -.806], [.56, .026, .016], metal)
  for (const y of [1.17, 1.73]) rod(g, [.335, y - .04, -.82], [.335, y + .04, -.82], .012, rust, 8)
  box(g, [.875, 1.45, -.818], [.075, .022, .008], rust)
  box(g, [.888, 1.385, -.828], [.042, .05, .018], aged('#9a7a3a'))
  const shackle = new T.Mesh(new T.TorusGeometry(.015, .004, 6, 14, Math.PI), aged('#9a9a92'))
  shackle.position.set(.888, 1.41, -.828)
  g.add(shackle)
  // Hooks that carry the drying pole, and a second thin pole outside the bars.
  for (const x of [-1.33, 1.33]) wire(g, [[x, 1.99, -.48], [x, 1.93, -.46], [x, 1.922, -.48], [x, 1.94, -.502]], .004, rust)
  rod(g, [-1.52, 1.035, -.835], [1.47, 1.06, -.835], .013, '#9a8356', 8)
  for (const x of [-1.07, -.13, .2, 1.21]) rod(g, [x, 1.028, -.835], [x, 1.068, -.835], .016, '#4a3a26', 8)
  // On the floor: an enamel wash basin with a red lip, and a low stool.
  const enamel = new T.MeshStandardMaterial({ color: '#c9c6b8', roughness: .3, side: T.DoubleSide })
  const basin = new T.Mesh(new T.LatheGeometry([[0, 0], [.12, 0], [.165, .075], [.178, .078]].map(([x, y]) => new T.Vector2(x, y)), 28), enamel)
  basin.position.set(.93, .624, -.45)
  g.add(basin)
  const lip = new T.Mesh(new T.TorusGeometry(.178, .007, 6, 28), new T.MeshStandardMaterial({ color: '#8c2a22', roughness: .35 }))
  lip.rotation.x = Math.PI / 2
  lip.position.set(.93, .702, -.45)
  g.add(lip)
  const wood = aged('#7b5c3a')
  box(g, [.38, .84, -.3], [.27, .028, .2], wood)
  for (const x of [-.1, .1]) for (const z of [-.06, .06]) rod(g, [.38 + x, .83, -.3 + z], [.38 + x * 1.3, .622, -.3 + z * 1.35], .012, wood, 6)
  wallStains(g)
}

// Shade held under the roof and behind the floor, and rust washed down the wall from every anchor.
function wallStains(g: T.Group) {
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
  })
  // The plane stands just off the wall and faces out, so its left is the frame's +x.
  const stains = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false }))
  stains.position.set(0, top - h / 2, -.014)
  stains.rotation.y = Math.PI
  g.add(stains)
}
