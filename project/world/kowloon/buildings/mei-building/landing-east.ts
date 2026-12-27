// The east wall of the 4/F landing: the window at its street end and what twenty years have left round it. No record
// or photograph of this wall is in the project notes, so everything here is inferred. Added after the floor was
// baked, so it is lit live.
import * as T from 'three'
import { photoParts, type PhotoFinish } from '../../../../components/architecture/b1-parts/photo'
import { revealCasement } from '../../../../components/architecture/reveal-casement'
import { random } from '../../../../../engine/objects'
import { tag } from '../../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { floorPlan, rect } from './layout'
import { landing } from './rooms/landing'
import { floorY, inner } from './plan'

const storey = 4

const finishes: Record<string, PhotoFinish> = {
  'l4-render': ['cracked_concrete_wall', '#8d8678', .96],
  'l4-skirting': ['concrete_floor_worn_001', '#77726a', .92],
  'l4-flake': ['plastered_wall', '#c4bea9', .95],
  'l4-pipe': ['rusty_metal_02', '#8b877b', .58, .5],
  'l4-iron': ['rusty_metal_02', '#7c6c5a', .7, .45],
  'l4-bakelite': ['rusty_metal_02', '#3a2a20', .4, .1],
  'l4-tin': ['rusty_metal_02', '#c2bcab', .42, .65],
  'l4-rag': ['plastered_wall', '#8a7a68', 1],
}

// Dirt that only darkens: white leaves the wall under it as it is, whatever lights it.
const dirt = (map: T.Texture) => new T.MeshBasicMaterial({ map, transparent: true, premultipliedAlpha: true,
  blending: T.MultiplyBlending, depthWrite: false, toneMapped: false, fog: false,
  polygonOffset: true, polygonOffsetFactor: -2 })

type Opening = { from: number, to: number, sill: number, head: number }

function wallDirt(long: number, high: number, hole: Opening) {
  const px = 360
  return canvasMap(Math.round(long * px), Math.round(high * px), c => {
    const r = random(4041), w = long * px, h = high * px
    const x = (m: number) => m * px, y = (m: number) => h - m * px
    c.fillStyle = '#fff'
    c.fillRect(0, 0, w, h)
    const blot = (cx: number, cy: number, rx: number, ry: number, colour: string, alpha: number) => {
      c.save()
      c.translate(cx, cy)
      c.scale(rx, ry)
      const soft = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      soft.addColorStop(0, `rgba(${colour},${alpha})`)
      soft.addColorStop(.65, `rgba(${colour},${alpha * .55})`)
      soft.addColorStop(1, `rgba(${colour},0)`)
      c.fillStyle = soft
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    // Smoke under the ceiling, mop splash and damp at the foot, shade packed into both corners.
    for (let i = 0; i < 70; i++) blot(r() * w, r() * x(.12), x(.08 + r() * .2), x(.05 + r() * .15), '92,78,52', .22)
    for (let i = 0; i < 90; i++) blot(r() * w, y(r() * r() * .3), x(.04 + r() * .14), x(.03 + r() * .13), '70,62,42', .34)
    for (const edge of [0, w]) for (let i = 0; i < 24; i++) blot(edge, r() * h, x(.05 + r() * .06), x(.15 + r() * .2), '80,70,50', .2)
    // Shoulders and hands rub a grey-brown band past the stair end.
    for (let i = 0; i < 45; i++) blot(x(r() * r() * .32), y(1.15 + (r() - .5) * .55), x(.03 + r() * .08), x(.02 + r() * .07), '84,66,42', .24)
    // Rain past the sill: brown runs from both ends, ragged, and a wet bloom under the middle.
    for (const [end, drop] of [[hole.from - .03, .72], [hole.to + .03, .9]]) {
      for (let k = 0; k < 16; k++) {
        let at = x(end + (r() - .5) * .08)
        const length = x(drop * (.25 + r() * .75)), start = y(hole.sill - .04)
        c.strokeStyle = `rgba(${k % 3 ? '104,78,42' : '58,48,30'},${.1 + r() * .24})`
        c.lineWidth = 1 + r() * r() * 9
        c.beginPath()
        c.moveTo(at, start)
        for (let d = 14; d < length; d += 14) c.lineTo(at += (r() - .5) * 4, start + d)
        c.stroke()
      }
      blot(x(end), y(hole.sill - .08), x(.11), x(.14), '92,72,40', .45)
    }
    for (let i = 0; i < 26; i++) blot(x(hole.from + r() * (hole.to - hole.from)), y(hole.sill - .05 - r() * r() * .35), x(.04 + r() * .1), x(.02 + r() * .08), '112,92,54', .2)
    // A leak through the slab above, dried in rings.
    const lx = x(.2), ly = x(.02)
    for (const [size, alpha] of [[.34, .2], [.23, .24], [.12, .3]]) {
      blot(lx, ly, x(size), x(size * .85), '150,112,56', alpha)
      c.strokeStyle = `rgba(116,82,38,${alpha + .15})`
      c.lineWidth = 2.5
      c.beginPath()
      for (let i = 0; i <= 40; i++) {
        const a = i / 40 * Math.PI, far = x(size) * (.82 + r() * .16)
        c.lineTo(lx + Math.cos(a) * far, ly + Math.sin(a) * far * .85)
      }
      c.stroke()
    }
    // Black mould low down and fine cracks running off the head of the opening.
    for (let i = 0; i < 700; i++) {
      const low = r() * r() * .42, side = r() < .5 ? r() * r() * .4 : long - r() * r() * .4
      c.fillStyle = `rgba(34,40,28,${.15 + r() * .5})`
      c.beginPath()
      c.arc(x(side), y(.11 + low), .5 + r() * r() * 3.5, 0, 7)
      c.fill()
    }
    for (const [from, way] of [[hole.from, -1], [hole.to, 1]]) {
      let cx = x(from + way * .035), cy = y(hole.head + .03)
      c.strokeStyle = 'rgba(70,62,48,.7)'
      c.lineWidth = 1.3
      c.beginPath()
      c.moveTo(cx, cy)
      for (let i = 0; i < 9; i++) c.lineTo(cx += way * r() * 15, cy -= (r() - .15) * 15)
      c.stroke()
    }
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = `rgba(66,54,36,${r() * .22})`
      c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2)
    }
    // Nothing darkens the daylight in the opening.
    c.fillStyle = '#fff'
    c.fillRect(x(hole.from), y(hole.head), x(hole.to - hole.from), x(hole.head - hole.sill))
  })
}

