import * as T from 'three'
import { box, rod, wire, random, type XYZ } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { shadeLift } from '../../../../components/architecture/self-light'
import { fineCrack } from '../../../../components/architecture/wall-decay/close-up'
import { dampCourse } from '../../../../components/architecture/wall-decay/damp-course'
import { hose } from '../../../../components/plumbing/rubber-hose'
import { coupling } from '../../../../components/plumbing/pipe-fittings'
import { tiedRag } from '../../../../components/plumbing/tied-rag'
import { coatHanger } from '../../../../components/household/coat-hanger'
import { wirePanel } from '../../../../components/props/wire-panel'
import { rubble } from '../../../../components/props/worn-stone'
import { crumbs } from './standpipe-crumbs'
import { boardDepth, paintedBoard } from '../../../../components/signs/painted-board'
import { wellColumns } from '../../../../components/signs/well-notice'
import { aged } from '../../../../materials/oxidation'
import { canvasMap } from '../../../../materials/canvas-map'
import { wallFinish } from '../../../../materials/wall-finish'

// The right-hand wall of the standpipe as study-14 shows it: the strip of the back wall beside the gate, with its
// boards, the mesh and hose hung in front of them and the pipes at its corner, and the side wall with the warning.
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
  crack(line([-1.68, 2.75], [-1.82, 2.3], 14), .8)
  // Pits with a lit lower lip, gathered above the warning and low down.
  for (const [x, y, n, spread] of [[-1.84, 1.93, 22, .09], [-1.82, .4, 46, .16], [-1.3, .25, 16, .12]]) for (let i = 0; i < n; i++) {
    const [u, v] = at(x + (r() - .5) * spread, y + (r() - .5) * spread), size = .8 + r() * r() * 5
    // A knock leaves an angular hole: dark inside, with a thin dull lip below where the light falls on it.
    const rim = Array.from({ length: 7 }, (_, k) => {
      const a = k / 7 * Math.PI * 2, far = size * (.45 + r() * .9)
      return [u + Math.cos(a) * far, v + Math.sin(a) * far * .7]
    })
    for (const [drop, tone] of [[1.3, 'rgba(206,188,166,.4)'], [0, i % 4 ? 'rgba(46,35,25,.7)' : 'rgba(98,78,58,.7)']] as const) {
      c.fillStyle = tone; c.beginPath()
      for (const [px, py] of rim) c.lineTo(px, py + drop)
      c.fill()
    }
  }
}

// The coarse pink-grey render of the right-hand wall: grimy in patches, not blackened, with a heavy grain.
export function stucco() {
  const finish = wallFinish('cement', 97, '#dcc0a6', .5)
  finish.normalScale.set(2.4, 2.4)
  return finish
}

