import { topLoader } from '../../../components/household/top-loader'
import { fixings } from '../../../components/props/workroom/fixings'
import { fittingDetail } from './fitting-detail'
import { conditionFor } from '../condition'
import { dressFigure, dressRoomPiece } from './b1-dressing'
import { sleepingMat } from '../../../components/interiors/sleeping-mat'
import { narrated } from './narrated'
import { remade } from './remade'
import { contactShadow } from '../../../components/vehicles/contact-shadow'
import { dressB1 } from '../../../components/household/b1-details'
import { hangPiece } from '../../../components/household/clothesline/pieces'
import { styleCabinet } from '../../../components/household/crt/variants'
// The pieces a room module can name, and how they are stood in a room. Both buildings use it.
import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { box, rod, paint } from '../../../../engine/objects'
import { bunkBed, sofa, tvSet, wardrobe, drawers, riceCooker, stoveCounter, sink, washing } from '../../../components/household/flat-furniture'
import { desk, chair, cartons, sacks, metalBench } from '../../../components/props/workroom'
import { sewingMachine } from '../../../components/household/sewing-machine'
import { mahjongTable } from '../../../components/household/mahjong'
import { foldingTable } from '../../../components/household/folding-table'
import { standFan } from '../../../components/household/stand-fan'
import { shrine } from '../../../components/household/shrine'
import { basinStack } from '../../../components/props/basin-stack'
import { stoveBench } from '../../../components/household/stove-bench'
import { troughSink } from '../../../components/household/trough-sink'
import { hungTube } from '../../../components/household/hung-tube'
import { radio } from '../../../components/household/radio'
import { birdCage } from '../../../components/household/bird-cage'
import { roomProps } from '../../../components/household/room-props'
import { tradeProps } from '../../../components/household/trade-props'
import { dumplingThings } from '../../../components/household/dumpling-works'
import { homeProps } from '../../../components/household/home-props'
import { draftProps } from '../../../components/household/home-props/drafts'
import { steamer } from '../../../components/props/steamer'
import { waterCan } from '../../../components/household/water-can'
import { oldHome } from './old-home'
import { meiExtras } from './mei-extras'
import { clinicProps } from '../../../components/household/clinic-things'
import { surgeryProps } from '../../../components/household/surgery'
import { surgeryProps as surgeryThings } from '../../../components/household/surgery-things'
import { roomPeople } from '../../../components/characters/room-people'
import { seatFace } from '../../../components/characters/people/faces'
import { crowdedWall, tvChest } from '../../../components/household/crowded-wall'
import { highRack } from '../../../components/household/crowded-wall/high-rack'
import { brothelProps } from '../../../components/household/brothel'
import { sewingProps } from '../../../components/household/sewing'
import { altarProps } from '../../../components/household/altar'
import { theatreProps } from '../../../components/household/theatre'
import { drawnProps } from '../../../components/household/drawn-rooms'
import { resident } from '../../../components/household/crowded-wall/residents'
import { acupuncturistThings } from '../../../components/household/acupuncture-things'
import { shelving, wallArt, slashMirror, hungBottles, oven, hungDress } from '../../../components/household/crowded-wall/extras'

const linen = '#d9d6ca', wood = '#6e4a30', steel = '#8b8c84'
type Point = [number, number, number]
const group = (build: (g: T.Group) => void) => { const g = new T.Group(); build(g); return g }
const set = (g: T.Group, piece: T.Object3D, y: number) => { piece.position.y = y; g.add(piece) }
const slab = (g: T.Group, x: number, y: number, z: number, w: number, h: number, d: number, color: string) => box(g, [x, y, z], [w, h, d], paint(color))
const bar = (g: T.Group, a: Point, b: Point, r: number, color: string) => rod(g, a, b, r, paint(color), 6)
const legs = (g: T.Group, w: number, d: number, h: number, color: string) => {
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) bar(g, [x, 0, z], [x, h, z], .018, color)
}

