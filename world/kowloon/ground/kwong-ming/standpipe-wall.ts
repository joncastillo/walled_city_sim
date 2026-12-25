import * as T from 'three'
import { box, rod, wire, random, type XYZ } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { shadeLift } from '../../../../components/architecture/self-light'
import { hose } from '../../../../components/plumbing/rubber-hose'
import { coupling } from '../../../../components/plumbing/pipe-fittings'
import { tiedRag } from '../../../../components/plumbing/tied-rag'
import { coatHanger } from '../../../../components/household/coat-hanger'
import { wirePanel } from '../../../../components/props/wire-panel'
import { rubble } from '../../../../components/props/worn-stone'
import { boardDepth, paintedBoard } from '../../../../components/signs/painted-board'
import { wellColumns } from '../../../../components/signs/well-notice'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { wallFinish } from '../../../../materials/wall-finish'

// The right-hand wall of the standpipe as study-14 shows it: the strip of the back wall beside the gate, with its
// boards, the mesh and hose hung in front of them, the pipes at its corner and the Urban Services warning.
// Everything is in the standpipe's own frame: the plaster faces -z, and screen right is -x.
const left = -1.117, right = -1.943, face = .87

// Grime on the render: soot under the slab, damp off the floor, a crack between the red columns, chips and pits.
function weather(c: CanvasRenderingContext2D) {
  const r = random(1402), { width: W, height: H } = c.canvas
  const at = (x: number, y: number) => [(left - x) / (left - right) * W, (1 - y / 3) * H]
  const blot = (x: number, y: number, size: number, tone: string, stretch = 1) => {
    c.save(); c.translate(x, y); c.scale(1, stretch)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, size)
    g.addColorStop(0, `rgba(${tone})`); g.addColorStop(1, `rgba(${tone.slice(0, tone.lastIndexOf(','))},0)`)
    c.fillStyle = g; c.fillRect(-size, -size, size * 2, size * 2); c.restore()
  }
  for (let i = 0; i < 90; i++) blot(r() * W, r() * H, 14 + r() * 56, i % 4 ? '92,74,56,.14' : '214,200,180,.16', .6 + r() * 1.6)
  for (let i = 0; i < 60; i++) blot(r() * W, H - r() * r() * 380, 16 + r() * 50, '58,46,32,.3', .5 + r())
  for (let i = 0; i < 24; i++) blot(r() * W, r() * r() * 190, 20 + r() * 60, '40,32,22,.3', .5 + r())
  for (let i = 0; i < 5200; i++) {
    c.fillStyle = i % 3 ? `rgba(60,46,34,${r() * .4})` : `rgba(236,224,206,${r() * .35})`
    c.fillRect(r() * W, r() * H, .6 + r() * r() * 3, .6 + r() * r() * 3)
  }
  // Damp runs.
  for (let i = 0; i < 22; i++) {
    const x = r() * W, y = r() * H * .7, long = 60 + r() * 260
    const g = c.createLinearGradient(0, y, 0, y + long)
    g.addColorStop(0, 'rgba(66,48,30,0)'); g.addColorStop(.3, 'rgba(66,48,30,.14)'); g.addColorStop(1, 'rgba(66,48,30,0)')
    c.fillStyle = g; c.fillRect(x, y, 2 + r() * 9, long)
  }
  const crack = (points: number[][], wide: number) => {
    for (const [d, tone] of [[1.5, 'rgba(232,220,200,.5)'], [0, 'rgba(44,32,22,.85)']] as const) {
      c.strokeStyle = tone; c.lineWidth = wide; c.beginPath()
      for (const [x, y] of points) c.lineTo(x + d, y)
      c.stroke()
    }
  }
  const line = (from: number[], to: number[], n: number) => Array.from({ length: n + 1 }, (_, i) =>
    at(from[0] + (to[0] - from[0]) * i / n + (r() - .5) * .012, from[1] + (to[1] - from[1]) * i / n))
  // The hairline that curves down between the two warning columns.
  crack(line([-1.87, 1.66], [-1.846, 1.52], 7).concat(line([-1.846, 1.52], [-1.865, 1.4], 6)), 1.4)
  crack(line([-1.68, 2.75], [-1.82, 2.3], 14), .8)
  // Pits with a lit lower lip, gathered above the warning and low down.
  for (const [x, y, n, spread] of [[-1.84, 1.93, 22, .09], [-1.82, .4, 46, .16], [-1.3, .25, 16, .12]]) for (let i = 0; i < n; i++) {
    const [u, v] = at(x + (r() - .5) * spread, y + (r() - .5) * spread), size = .8 + r() * r() * 5
    c.fillStyle = 'rgba(236,228,212,.75)'; c.beginPath(); c.ellipse(u, v + size * .5, size, size * .65, 0, 0, 7); c.fill()
    c.fillStyle = i % 4 ? 'rgba(46,35,25,.75)' : 'rgba(228,220,204,.85)'; c.beginPath(); c.ellipse(u, v, size, size * .62, r(), 0, 7); c.fill()
  }
}

