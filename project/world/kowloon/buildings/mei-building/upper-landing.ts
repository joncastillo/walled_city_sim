// The 7/F landing between the stair door and the two doors of the doctor's rooms: brown oil-painted dado under
// limewash, the small stair tiles, the slab, its pipes, wiring and meters, a tube, and what stands by the clinic
// door. No photograph shows this landing: all of it is inferred, after the lower landings (P38).
import * as T from 'three'
import { about } from '../../../../../engine/tag'
import plate from '../../../../components/signs/surgery/plate.webp'
import { lampFitting } from './fittings'
import { add, bar, block, cord, doorFrame, finish, grounded, onWall, sandals, switchRun, windowFrame } from './flat-kit'
import { slabCeiling, still, wallFace, type Area, type Face, type Scheme } from './flat-shell'
import { landingTiles } from './landing-floor'
import { floorPlan } from './layout'
import { floorY, stairDoor } from './plan'
import { landing } from './rooms/landing'
import { doorHead } from './rooms/module'

const scheme: Scheme = { upper: '#d6cfb8', dado: '#94634a', rail: 1.22, old: '#b4ac94', render: '#8a8070' }

export function upperLanding(parent: T.Object3D) {
  const rooms = floorPlan(7), placed = rooms.find(p => p.name === landing.name)!
  const g = new T.Group(), y = floorY(7)
  g.position.set(placed.x, y, placed.z)
  g.userData.storey = 7
  g.userData.excludeFromBake = true
  parent.add(g)
  const { width: wide, depth: deep } = placed.room, window = landing.windows[0]
  // The doors of the two homes, from the same plan that builds them.
  const clinic = rooms.find(p => p.wall === 'door' && p.room.door!.side === 'north')!
  const operating = rooms.find(p => p.wall === 'door' && p.room.door!.side === 'east')!
  const front = [clinic.x + clinic.room.door!.from - placed.x, clinic.x + clinic.room.door!.to - placed.x]
  const side = [operating.z + operating.room.door!.from - placed.z, operating.z + operating.room.door!.to - placed.z]
  const stairs: [number, number] = [stairDoor.from - placed.x, stairDoor.to - placed.x]
  const clinicDoor: [number, number] = [wide - front[1], wide - front[0]], sideDoor: [number, number] = [deep - side[1], deep - side[0]]
  const north: Face = { from: [0, 0], to: [wide, 0], seed: 761, holes: [{ u: stairs, h: [0, doorHead] }],
    marks: [{ kind: 'hands', u: stairs[0] - .12, h: 1.1, w: .25, t: .55 }, { kind: 'rub', u: 1.1, h: .8, w: 1.6, t: .25 }] }
  const east: Face = { from: [wide, 0], to: [wide, deep], seed: 769, holes: [{ u: [window.from, window.to], h: [window.sill, window.head] }],
    marks: [{ kind: 'hands', u: .75, h: .4, w: .8, t: .55 }] }
  const south: Face = { from: [wide, deep], to: [0, deep], seed: 773, holes: [{ u: clinicDoor, h: [0, doorHead] }],
    marks: [{ kind: 'hands', u: clinicDoor[0] - .1, h: 1.15, w: .25, t: .5 }, { kind: 'rub', u: 1.0, h: .7, w: 1.4, t: .3 }] }
  const west: Face = { from: [0, deep], to: [0, 0], seed: 787, holes: [{ u: sideDoor, h: [0, doorHead] }],
    marks: [{ kind: 'hands', u: sideDoor[1] + .08, h: 1.1, w: .2, t: .45 }] }
  const area: Area = { size: [wide, deep], rects: [[0, wide, 0, deep]] }

  about(g, 'home-walls', () => {
    for (const face of [north, east, south, west]) wallFace(g, face, scheme)
    slabCeiling(g, area, 797, [[2.9, .3, .45], [.5, 1.2, .35]], [[1.7, .75, .5]])
    const tiles = new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2), uv = tiles.attributes.uv
    // The picture's bottom strip is a stair nosing, which a level floor has not.
    for (let i = 0; i < uv.count; i++) uv.setY(i, .05 + uv.getY(i) * .95)
    const floor = still(new T.Mesh(tiles, landingTiles(wide, deep)))
    floor.position.set(wide / 2, .003, deep / 2)
    g.add(floor)

    const n = onWall(g, north), s = onWall(g, south), w = onWall(g, west), e = onWall(g, east)
    doorFrame(s, clinicDoor[0], clinicDoor[1], doorHead, '#3f5e4c')
    doorFrame(w, sideDoor[0], sideDoor[1], doorHead, '#3f5e4c', 'right')
    windowFrame(e, window.from, window.to, window.sill, window.head, null)
    switchRun(s, clinicDoor[0] - .14, 1.32, 2.5)

    const iron = finish('#39332b', .6, .5), lead = finish('#85867c', .5, .6), rust = finish('#6e4022', .85, .2)
    // Water pipes strapped under the slab along the stair wall, one turning down in the corner by the window.
    for (const [h, z, r] of [[2.34, .045, .024], [2.25, .034, .016]] as const) {
      bar(n, [0, h, z], [wide - .1, h, z], r, lead, 12)
      for (let x = .3; x < wide - .2; x += .7) block(n, [x, h, z / 2], [.022, r * 2 + .016, z], iron)
      for (let x = .65; x < wide - .3; x += 1.1) bar(n, [x - .03, h, z], [x + .03, h, z], r + .005, rust, 12)
    }
    bar(n, [wide - .1, 2.34, .045], [wide - .1, .02, .045], .024, lead, 12)
    for (const h of [.5, 1.45]) block(n, [wide - .1, h, .022], [.07, .025, .046], iron)
    // Two flats, two meters on a board, and the tangle that feeds them.
    const board = finish('#5a432e', .7, 0, 'wood'), case_ = finish('#1f1b17', .35), dial = finish('#d9d6c4', .25)
    block(n, [1.15, 1.7, .012], [.56, .36, .024], board)
    for (const [i, x] of [1.02, 1.28].entries()) {
      block(n, [x, 1.69, .062], [.18, .25, .076], case_)
      block(n, [x, 1.735, .101], [.12, .075, .004], dial)
      for (let k = 0; k < 5; k++) block(n, [x - .036 + k * .018, 1.735, .104], [.01, .022, .002], case_)
      add(n, new T.CylinderGeometry(.012, .012, .008, 10).rotateX(Math.PI / 2), rust, [x, 1.62, .102])
      cord(n, [[x - .04, 1.82, .06], [x - .05, 1.98, .025], [x - .15 + i * .06, 2.2, .02], [x - .2 + i * .05, 2.5, .02]], .006, case_)
      cord(n, [[x + .04, 1.82, .06], [x + .1, 1.95 + i * .04, .02], [x + .5 + i * .2, 2.14 + i * .03, .012], [2.5 + i * .3, 2.17 + i * .02, .012], [wide - .02, 2.47, .012]], .0055, case_)
    }
    // Flex across the slab to the tube.
    const flex = finish('#c9c1a8', .6, 0, 'braid'), sx = wide - (clinicDoor[0] - .14)
    cord(g, [[sx, 2.49, deep - .02], [sx, 2.51, deep - .08], [1.9, 2.497, 1.0], [2.0, 2.508, .75]], .0045, flex)

    // The plate by the door.
    const map = new T.TextureLoader().load(plate)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const at = (clinicDoor[1] + wide) / 2 + .012
    block(s, [at, 1.55, .008], [.15, .38, .008], finish('#c9c6b8', .3))
    add(s, new T.PlaneGeometry(.14, .37), new T.MeshStandardMaterial({ map, roughness: .25 }), [at, 1.55, .0128])
    for (const h of [1.38, 1.72]) add(s, new T.SphereGeometry(.006, 8, 6), rust, [at, h, .014])
    // The doorstep earth god: a red tablet, a tin of burnt sticks and two oranges.
    const red = finish('#9c1f16', .55), gold = finish('#c9a23c', .35, .7)
    block(s, [at, .2, .012], [.14, .22, .024], red)
    block(s, [at, .2, .026], [.09, .17, .004], gold)
    block(s, [at, .2, .029], [.07, .15, .002], red)
    add(s, new T.CylinderGeometry(.034, .034, .07, 16), finish('#8a7a58', .5, .6), [at, .038, .07])
    for (let i = 0; i < 7; i++) bar(s, [at - .018 + i * .006, .07, .07 + (i % 3 - 1) * .008], [at - .03 + i * .01, .2 + (i % 4) * .012, .075 + (i % 2) * .012], .0016, i % 3 ? red : finish('#8d887c', .9), 5)
    for (const dx of [-.085, .075]) add(s, new T.SphereGeometry(.028, 14, 10), finish('#d9821e', .55), [at + dx, .03, .085])
    // A coir mat at the clinic door and a patient's slippers beside it.
    const coir = finish('#6e5634', 1), mid = (front[0] + front[1]) / 2
    block(g, [mid, .009, deep - .24], [.58, .012, .34], coir)
    for (let i = 0; i < 90; i++) block(g, [mid - .27 + (i % 15) * .038, .017, deep - .39 + Math.floor(i / 15) * .058], [.026, .006, .012], i % 4 ? coir : finish('#54401f', 1), i)
    sandals(g, front[0] - .22, deep - .2, .2, '#3d6a78')
    // A folded stool and a broom left against the stair wall.
    const tin = finish('#8c3a2e', .45, .2)
    for (const x of [.22, .46]) bar(n, [x, .01, .2], [x, .62, .03], .011, lead)
    for (const x of [.25, .43]) bar(n, [x, .01, .04], [x, .52, .11], .011, lead)
    add(n, new T.CylinderGeometry(.16, .16, .03, 24).rotateX(1.3), tin, [.34, .6, .05])
    bar(n, [2.04, .2, .2], [2.14, 1.25, .025], .012, finish('#9a7a44', .7, 0, 'wood'))
    for (let i = 0; i < 26; i++) bar(n, [2.04, .24, .195], [1.95 + i * .0075, .006, .2 + (i % 5) * .014], .0035, finish('#a58a4a', 1), 4)
    grounded(g, .34, .1, .34, .2)
  })
  // The landing's tube, in a shared fitting.
  const own = new T.Group()
  own.userData.storey = 7
  parent.add(own)
  lampFitting(own, { at: [placed.x + 2, floorY(8) - .34, placed.z + .75], ceiling: floorY(8) - .2, length: .68, kind: 'tube', place: 'landing' },
    new T.MeshBasicMaterial({ color: '#eef4e4' }))
}