// Each piece has its back to -Z. Beds, couches and mats run along X.
// A lit batten close under a 2.52 m ceiling, long side along x, with its ceiling roses and the soot above it.
function roomTube(paper: number) {
  return group(g => {
    g.userData.doc = 'room-tubelight'
    const tube = hungTube(1.2, 1.5, .112, { spill: true, paper })
    tube.rotation.y = Math.PI / 2
    tube.position.y = 2.408
    g.add(tube)
    // A yellowed bakelite rose screwed to the slab at the head of each hanging wire.
    for (const s of [-1, 1]) {
      const x = s * .452, z = -s * .012
      bar(g, [x, 2.504, z], [x, 2.516, z], .024, '#8a7a56')
      bar(g, [x, 2.497, z], [x, 2.504, z], .009, '#4a4438')
    }
    const smoke = new T.Mesh(new T.PlaneGeometry(1.7, .75).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(128, 128, c => {
      const ring = c.createRadialGradient(64, 64, 4, 64, 64, 62)
      ring.addColorStop(0, '#160f08a0'); ring.addColorStop(.45, '#2a1c0c55'); ring.addColorStop(1, '#2a1c0c00')
      c.fillStyle = ring; c.fillRect(0, 0, 128, 128)
    }) }))
    // Just under the slab, which is 2.516 above the floor.
    smoke.position.y = 2.513
    g.add(smoke)
  })
}
const kinds: Record<string, () => T.Object3D> = {
  ...acupuncturistThings,
  bunk: () => bunkBed(1.8, .8, 2, 3), bed: () => bunkBed(1.8, .8, 1, 5), sofa: () => sofa(1.45),
  wardrobe: () => wardrobe(), drawers: () => drawers(), tv: () => tvSet(1), cooker: () => riceCooker(),
  stove: () => stoveCounter(), sink: () => sink(), desk: () => desk(), chair: () => chair(), cartons: () => cartons(2),
  sacks: () => sacks(2), machine: () => sewingMachine(), mahjong: () => mahjongTable([[0, -.5], [0, .5], [-.5, 0], [.5, 0]]),
  fan: () => standFan(), radio: () => radio(), bench: () => metalBench(),
  // Panels of the drawings' crowded wall, named by their width in tenths of a metre.
  // Over a bunk or bed, only the high shelf of the same wall.
  // 'up' keeps the high shelf, 'rail' only the timber at the ceiling.
  ...Object.fromEntries(([['8', 11], ['10', 23], ['14', 37], ['18', 41], ['22', 53], ['26', 67]] as const).flatMap(([n, seed]) =>
    ([['up', 'upper'], ['rail', 'rail']] as const).map(([suffix, rows]) => [`crowd${n}${suffix}`, () => crowdedWall(+n / 10, seed, rows)]))),
  crowd8: () => crowdedWall(.8, 11), crowd10: () => crowdedWall(1, 23), crowd14: () => crowdedWall(1.4, 37),
  crowd18: () => crowdedWall(1.8, 41), crowd22: () => crowdedWall(2.2, 53), crowd26: () => crowdedWall(2.6, 67),
  tvchest: () => tvChest(), highrack: () => highRack(),
  shelving: () => shelving(.9, 3), shelving2: () => shelving(.8, 1), wallart: () => wallArt(), slash: () => slashMirror(),
  bottles: () => hungBottles(), oven: () => oven(), purpledress: () => hungDress(),
  sitter: () => resident('keeper', { top: '#d8d0bd', bottom: '#4a4650' }, true),
  sitter2: () => resident('barber', { top: '#b06a44', bottom: '#33332f' }, true),
  mumstand: () => resident('mum', { top: '#c9b6a0', bottom: '#4a4650' }, false),
  cook: () => resident('barber', { top: '#d9a05a', bottom: '#3f4047' }, false),
  steamers: () => group(g => { slab(g, 0, .3, 0, .46, .6, .46, wood); set(g, steamer(5), .6) }),
  couch: () => group(g => {
    legs(g, 1.66, .6, .66, steel)
    slab(g, 0, .7, 0, 1.78, .1, .7, linen)
    slab(g, -.68, .8, 0, .34, .1, .56, '#eee9dc')
    slab(g, .42, .755, 0, .7, .02, .72, '#7f9a92')
  }),
  mat: () => sleepingMat(),
  cabinet: () => group(g => {
    slab(g, 0, .75, 0, .82, 1.5, .4, wood)
    for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) slab(g, -.32 + i * .16, .18 + j * .23, .205, .13, .18, .012, '#8a6440')
    for (let i = 0; i < 7; i++) bar(g, [-.3 + i * .1, 1.5, 0], [-.3 + i * .1, 1.66 + (i % 3) * .03, 0], .035, ['#7a8a7a', '#b08d57', linen][i % 3])
  }),
  chest: () => group(g => { slab(g, 0, .2, 0, .76, .4, .4, '#5a3426'); slab(g, 0, .42, 0, .78, .04, .42, wood); slab(g, 0, .3, .205, .1, .1, .012, '#b59a5c') }),
  altar: () => group(g => {
    slab(g, 0, .9, 0, 1.15, .05, .42, '#7a2018')
    legs(g, 1.02, .32, .88, '#5a1a12')
    slab(g, 0, .5, 0, 1.05, .03, .34, '#5a1a12')
    for (const x of [-.4, .4]) { bar(g, [x, .93, 0], [x, 1.12, 0], .035, '#b59a5c'); bar(g, [x, 1.12, 0], [x, 1.19, 0], .012, '#c0392b') }
    bar(g, [0, .93, .05], [0, 1.02, .05], .07, '#8a7c5a')
    for (const x of [-.18, .18]) bar(g, [x, .93, .1], [x, .99, .1], .05, '#d9861f')
  }),
  // A door or tall cupboard front with a red diamond of paper and two couplet strips, as in the drawing of the old resident's room.
  paperdoor: () => group(g => {
    slab(g, 0, .98, .02, .82, 1.96, .04, '#8fa08a')
    slab(g, 0, .98, .045, .7, 1.84, .012, '#9db099')
    const diamond = slab(g, 0, 1.55, .056, .2, .2, .006, '#b02a22')
    diamond.rotation.z = Math.PI / 4
    for (const x of [-.2, .2]) slab(g, x, 1.5, .056, .07, .44, .006, '#b02a22')
    slab(g, .3, .95, .06, .03, .12, .02, steel)
    slab(g, 0, .3, .056, .66, .02, .006, '#6f7c6c')
  }),
  curtain: () => group(g => {
    bar(g, [-.55, 1.95, 0], [.55, 1.95, 0], .012, steel)
    for (let i = 0; i < 10; i++) slab(g, -.45 + i * .1, 1.14, (i % 2) * .03, .11, 1.58, .012, i % 3 ? '#8a3b34' : '#a2483c')
  }),
  chart: () => group(g => {
    slab(g, 0, 1.55, -.012, .5, .72, .008, '#e6ddc4')
    bar(g, [0, 1.3, -.004], [0, 1.72, -.004], .05, '#b9806a')
    for (const s of [-1, 1]) { bar(g, [s * .04, 1.68, -.004], [s * .15, 1.45, -.004], .016, '#b9806a'); bar(g, [s * .03, 1.33, -.004], [s * .07, 1.22, -.004], .022, '#b9806a') }
  }),
  lamp: () => group(g => { bar(g, [0, 2.5, 0], [0, 1.85, 0], .012, steel); bar(g, [0, 1.85, 0], [0, 1.74, 0], .22, '#c9ccc6'); bar(g, [0, 1.74, 0], [0, 1.72, 0], .17, '#fff2d0') }),
  washer: () => group(topLoader),
  // A shelf of cases and bundles above head height.
  loft: () => group(g => {
    slab(g, 0, 1.86, 0, 1.1, .03, .28, wood)
    for (const x of [-.5, .5]) bar(g, [x, 1.86, .12], [x, 1.66, -.13], .008, steel)
    slab(g, -.32, 1.99, 0, .38, .22, .24, '#8c4a3c'); slab(g, .1, 1.96, 0, .4, .17, .25, '#a88a5e')
    slab(g, .43, 2.02, 0, .2, .28, .22, '#54707c'); slab(g, .08, 2.09, 0, .3, .09, .22, '#b89c70')
  }),
  boxes: () => group(g => {
    slab(g, 0, .14, 0, .38, .28, .36, '#a88a5e'); slab(g, .02, .39, -.01, .34, .2, .3, '#9a7c52')
    slab(g, -.01, .55, 0, .3, .12, .28, '#54707c'); slab(g, 0, .65, .01, .28, .07, .26, '#d2cbb4')
  }),
  // Enamel basins stacked inside one another, rims flared and edged dark, with a kettle stood in the top one.
  basins: () => group(g => {
    const enamel = (color: string) => new T.MeshPhongMaterial({ color, shininess: 45, side: T.DoubleSide })
    const turned = (profile: number[][], color: string, y: number) => {
      const m = new T.Mesh(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 28), enamel(color))
      m.position.y = y
      g.add(m)
    }
    const lip = (r: number, y: number, color: string) => {
      const m = new T.Mesh(new T.TorusGeometry(r, .006, 6, 32).rotateX(Math.PI / 2), enamel(color))
      m.position.y = y
      g.add(m)
    }
    for (const [i, [color, edge]] of [['#a5402f', '#3a2420'], ['#d9d6ca', '#2f4a72'], ['#3f6c9a', '#1f2c40'], ['#d9d6ca', '#8a3428']].entries()) {
      const r = .215 - i * .008, y = i * .048
      turned([[0, 0], [r * .66, 0], [r * .7, .008], [r * .9, .075], [r, .085]], color, y)
      lip(r, y + .085, edge)
    }
    turned([[0, 0], [.085, 0], [.105, .03], [.108, .085], [.09, .125], [.045, .14], [0, .142]], '#b9bcb4', .155)
    lip(.046, .296, '#6d706a')
    bar(g, [0, .29, 0], [0, .33, 0], .014, '#2b2a26')
    bar(g, [.09, .21, 0], [.17, .29, 0], .014, '#b9bcb4')
    const handle = new T.Mesh(new T.TorusGeometry(.085, .007, 6, 24, Math.PI), enamel('#2b2a26'))
    handle.position.y = .28
    g.add(handle)
  }),
  can: () => waterCan(),
  // Cloth for piecework, folded in a pile.
  bolts: () => group(g => { for (let i = 0; i < 9; i++) slab(g, 0, .025 + i * .055, 0, .55, .045, .42, ['#8c4a3c', '#54707c', '#d2cbb4', '#6d7a52'][i % 4]) }),
  tub: () => group(g => {
    bar(g, [0, 0, 0], [0, .03, 0], .3, '#b9bcb4')
    const side = new T.Mesh(new T.CylinderGeometry(.36, .3, .28, 24, 1, true), new T.MeshLambertMaterial({ color: '#a94a40', side: T.DoubleSide }))
    side.position.y = .17
    g.add(side)
    bar(g, [0, .19, 0], [0, .2, 0], .33, '#8fa9ad')
  }),
  // A sleeping platform over head height, its ladder at one end.
  sleepingLoft: () => group(g => {
    slab(g, 0, 1.75, 0, 1.69, .05, .85, wood)
    slab(g, 0, 1.81, 0, 1.59, .08, .75, '#d6ccb4'); slab(g, .58, 1.89, 0, .32, .08, .55, '#e8ddc4'); slab(g, -.45, 1.89, 0, .62, .07, .78, '#54707c')
    for (const x of [.74, .48]) bar(g, [x, 0, .58], [x, 2.02, .44], .016, wood)
    for (let at = .25; at < 1.6; at += .27) bar(g, [.74, at, .58 - at * .07], [.48, at, .58 - at * .07], .012, wood)
  }),
  washing: () => group(g => set(g, washing(1.6, 4), 2.05)),
  cage: () => group(g => set(g, birdCage(), 2.2)),
  shrine: () => group(g => set(g, shrine(), 1.5)),
  basinstack: () => group(g => { g.userData.doc = narrated('tubstack'); g.add(basinStack()) }),
  stovesteam: () => group(g => { g.userData.doc = narrated('stove'); g.add(stoveBench(true, 2)) }),
  stovepot: () => group(g => { g.userData.doc = narrated('stove'); g.add(stoveBench(false, 5)) }),
  washsink: () => group(g => { g.userData.doc = narrated('sink'); g.add(troughSink()) }),
  // The second is for a tube beside a ceiling fan: its flypaper hangs from the end away from the blades.
  roomtube: () => roomTube(-1),
  fantube: () => roomTube(1),
  brushes: () => group(g => {
    g.add(metalBench(1.3, 3))
    for (let i = 0; i < 9; i++) {
      const x = -.52 + i * .13, z = -.14 + (i % 3) * .12
      bar(g, [x, .66, z], [x, .74, z], .035, wood)
      bar(g, [x, .74, z], [x, .84, z], .042, ['#2a241c', '#b59a5c', '#6a4a2a'][i % 3])
    }
  }),
}
// Props modelled from the section drawing; 'table' and 'stool' are its cross-legged ones.
const modelled: Record<string, string> = { table: 'xtable', stool: 'xstool' }
// How far a piece turns to stand with its back to each wall.
const turn = { n: 0, s: Math.PI, w: Math.PI / 2, e: -Math.PI / 2 }