// The government's warning in red, read from the right, with the hairline that curves down between two columns.
function warning(c: CanvasRenderingContext2D) {
  wellColumns(c, [[1, 188, 46], [2, 114, 90], [3, 40, 130]])
  const r = random(1403), path: [number, number][] = [[156, 62], [149, 104], [145, 150], [147, 196], [158, 232], [162, 262]]
  for (const [d, tone, wide] of [[2.2, 'rgba(236,224,204,.7)', 1.2], [0, 'rgba(46,34,24,.9)', 1.8]] as const) {
    c.strokeStyle = tone; c.lineWidth = wide; c.beginPath()
    for (const [x, y] of path) c.lineTo(x + d + (r() - .5) * 4, y)
    c.stroke()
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
  const render = box(g, [middle, 1.775, .878], [wide, 2.45, .02], stucco())
  const base = box(g, [middle, .275, .881], [wide, .548, .018], wallFinish('cement', 98, '#a88e74', 1.15))
  for (const part of [render, base]) shadeLift(part, .09)
  // The broken damp course along the foot, carried just clear of the grime laid over the wall.
  for (const part of dampCourse(base, '-z', { from: -.405, to: .405, foot: .002 - base.position.y, height: .27, seed: 501,
    lift: .0052, tint: '#c3b6a4', closeUp: true })) shadeLift(part, .09)
  // What has broken off it lies along its foot, clear of the coat's face.
  crumbs(g, { from: [right + .24, .835], to: [left - .03, .835], out: [0, -1], floor: 0, seed: 502 })
  // Settlement cracks: one down from the slab with a branch, one rising out of the damp course.
  fineCrack(render, '-z', [-.01, 1.22], [.19, .66], 504, .0045)
  fineCrack(render, '-z', [.09, 1.0], [.25, 1.06], 505, .0024)
  // The base's face lies behind the grime laid over the wall, so this one is carried in front of it.
  fineCrack(base, '-z', [.3, -.02], [.25, .27], 506, .003, .0052)
  const grime = canvasMap(416, 1512, weather)
  // Just clear of the render's face (z = .868), which it used to share.
  facing(plane(wide, 3, grime), middle, 1.5, face - .0025)
  // The wall turns toward the lane with the same stains and pits, behind the side wall's modelled crack.
  const turned = plane(.84, 3, grime)
  turned.position.set(right - .0008, 1.5, .44)
  turned.rotation.y = Math.PI / 2
  g.add(turned)
  from(start, 'lane-standpipe-wall')

  // The boards: the furnishing company's sign, a second half behind the pipes and the weathered notice under both.
  // They stand towards the corner, clear of the hose fall as seen from the lane.
  const back = face - .004 - boardDepth / 2
  for (const [name, x, y, id] of [['wo-hing', -1.63, 2.39, 'lane-standpipe-sign'], ['side', -1.34, 2.2, 'lane-standpipe-side-sign'],
    ['notice', -1.63, 1.155, 'lane-standpipe-notice']] as const) tag(facing(paintedBoard(name), x, y, back), id)

  // The warning painted straight onto the plaster of the side wall, beside the mesh. It keeps to the deep end of the
  // wall: the corner pipe and the gate post at the mouth hide the rest from the lane.
  const red = canvasMap(230, 520, warning)
  const lettering = plane(.36, .81, red, { depthWrite: true, alphaTest: .1, emissive: new T.Color('#ffffff'), emissiveMap: red, emissiveIntensity: .07 })
  lettering.position.set(right + .002, 1.55, .668)
  lettering.rotation.y = Math.PI / 2
  g.add(tag(lettering, 'lane-sign-well-water'))
  // "This well water", the start of the sentence, stands off towards the mouth, where the photograph's frame ends.
  const first = canvasMap(128, 380, c => wellColumns(c, [[0, 64, 60]], 94))
  const opening = plane(.11, .33, first, { depthWrite: true, alphaTest: .1, emissive: new T.Color('#ffffff'), emissiveMap: first, emissiveIntensity: .07 })
  opening.position.set(right + .002, 1.73, .425)
  opening.rotation.y = Math.PI / 2
  g.add(tag(opening, 'lane-sign-well-water'))

  // Welded mesh hung in front of the boards, wired at its top corners, with a hose ring, a hanger and its cord.
  start = g.children.length
  facing(wirePanel(.56, .88, { bend: .045 }), -1.62, 1.58, .818)
  facing(wirePanel(.24, .55, { pitch: .045, upright: .045 }), -1.265, .295, .842)
  for (const [x, y] of [[-1.36, 2.01], [-1.88, 2.01]]) {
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
    link.position.set(-1.892 - Math.sin(i * .7) * .003, 1.995 - i * .0125, .796)
    link.rotation.y = i % 2 ? Math.PI / 2 : 0
    g.add(link)
  }
  from(start, 'lane-standpipe-mesh')

  // A white plastic bottle pushed in behind the mesh.
  const bottle = new T.Mesh(new T.LatheGeometry([[0, 0], [.036, .004], [.042, .02], [.042, .13], [.03, .16], [.013, .172], [.013, .19], [0, .192]]
    .map(([x, y]) => new T.Vector2(x, y)), 20), new T.MeshStandardMaterial({ color: '#cfccbe', roughness: .35 }))
  bottle.scale.z = .27
  bottle.rotation.z = -.2
  bottle.position.set(-1.45, 1.76, .8375)
  g.add(tag(bottle, 'lane-standpipe-bottle'))

  start = g.children.length
  const hanger = coatHanger(.27)
  hanger.rotation.z = .08
  facing(hanger, -1.79, 1.92, .8)
  wire(g, [[-1.815, 1.77, .799], [-1.84, 1.55, .802], [-1.825, 1.25, .8], [-1.842, 1.02, .795]], .0034, '#cdc7b2')
  rod(g, [-1.842, 1.025, .795], [-1.845, .968, .795], .011, '#d9d5c6', 12)
  rod(g, [-1.845, .968, .795], [-1.846, .945, .795], .007, '#bcb6a4', 10)
  from(start, 'lane-standpipe-hanger')

  // The dark rubber: a tall arch slung from a ring on the mesh and a second run falling from it to the floor.
  start = g.children.length
  const ring = new T.Mesh(new T.TorusGeometry(.036, .007, 8, 26), aged('#3a3835'))
  ring.position.set(-1.61, 1.978, .792)
  g.add(ring)
  wire(g, [[-1.61, 2.01, .793], [-1.606, 2.025, .806], [-1.61, 2.022, .818]], .002, '#57504a')
  hose(g, [[-1.22, .02, .4], [-1.38, .3, .58], [-1.44, 1.05, .72], [-1.47, 1.66, .772], [-1.525, 1.89, .775], [-1.61, 1.955, .775], [-1.7, 1.89, .772],
    [-1.765, 1.64, .766], [-1.775, 1.1, .745], [-1.73, .45, .66], [-1.6, .06, .5], [-1.4, .02, .34]], .0175, '#3b3d3b', { joint: 0 })
  // The second run hangs from the same ring, behind the first where they cross.
  hose(g, [[-1.615, 1.95, .794], [-1.65, 1.78, .735], [-1.74, 1.25, .71], [-1.8, .72, .66], [-1.74, .24, .5], [-1.56, .02, .3], [-1.28, .02, .22]],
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
