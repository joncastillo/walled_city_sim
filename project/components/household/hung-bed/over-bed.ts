import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../engine/objects'
import { suspend } from '../../../../engine/cloth'
import { textureURL } from '../../../../engine/quality'
import { pictureInView, picturesInView } from '../../../../engine/view-pictures'
import { canvasMap } from '../../../materials/canvas-map'
import { asCloth } from '../../../materials/grain'
import { chipped, plain, softBox } from '../worn-kit'
import { printed, worn } from '../cloth/print'
import { bagShape } from '../hung-bags'
import { pad } from './pad'
import { print } from './cloth'
import { hungBed } from './index'
import { bearers, cornerStraps, drapedQuilt, handGrime, lashing } from './slung-fittings'

// An iron bed on the floor with a second one slung over it, and what a household keeps in, under and on it.
// Metres. Origin on the floor under the middle; the length runs along x, the open side faces +z and the back
// stands .38 behind. The pillows are at opposite ends, head to foot.

let grass: T.MeshStandardMaterial | undefined
// A woven rush mat, laid over the mattress for coolness.
function rush() {
  return grass ??= new T.MeshStandardMaterial({ roughness: .82, map: canvasMap(512, 256, c => {
    const r = random(77)
    c.fillStyle = '#9b8450'
    c.fillRect(0, 0, 512, 256)
    for (let y = 0; y < 256; y += 4) for (let x = (y / 4 % 2) * 6; x < 512; x += 12) {
      c.fillStyle = ['#b7a066', '#a58c55', '#c2ad74', '#8d7645'][Math.floor(r() * 4)]
      c.fillRect(x, y, 10, 3)
    }
    // Cotton warp threads, and the darker patch where someone sleeps.
    for (let x = 4; x < 512; x += 32) { c.fillStyle = '#5d4c2c'; c.fillRect(x, 0, 1.5, 256) }
    const worn = c.createRadialGradient(200, 128, 10, 200, 128, 190)
    worn.addColorStop(0, 'rgba(70,45,20,.3)'); worn.addColorStop(1, 'rgba(70,45,20,0)')
    c.fillStyle = worn
    c.fillRect(0, 0, 512, 256)
  }) })
}

// The printed cloths are pictures in ./textures: quilt and lining repeat every 45 by 90 cm, towel is one towel.
const pictures = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })
const fabrics = new Map<string, T.MeshStandardMaterial>()
function cotton(name: 'quilt' | 'lining' | 'towel', tint = '#ffffff') {
  const key = name + tint
  let made = fabrics.get(key)
  if (made) return made
  const file = name + '.webp', url = textureURL('hung-bed-' + file, pictures['./textures/' + file])
  const map = picturesInView() ? pictureInView(file, url) : new T.TextureLoader().load(url)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  made = asCloth(new T.MeshStandardMaterial({ map, color: tint, roughness: .93, side: T.DoubleSide }))
  fabrics.set(key, made)
  return made
}

// A sheet hung from its top edge in folds that open towards the hem. It sways as Mei passes.
function hang(g: T.Object3D, [x, y, z]: XYZ, width: number, drop: number, material: T.Material, folds: number, depth: number, seed: number) {
  const geometry = new T.PlaneGeometry(width, drop, Math.ceil(folds * 10), 14)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / width + .5, down = .5 - at.getY(i) / drop
    const a = u * folds * Math.PI * 2 + seed
    at.setXYZ(i, at.getX(i) * (.93 + .07 * down), at.getY(i) - drop / 2 - .012 * down * down * Math.sin(a * .5),
      depth * (.35 + .65 * down) * (Math.sin(a) + .25 * Math.sin(a * 2.7 + 1)))
  }
  geometry.computeVertexNormals()
  const sheet = new T.Mesh(geometry, material)
  sheet.position.set(x, y, z)
  const holder = new T.Group()
  holder.add(sheet)
  g.add(holder)
  suspend(holder, width, drop, .05, .02, 1.5)
  return sheet
}

function tube(g: T.Object3D, points: XYZ[], radius: number, material: T.Material) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', .15)
  g.add(new T.Mesh(new T.TubeGeometry(curve, points.length * 12, radius, 10), material))
}