// The last entry draws another kind in its place, for one room, under the same name.
export type Piece = [string, number, number, 'n' | 's' | 'w' | 'e', number, number, number?, string?, string?]

const made = new Map<string, T.Object3D>()
// Stands pieces on a floor at height y. 'wall' is the one a piece has its back to; 'up' lifts it.
// The plain wall clock's dial is blank: print its figures and minute marks just in front of the face.
let figures: T.Material | undefined
function numerals(piece: T.Object3D) {
  piece.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(piece), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3())
  figures ??= new T.MeshStandardMaterial({ roughness: .5, alphaTest: .4, map: canvasMap(256, 256, c => {
    c.translate(128, 128)
    c.fillStyle = '#231b14'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 30px Arial, sans-serif'
    for (let i = 0; i < 60; i++) { c.save(); c.rotate(i * Math.PI / 30); c.fillRect(i % 5 ? -1 : -2.5, -120, i % 5 ? 2 : 5, i % 5 ? 7 : 12); c.restore() }
    for (let h = 1; h <= 12; h++) c.fillText(String(h), Math.sin(h * Math.PI / 6) * 90, -Math.cos(h * Math.PI / 6) * 90 + 2)
    c.fillStyle = '#8c2a1c'; c.font = '13px Arial'; c.fillText('QUARTZ', 0, 42)
  }) })
  const radius = Math.min(size.x, size.y) / 2 * .8, face = new T.Mesh(new T.CircleGeometry(radius, 32), figures)
  face.position.set(mid.x, mid.y, box.max.z + .0015)
  face.userData.excludeFromBake = true
  piece.add(face)
}