// The dirt the broom leaves in the angle with the floor. The wall is at the top of the picture.
function floorDirt() {
  return canvasMap(512, 64, c => {
    const r = random(4042)
    c.fillStyle = '#fff'
    c.fillRect(0, 0, 512, 64)
    const edge = c.createLinearGradient(0, 0, 0, 64)
    edge.addColorStop(0, 'rgba(38,30,18,.8)')
    edge.addColorStop(.35, 'rgba(60,50,32,.35)')
    edge.addColorStop(1, 'rgba(60,50,32,0)')
    c.fillStyle = edge
    c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 600; i++) {
      c.fillStyle = `rgba(30,24,14,${r() * .55})`
      c.fillRect(r() * 512, r() * r() * 56, 1 + r() * 3, 1 + r() * 2)
    }
  })
}

const named = new Map<string, T.MeshStandardMaterial>()
let wallSkin: T.MeshBasicMaterial | undefined, floorSkin: T.MeshBasicMaterial | undefined

export function landingEast(parent: T.Object3D) {
  const placed = floorPlan(storey).find(p => p.name === landing.name)
  const hole = placed?.room.windows.find(w => w.side === 'east')
  if (!placed || !hole) return
  const a = rect(placed), long = a.south - a.north, high = floorY(storey + 1) - .2 - floorY(storey)

  // In this group x runs south from the north corner, y up from the floor and z out of the wall into the landing.
  const g = tag(new T.Group(), 'home-walls')
  g.position.set(inner.east, floorY(storey), a.north)
  g.rotation.y = -Math.PI / 2
  g.userData.storey = storey
  parent.add(g)

  const stock = (name: string) => {
    let finish = named.get(name)
    if (!finish) {
      finish = new T.MeshStandardMaterial()
      finish.name = name
      named.set(name, finish)
    }
    return finish
  }
  const add = (geometry: T.BufferGeometry, material: T.Material | string) => {
    const mesh = new T.Mesh(geometry, typeof material === 'string' ? stock(material) : material)
    mesh.receiveShadow = true
    g.add(mesh)
    return mesh
  }
  const slab = (name: string, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) =>
    add(new T.BoxGeometry(w, h, d).rotateZ(tilt).translate(x, y, z), name)
  const tube = (name: string, points: [number, number, number][], radius: number) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', .1), points.length * 12, radius, 10), name)
  const r = random(4043)

  const casement = revealCasement(g, { width: hole.to - hole.from, height: hole.head - hole.sill })
  casement.position.set((hole.from + hole.to) / 2, hole.sill, 0)
  tag(casement, 'room-window')

  // Where damp has thrown off the plaster the render shows, ragged, with flakes still hanging at its lip.
  const blown = (cx: number, cy: number, rx: number, ry: number) => {
    const points = Array.from({ length: 23 }, (_, i) => {
      const angle = i / 23 * Math.PI * 2, far = .65 + r() * .45
      return new T.Vector2(cx + Math.cos(angle) * rx * far, cy + Math.sin(angle) * ry * far)
    })
    add(new T.ShapeGeometry(new T.Shape(points)).translate(0, 0, .0015), 'l4-render')
    for (let i = 0; i < points.length; i += 2) {
      const p = points[i]
      slab('l4-flake', p.x, p.y, .004 + r() * .003, .012 + r() * .022, .008 + r() * .014, .0018, r() * 3)
    }
  }
  blown(hole.to + .06, .36, .15, .17)
  blown(.2, .21, .17, .09)
  blown(hole.from + .28, .52, .08, .06)

  // A cement skirting run in lengths, one corner broken off, and what has fallen from the wall lying by it.
  for (const [from, to, tall] of [[0, .47, .11], [.474, .98, .105], [.984, 1.19, .065], [1.194, long, .11]])
    slab('l4-skirting', (from + to) / 2, tall / 2, .008, to - from, tall, .016)
  for (let i = 0; i < 46; i++) {
    const size = .006 + r() * r() * .024
    slab(i % 3 ? 'l4-flake' : 'l4-render', .03 + r() * (long - .06), size * .18, .025 + r() * r() * .12, size, size * .35, size * .75, (r() - .5) * .3)
  }

  // A water riser and a thinner branch in the south corner, on rusted saddles, weeping at the joint.
  const riser = long - .1, branch = long - .17
  tube('l4-pipe', [[riser, 0, .034], [riser, high, .034]], .022)
  tube('l4-pipe', [[branch, 0, .024], [branch, 1.5, .024], [branch, 1.6, .034], [riser, 1.64, .034]], .012)
  for (const y of [.28, 1.08, 1.98]) {
    slab('l4-iron', riser, y, .03, .072, .022, .06)
    slab('l4-iron', branch, y + .07, .019, .046, .016, .038)
  }
  for (const y of [.55, 1.64, 2.3]) add(new T.CylinderGeometry(.029, .029, .05, 6).translate(riser, y, .034), 'l4-iron')

  // Surface conduit over the window to its round box, the cable sagging where a clip has gone.
  const run = hole.head + .17
  tube('l4-pipe', [[0, run, .012], [long - .25, run, .012], [long - .22, run + .05, .012], [long - .22, high, .012]], .009)
  for (const x of [.12, .55, 1.02]) slab('l4-iron', x, run, .009, .014, .034, .018)
  add(new T.CylinderGeometry(.04, .043, .034, 20).rotateX(Math.PI / 2).translate(.3, run, .017), 'l4-bakelite')
  tube('l4-bakelite', [[.32, run + .02, .026], [.5, run - .035, .022], [.78, run + .022, .024], [1.02, run + .012, .022], [long - .22, run + .09, .022], [long - .2, high, .02]], .004)

  // Left on the sill: an empty milk tin and a cloth that has dried over the edge.
  const ledge = hole.sill + .008, tin = hole.to - .09
  add(new T.CylinderGeometry(.033, .033, .08, 20, 1, true).translate(tin, ledge + .04, .018), 'l4-tin')
  add(new T.CircleGeometry(.033, 20).rotateX(-Math.PI / 2).translate(tin, ledge + .004, .018), 'l4-tin')
  for (const y of [.004, .078]) add(new T.TorusGeometry(.033, .0022, 6, 24).rotateX(Math.PI / 2).translate(tin, ledge + y, .018), 'l4-tin')
  const cloth = new T.PlaneGeometry(.15, .2, 14, 16), at = cloth.attributes.position
  for (let i = 0; i < at.count; i++) {
    // The first stretch lies on the sill; the rest falls past the lip.
    const along = .1 - at.getY(i), u = at.getX(i), fold = Math.sin(u * 95 + along * 30)
    const over = Math.max(0, along - .07)
    at.setXYZ(i, hole.from + .2 + u * (1 - over), ledge + .006 + fold * .003 - over,
      Math.min(along - .014, .058) + (over ? .004 + fold * .006 * Math.min(1, over * 12) : 0))
  }
  cloth.computeVertexNormals()
  add(cloth, 'l4-rag')
  // Seen from below as well as above.
  add(cloth.clone().setIndex([...cloth.index!.array].reverse()), 'l4-rag').geometry.computeVertexNormals()

  photoParts(g, finishes)

  wallSkin ??= dirt(wallDirt(long, high, hole))
  add(new T.PlaneGeometry(long, high).translate(long / 2, high / 2, .003), wallSkin)
  floorSkin ??= dirt(floorDirt())
  add(new T.PlaneGeometry(long, .2).rotateX(-Math.PI / 2).translate(long / 2, .003, .1), floorSkin)

  // Added after the light was baked, and the bake reads this flag mesh by mesh.
  g.traverse(o => { o.userData.excludeFromBake = true })
}