export function standpipeWall(g: T.Group) {
  const facing = <O extends T.Object3D>(part: O, x: number, y: number, z: number) => {
    part.position.set(x, y, z)
    part.rotation.y = Math.PI
    g.add(part)
    return part
  }
  const plane = (w: number, h: number, map: T.Texture, extra: T.MeshStandardMaterialParameters = {}) =>
    new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .95, ...extra }))
  const from = (start: number, id: string) => { for (const part of g.children.slice(start)) tag(part, id) }

  // Coarse pinkish-grey render, with a smoother browner coat set back below the old board.
  let start = g.children.length
  const wide = left - right, middle = (left + right) / 2
  // 2 mm clear of the plane that the lintel slab's end face lies in (z = .89): they overlapped at the top.
  const render = box(g, [middle, 1.775, .878], [wide, 2.45, .02], wallFinish('cement', 97, '#dcc0a6', 1.3))
  const base = box(g, [middle, .275, .881], [wide, .548, .018], wallFinish('cement', 98, '#a88e74', 1.15))
  for (const part of [render, base]) shadeLift(part, .09)
  const grime = canvasMap(416, 1512, weather)
  facing(plane(wide, 3, grime), middle, 1.5, face - .002)
  // The wall turns toward the lane with the same stains and pits.
  const turned = plane(.84, 3, grime)
  turned.position.set(right, 1.5, .44)
  turned.rotation.y = Math.PI / 2
  g.add(turned)
  from(start, 'lane-standpipe-wall')

  // The boards: the furnishing company's sign, a second half behind the pipes and the weathered notice under both.
  const back = face - .004 - boardDepth / 2
  for (const [name, x, y, id] of [['wo-hing', -1.432, 2.215, 'lane-standpipe-sign'], ['side', -1.2, 1.99, 'lane-standpipe-side-sign'],
    ['notice', -1.443, 1.155, 'lane-standpipe-notice']] as const) tag(facing(paintedBoard(name), x, y, back), id)

  // The warning painted straight onto the plaster, round the corner from its first column.
  const red = canvasMap(256, 780, c => wellColumns(c, [[3, 42, 250], [2, 134, 92], [1, 214, 78]]))
  const lit = { map: red, depthWrite: true, alphaTest: .1, emissive: new T.Color('#ffffff'), emissiveMap: red, emissiveIntensity: .07 }
  tag(facing(plane(.25, .76, red, lit), -1.818, 1.315, face - .004), 'lane-sign-well-water')
  const first = canvasMap(128, 380, c => wellColumns(c, [[0, 64, 60]], 94))
  const corner = plane(.11, .33, first, { ...lit, map: first, emissiveMap: first })
  corner.position.set(right + .003, 1.53, .8)
  corner.rotation.y = Math.PI / 2
  g.add(tag(corner, 'lane-sign-well-water'))

  // Welded mesh hung in front of the boards, wired at its top corners, with a hose ring, a hanger and its cord.
  start = g.children.length
  facing(wirePanel(.5, .72, { bend: .045 }), -1.435, 1.55, .818)
  facing(wirePanel(.24, .55, { pitch: .045, upright: .045 }), -1.265, .295, .842)
  for (const [x, y] of [[-1.2, 1.9], [-1.665, 1.9]]) {
    wire(g, [[x, y - .012, .808], [x + .006, y + .012, .808], [x - .004, y + .034, .84], [x, y + .04, face - .002]], .0022, '#57504a')
    rod(g, [x, y + .04, face - .02], [x, y + .04, face], .004, aged('#5c4a3a'), 8)
    for (let i = 0; i < 3; i++) {
      const twist = new T.Mesh(new T.TorusGeometry(.009 + i * .002, .0016, 5, 12), aged('#6a645a'))
      twist.position.set(x + (i - 1) * .006, y - .004 * i, .808)
      twist.rotation.set(i * .5, i * .8, 0)
      g.add(twist)
    }
  }
  // A short chain at the outer corner.
  for (let i = 0; i < 6; i++) {
    const link = new T.Mesh(new T.TorusGeometry(.008, .0018, 5, 10), aged('#57504a'))
    link.position.set(-1.678 - Math.sin(i * .7) * .003, 1.885 - i * .0125, .796)
    link.rotation.y = i % 2 ? Math.PI / 2 : 0
    g.add(link)
  }
  from(start, 'lane-standpipe-mesh')

  // A white plastic bottle pushed in behind the mesh.
  const bottle = new T.Mesh(new T.LatheGeometry([[0, 0], [.036, .004], [.042, .02], [.042, .13], [.03, .16], [.013, .172], [.013, .19], [0, .192]]
    .map(([x, y]) => new T.Vector2(x, y)), 20), new T.MeshStandardMaterial({ color: '#cfccbe', roughness: .35 }))
  bottle.scale.z = .42
  bottle.rotation.z = -.2
  bottle.position.set(-1.44, 1.52, .844)
  g.add(tag(bottle, 'lane-standpipe-bottle'))

  start = g.children.length
  const hanger = coatHanger(.27)
  hanger.rotation.z = .08
  facing(hanger, -1.685, 1.79, .786)
  wire(g, [[-1.71, 1.64, .78], [-1.722, 1.46, .788], [-1.712, 1.24, .794], [-1.728, 1.02, .79]], .0034, '#cdc7b2')
  rod(g, [-1.728, 1.025, .79], [-1.731, .968, .79], .011, '#d9d5c6', 12)
  rod(g, [-1.731, .968, .79], [-1.732, .945, .79], .007, '#bcb6a4', 10)
  from(start, 'lane-standpipe-hanger')

  // The dark rubber: a tall arch slung from a ring on the mesh and a second run falling from it to the floor.
  start = g.children.length
  const ring = new T.Mesh(new T.TorusGeometry(.036, .007, 8, 26), aged('#3a3835'))
  ring.position.set(-1.425, 1.868, .792)
  g.add(ring)
  wire(g, [[-1.425, 1.9, .793], [-1.421, 1.93, .806], [-1.425, 1.945, .812]], .002, '#57504a')
  hose(g, [[-1.2, .02, .4], [-1.31, .3, .58], [-1.325, 1.05, .72], [-1.36, 1.66, .77], [-1.425, 1.84, .775], [-1.52, 1.67, .77],
    [-1.575, 1.05, .745], [-1.56, .45, .66], [-1.5, .06, .5], [-1.36, .02, .34]], .0175, '#3b3d3b', { joint: 0 })
  hose(g, [[-1.36, 1.85, .79], [-1.56, 1.7, .726], [-1.74, 1.25, .71], [-1.8, .72, .66], [-1.74, .24, .5], [-1.56, .02, .3], [-1.28, .02, .22]],
    .016, '#2f302e')
  from(start, 'lane-hoses')

  // Grey runs, a pale pole and the two pale elbows with their brass unions, held in clips at the corner.
  start = g.children.length
  const grey = aged('#8b8b83'), pale = new T.MeshStandardMaterial({ color: '#c6c1b0', roughness: .55, metalness: .15 })
  const bent = (points: XYZ[], radius: number, material: T.Material) => {
    const path = new T.CurvePath<T.Vector3>()
    for (let i = 1; i < points.length; i++) path.add(new T.LineCurve3(new T.Vector3(...points[i - 1]), new T.Vector3(...points[i])))
    for (let i = 1; i < points.length; i++) {
      rod(g, points[i - 1], points[i], radius, material, 14)
      if (i === points.length - 1) break
      const knuckle = new T.Mesh(new T.SphereGeometry(radius * 1.28, 14, 10), material)
      knuckle.position.set(...points[i])
      g.add(knuckle)
    }
  }
  rod(g, [-1.168, 0, .755], [-1.17, 3, .755], .016, grey, 14)
  rod(g, [-1.202, 0, .826], [-1.198, 3, .826], .019, aged('#6f716a'), 14)
  bent([[-1.14, 0, .79], [-1.14, 2.28, .79], [-1.06, 2.42, .79]], .018, pale)
  for (const y of [1.25, 1.72]) coupling(g, [-1.14, y, .79], 'y', .018)
  bent([[-1.262, 0, .735], [-1.258, 2.16, .735], [-1.19, 2.23, .72]], .0175, pale)
  for (const y of [1.93, 2.02]) coupling(g, [-1.259, y, .735], 'y', .0175, aged('#8a6a34'))
  // The conduit under the slab ends in an open white elbow.
  bent([[-1.08, 2.87, .73], [-1.3, 2.845, .76], [-1.325, 2.8, .762]], .026, pale)
  const mouth = new T.Mesh(new T.CircleGeometry(.019, 16), new T.MeshStandardMaterial({ color: '#211d18', roughness: 1 }))
  mouth.position.set(-1.326, 2.7985, .762)
  mouth.rotation.x = Math.PI / 2
  g.add(mouth)
  // Clips and twists of wire tie the runs together.
  for (const y of [.62, 1.38, 2.1, 2.66]) {
    box(g, [-1.17, y, .856], [.11, .022, .008], aged('#57504a'))
    for (const [x, z, radius] of [[-1.168, .755, .016], [-1.199, .826, .019]]) {
      const clip = new T.Mesh(new T.TorusGeometry(radius + .003, .003, 6, 18), aged('#57504a'))
      clip.position.set(x, y, z)
      clip.rotation.x = Math.PI / 2
      g.add(clip)
    }
  }
  from(start, 'pipe')

  // Faded pink cloth knotted to the pipes.
  start = g.children.length
  for (const [x, y, z, long, seed] of [[-1.259, 2.11, .735, .36, 5], [-1.261, .95, .735, .12, 6]]) {
    const tie = tiedRag(.0175, long, '#b4626a', seed)
    tie.position.set(x, y, z)
    g.add(tie)
  }
  from(start, 'lane-standpipe-ties')

  // A length of cane propped among the hoses, its nodes showing.
  start = g.children.length
  const foot = new T.Vector3(-1.1, .012, .28), top = new T.Vector3(-1.345, 1.86, .752)
  rod(g, foot.toArray(), top.toArray(), .012, aged('#b39a68'), 10)
  for (const t of [.08, .27, .46, .66, .85]) {
    const a = foot.clone().lerp(top, t), b = foot.clone().lerp(top, t + .008)
    rod(g, a.toArray(), b.toArray(), .0142, aged('#8a7048'), 10)
  }
  from(start, 'lane-standpipe-cane')

  // Lumps fallen from the render, lying against its foot.
  start = g.children.length
  for (const [x, z, radius, seed] of [[-1.805, .7, .115, 41], [-1.7, .57, .058, 42], [-1.86, .52, .042, 43], [-1.62, .76, .032, 44]]) {
    const stone = rubble(radius, seed)
    stone.position.set(x, stone.userData.sink, z)
    stone.rotation.y = seed
    g.add(stone)
  }
  from(start, 'lane-stones')
}