// 'dressed' names the pieces given grain and fittings (b1-dressing.ts); only Mei's building asks for any.
// What gets stuck on the refrigerator door over the years, and the rust along its foot.
let doors: T.Material | undefined
function fridgeFront(piece: T.Object3D) {
  piece.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(piece), size = box.getSize(new T.Vector3()), mid = box.getCenter(new T.Vector3())
  doors ??= new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .35, map: canvasMap(128, 256, c => {
    c.strokeStyle = 'rgba(60,54,42,.4)'; c.lineWidth = 2; c.strokeRect(3, 3, 122, 250)
    c.fillStyle = '#e7dfc4'; c.fillRect(22, 100, 36, 46); c.fillStyle = '#a3291f'; c.fillRect(22, 100, 36, 10)
    c.fillStyle = 'rgba(40,36,30,.7)'; for (let y = 116; y < 142; y += 6) c.fillRect(27, y, 26, 2)
    for (const [x, y, ink] of [[40, 100, '#2f6a4a'], [72, 112, '#c9952a'], [30, 52, '#3a5f8a']] as const) { c.fillStyle = ink; c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill() }
    for (let i = 0; i < 80; i++) { c.fillStyle = 'rgba(128,70,26,' + (.2 + (i % 5) * .1) + ')'; c.fillRect(i * 47 % 124, 250 - (i * 29 % 23) * (i % 3) / 2, 1 + i % 4, 1 + i % 3) }
  }) })
  const face = new T.Mesh(new T.PlaneGeometry(size.x * .94, size.y * .95), doors)
  face.position.set(mid.x, mid.y, box.max.z + .002)
  face.userData.excludeFromBake = true
  piece.add(face)
}