// The bed that stands on the floor: two hooped end frames, side tubes, boards, mattress and rush mat.
function ironBed(g: T.Group, wood: T.Material, colour: string) {
  const paint = chipped(colour), rubber = plain('#181612', .9), rust = chipped('#6a4830')
  const w = .9, d = .36
  for (const s of [-1, 1]) {
    tube(g, [[s * w, .02, -d], [s * w, .68, -d], [s * w, .77, -d * .5], [s * w, .79, 0], [s * w, .77, d * .5], [s * w, .68, d], [s * w, .02, d]], .019, paint)
    for (const y of [.3, .54]) rod(g, [s * w, y, -d], [s * w, y, d], .012, paint, 10)
    for (const z of [-.18, 0, .18]) rod(g, [s * w, .54, z], [s * w, z ? .765 : .785, z], .008, paint, 8)
    // Feet in rubber cups, rusted where the mop reaches.
    for (const z of [-d, d]) {
      rod(g, [s * w, 0, z], [s * w, .035, z], .027, rubber, 14)
      rod(g, [s * w, .035, z], [s * w, .12, z], .0198, rust, 14)
    }
  }
  for (const z of [-d, d]) {
    rod(g, [-w, .34, z], [w, .34, z], .019, paint, 14)
    // Welded collars where the rails meet the posts.
    for (const s of [-1, 1]) rod(g, [s * (w - .055), .34, z], [s * w, .34, z], .026, paint, 14)
  }
  for (let i = 0; i < 6; i++) softBox(g, [0, .367, -.31 + i * .124], [w * 2 - .04, .022, .116], wood, .004, .5)
  pad(g, [0, .431, 0], [w * 2 - .07, .104, d * 2 - .03], print('ticking'), .034, .003, 5)
  pad(g, [.02, .489, .004], [w * 2 - .16, .012, d * 2 - .07], rush(), .004, .0012, 2)
  // The mat's bound edge.
  for (const z of [-d + .038, d - .03]) box(g, [.02, .491, z], [w * 2 - .17, .011, .016], plain('#4a3c24', .9))
}

// Head at -x: a towel over the pillow, and the quilt folded in thirds at the other end.
function lowerBedding(g: T.Group) {
  const pillow = pad(g, [-.64, .545, -.01], [.3, .11, .48], print('pillow'), .052, .007, 3)
  pillow.rotation.y = .06
  const quilt = cotton('quilt'), inside = cotton('lining')
  for (const [i, [material, wide, high]] of ([[quilt, .56, .075], [inside, .535, .022], [quilt, .55, .07]] as const).entries()) {
    const y = [.533, .578, .622][i]
    const fold = pad(g, [.52 - i * .012, y, -.01 + i * .006], [wide, high, .62], material, high / 2, .007, i * 4)
    fold.rotation.y = (i - 1) * .025
  }
  // A palm-leaf fan left on the mat, its ribs spreading from the handle.
  const leaf = plain('#b39a5e', .85), rib = plain('#7a6236', .8)
  const fan = new T.Mesh(new T.CylinderGeometry(.11, .11, .006, 28), leaf)
  fan.position.set(.04, .501, .13)
  fan.scale.z = .88
  g.add(fan)
  const rim = new T.Mesh(new T.TorusGeometry(.11, .004, 6, 32), rib)
  rim.rotation.x = Math.PI / 2
  rim.position.copy(fan.position)
  rim.scale.y = .88
  g.add(rim)
  for (let i = -4; i <= 4; i++) rod(g, [-.05, .506, .13], [.04 + .1 * Math.cos(i * .34), .506, .13 + .085 * Math.sin(i * .34)], .0016, rib, 5)
  rod(g, [-.19, .503, .13], [-.045, .503, .13], .009, rib, 8)
}

// A vinyl suitcase with piped edges, pressed corners, two catches and a handle.
function suitcase(g: T.Object3D, [x, y, z]: XYZ, [w, h, d]: XYZ, colour: string) {
  const shell = chipped(colour), metal = plain('#9a937c', .35, .8), hide = plain('#2d1f16', .6)
  softBox(g, [x, y + h / 2, z], [w, h, d], shell, .026, .4)
  softBox(g, [x, y + h * .56, z + d / 2], [w - .03, .012, .006], hide, .002)
  for (const sx of [-1, 1]) {
    for (const sy of [0, 1]) softBox(g, [x + sx * (w / 2 - .022), y + .022 + sy * (h - .044), z + d / 2 - .012], [.05, .05, .03], metal, .012)
    softBox(g, [x + sx * w * .27, y + h * .56, z + d / 2 + .006], [.036, .04, .01], metal, .004)
  }
  tube(g, [[x - .08, y + h * .56, z + d / 2 + .004], [x - .055, y + h * .56, z + d / 2 + .034],
    [x + .055, y + h * .56, z + d / 2 + .034], [x + .08, y + h * .56, z + d / 2 + .004]], .008, hide)
}