// The child's strap shoes kicked off below the couch. Not in the light bake.
function childsThings(piece: T.Object3D) {
  piece.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(piece)
  for (const [x, turn] of [[-.09, .25], [.03, -.4]])
    for (const [shape, color, y] of [[new T.CapsuleGeometry(.032, .085, 4, 10).rotateX(Math.PI / 2).scale(1, .55, 1), '#8a2a24', .02], [new T.TorusGeometry(.024, .005, 5, 12, Math.PI), '#2b2320', .032]] as const) {
      const shoe = new T.Mesh(shape, paint(color))
      shoe.position.set(x, y, box.min.z - .1)
      shoe.rotation.y = turn
      shoe.userData.excludeFromBake = true
      piece.add(shoe)
    }
}

export function stand(parent: T.Object3D, y: number, items: Piece[], dressed?: Set<string>) {
  for (const [name, x, z, wall, wide, deep, up = 0, look, resident] of items) {
    const kind = look ?? name
    // What has been modelled afresh needs none of the older prop or the fittings added to it.
    const anew = remade[kind]?.(Math.abs(Math.round(x * 31 + z * 17 + y)))
    const prop = oldHome[kind] ? undefined : draftProps.get(kind) ?? roomProps.get(modelled[kind] ?? kind) ?? tradeProps.get(kind) ?? homeProps.get(kind)
    const fresh = oldHome[kind] ?? roomPeople[kind] ?? brothelProps[kind] ?? sewingProps[kind] ?? altarProps[kind] ?? theatreProps[kind] ?? surgeryProps[kind] ?? surgeryThings[kind] ?? drawnProps[kind] ?? clinicProps[kind] ?? dumplingThings[kind]
    if (!anew && !prop && !kinds[kind] && !fresh) throw Error('No furniture called ' + kind)
    if (!anew && !prop && !fresh && !made.has(kind)) made.set(kind, kinds[kind]())
    // Mei's old things and people are built afresh each time: a clone would lose what turns, moves or poses them.
    const piece = anew ?? (prop ? prop.clone() : fresh?.() ?? made.get(kind)!.clone())
    meiExtras(kind, piece)
    if (roomPeople[kind]) seatFace(kind, x, z, y, piece, resident)
    // The bake moves each geometry into place and merges by material, so no geometry may be shared.
    // People stay out of the bake and keep sharing the cast's geometry.
    piece.traverse(o => { if (o instanceof T.Mesh && !(o instanceof T.SkinnedMesh)) o.geometry = o.geometry.clone() })
    piece.userData.furnishing = kind
    piece.userData.anew = !!anew
    // What a tap on it is narrated as, unless a part inside names itself. See game/documentary/lines/rooms.json.
    piece.userData.doc ??= narrated(kind)
    if (kind === 'tvcabinet') {
      const seed = Math.abs(Math.round(y * 37 + x * 11 + z * 19))
      styleCabinet(piece, seed, conditionFor(seed, 'home'))
    }
    if (kind === 'wallclock') numerals(piece)
    if (kind === 'fridge') fridgeFront(piece)
    if (kind === 'examtable') childsThings(piece)
    if (!anew) {
      dressB1(kind, piece)
      fixings(kind, piece, Math.abs(Math.round(x * 31 + z * 17 + y)))
      fittingDetail(piece, kind)
    }
    if (dressed?.has(kind)) {
      if (!anew) dressRoomPiece(piece, kind)
      dressFigure(parent, kind, x, y + up, z)
    }
    piece.position.set(x, y + up, z)
    piece.rotation.y = turn[wall]
    parent.add(piece)
    hangPiece(piece, kind)
    // A soft patch of shade where a standing piece or person meets the floor, under the lamps that cast no shadow.
    if (!up) {
      const seat = new T.Box3().setFromObject(piece), size = seat.getSize(new T.Vector3())
      if (seat.min.y - y < .06 && size.y > .2 && Math.max(size.x, size.z) < 2.4) {
        const shade = contactShadow(size.x * 1.25, size.z * 1.25, .006)
        shade.position.set((seat.min.x + seat.max.x) / 2, y + .006, (seat.min.z + seat.max.z) / 2)
        parent.add(shade)
      }
    }
    // Furniture standing on the floor darkens it a little round its foot.
    piece.updateMatrixWorld(true)
    const room = new T.Box3().setFromObject(piece), size = room.getSize(new T.Vector3()), mid = room.getCenter(new T.Vector3())
    if (!up && room.min.y - piece.getWorldPosition(mid.clone()).y < .04 && size.y > .12 && size.x < 2.2 && size.z < 2.2 && (wide > 0 || size.x * size.z > .02)) {
      const shade = contactShadow(size.x * 1.45 + .06, size.z * 1.45 + .06)
      shade.position.set(mid.x, room.min.y + .022, mid.z)
      parent.worldToLocal(shade.position)
      shade.userData.excludeFromBake = true
      parent.add(shade)
    }
  }
}