function slipper(g: T.Object3D, x: number, z: number, turn: number, strap: string) {
  const one = new T.Group()
  softBox(one, [0, .011, 0], [.092, .022, .235], plain('#cfc3a4', .85), .011)
  softBox(one, [0, .023, .002], [.086, .004, .225], plain(strap, .7), .002)
  tube(one, [[-.042, .024, .02], [-.02, .058, .045], [0, .064, .055], [.02, .058, .045], [.042, .024, .02]], .011, plain(strap, .65))
  one.position.set(x, 0, z)
  one.rotation.y = turn
  g.add(one)
}

// A taped grocery carton, its trade name stamped on the front.
const card = () => printed('overbed-carton', 256, 256, (c, r) => {
  c.fillStyle = '#9c7a4e'; c.fillRect(0, 0, 256, 256)
  c.fillStyle = 'rgba(190,160,108,.85)'; c.fillRect(100, 0, 56, 256)
  c.strokeStyle = c.fillStyle = 'rgba(96,40,30,.75)'; c.lineWidth = 6; c.strokeRect(20, 150, 70, 60)
  c.font = 'bold 40px "Noto Serif CJK TC", serif'; c.fillText('\u5bb9\u6613', 164, 190)
  worn(c, r, 256, 256, 1.4)
}, .92)

function underneath(g: T.Group, variant: number) {
  suitcase(g, [-.52, 0, -.06], [.52, .2, .5], variant ? '#3f4a58' : '#6e3f30')
  suitcase(g, [-.5, .2, -.07], [.44, .085, .42], variant ? '#7a5a34' : '#4d6068')
  if (variant) softBox(g, [.12, .114, -.08], [.44, .224, .44], card(), .008, .44)
  else suitcase(g, [.12, 0, -.08], [.48, .25, .48], '#52684e')
  // An enamel basin turned over, its blue rim on the floor.
  const bowl = new T.Mesh(new T.LatheGeometry([[.17, 0], [.172, .012], [.155, .02], [.118, .086], [.09, .102], [0, .106]]
    .map(([r, y]) => new T.Vector2(r, y)), 36), chipped('#d8d5c8'))
  bowl.position.set(.62, 0, -.1)
  g.add(bowl)
  const lip = new T.Mesh(new T.TorusGeometry(.171, .006, 8, 40), plain('#2f4a78', .3))
  lip.rotation.x = Math.PI / 2
  lip.position.set(.62, .008, -.1)
  g.add(lip)
  for (const [x, z, turn, strap] of [[-.04, .34, .12, '#2f5c80'], [.07, .35, -.06, '#2f5c80'], [.37, .37, .3, '#a4566a'], [.47, .34, .18, '#a4566a']] as const) slipper(g, x, z, turn, strap)
}

// The lower bed's curtain, drawn back to the foot on its wire.
function curtain(g: T.Group, tint: string) {
  const steel = plain('#8d8a7e', .35, .7), y = 1.28, z = .425
  wire(g, [[-.9, y + .004, z - .05], [0, y - .012, z], [.9, y + .004, z - .05]], .0028, steel)
  for (const s of [-1, 1]) rod(g, [s * .9, y + .004, .36], [s * .9, y + .004, z - .05], .005, steel, 8)
  hang(g, [.69, y - .024, z], .38, .84, cotton('quilt', tint), 4.5, .024, 1.4)
  for (let i = 0; i < 6; i++) {
    const ring = new T.Mesh(new T.TorusGeometry(.015, .0028, 6, 16), steel)
    ring.position.set(.515 + i * .07, y - .012, z)
    ring.rotation.y = Math.PI / 2
    g.add(ring)
  }
}

// A bamboo ladder leant on the slung bed's front rail, its rungs lashed on with cord.
function ladder(g: T.Group, upper: number) {
  const bamboo = plain('#a98e52', .55), joint = plain('#6d5a30', .7), cord = plain('#4a3a24', .95)
  // The stiles rest on the outer top edge of the rail (z .404, .1 above the boards) and stand a hand above it.
  const rest = upper + .1, top = rest + .11
  const zAt = (y: number) => .52 - y / rest * .1
  for (const x of [-.86, -.6]) {
    rod(g, [x, 0, zAt(0)], [x, top, zAt(top)], .016, bamboo, 12)
    for (let y = .13; y < top; y += .31) rod(g, [x, y - .007, zAt(y - .007)], [x, y + .007, zAt(y + .007)], .019, joint, 12)
  }
  for (let y = .25; y < top - .1; y += .27) {
    rod(g, [-.885, y, zAt(y)], [-.575, y, zAt(y)], .0125, bamboo, 10)
    for (const x of [-.86, -.6]) for (const d of [-.006, .006]) {
      const lash = new T.Mesh(new T.TorusGeometry(.019, .0032, 6, 14), cord)
      lash.position.set(x, y + d, zAt(y))
      lash.rotation.x = Math.PI / 2
      g.add(lash)
    }
  }
}

// What hangs from the front of the slung bed: towels over its rail, and two knotted bundles on strings.
function slungThings(g: T.Group, upper: number) {
  const rail = upper + .02, z = .425
  // The rail starts to the right of the ladder, which needs the rest of the front.
  for (const x of [-.54, .88]) rod(g, [x, rail, .38], [x, rail, z], .006, chipped('#5a564c'), 8)
  rod(g, [-.55, rail, z], [.89, rail, z], .0075, chipped('#8a867a'), 10)
  for (const [x, width, drop, tint] of [[-.24, .19, .3, '#dc9c96'], [.04, .14, .42, '#ffffff']] as const) {
    hang(g, [x, rail + .009, z + .012], width, drop, cotton('towel', tint), 1.6, .007, x * 9)
    softBox(g, [x, rail + .008, z], [width * .97, .014, .03], cotton('towel', tint), .007)
  }
  for (const [i, [x, colour]] of ([[.33, '#a8823c'], [.55, '#54707c']] as const).entries()) {
    const y = upper - .26, film = plain(colour, .7)
    const bag = new T.Mesh(bagShape(i * 2.3 + 1).scale(.078, .098, .062), film)
    bag.position.set(x, y, z)
    g.add(bag)
    const knot = new T.Mesh(new T.SphereGeometry(.018, 10, 8), film)
    knot.position.set(x, y + .094, z)
    g.add(knot)
    for (const s of [-1, 1]) {
      const ear = new T.Mesh(new T.ConeGeometry(.014, .05, 7), film)
      ear.position.set(x + s * .022, y + .108, z)
      ear.rotation.z = -s * 1
      g.add(ear)
    }
    wire(g, [[x, y + .098, z], [x, rail - .06, z], [x, rail, z + .008]], .0028, plain('#4a453c', .9))
  }
}

// 'variant' changes the paint, cases and curtain, so two flats do not keep the same things.
export function bedOverBed(wood: T.Material, { ceiling = 2.52, upper = 1.55, variant = 0 } = {}) {
  const g = new T.Group()
  ironBed(g, wood, variant ? '#5a5f68' : '#5d6e66')
  lowerBedding(g)
  underneath(g, variant)
  curtain(g, variant ? '#cfe0cc' : '#e8dcea')
  ladder(g, upper)
  const slung = hungBed(wood, .76, 1.76, ceiling - upper, false)
  slung.rotation.y = Math.PI / 2
  slung.position.y = upper
  g.add(slung)
  bearers(g, upper, wood)
  cornerStraps(g, upper)
  // Where a climber takes hold, between the ladder's stiles.
  handGrime(g, [-.73, upper + .052, .4048])
  drapedQuilt(g, upper, print('peony'))
  // The quilt's lining turned back below the pillow, as it was left that morning.
  const back = pad(g, [.43, upper + .178, -.02], [.17, .034, .7], cotton('lining'), .017, .008, 6)
  back.rotation.y = .07
  // The guard rail that keeps a sleeper from rolling out, tied to the two front hangers.
  const guard = chipped('#5a564c')
  rod(g, [-.8, upper + .31, .39], [.8, upper + .31, .39], .009, guard, 10)
  for (const x of [-.78, .78]) lashing(g, [x, upper + .31, .391])
  slungThings(g, upper)
  return g
}
