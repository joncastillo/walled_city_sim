import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod, wire, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { oldConcrete, paintedSteel } from '../rest-studies/finish'

// The ironwork and odd building pieces that hold a roof garden together.

const rusty = () => paintedSteel('#6a452e', 3, 71)
const dark = () => paintedSteel('#3b3733', 1.8, 72)
const grey = () => paintedSteel('#84878a', 1.2, 73)

// Twine wound several turns round an upright, with two loose ends.
export function tie(p: T.Object3D, at: XYZ, radius: number, seed: number) {
  const r = random(seed), turns: XYZ[] = []
  for (let i = 0; i <= 48; i++) {
    const a = i / 8 * Math.PI * 2
    turns.push([at[0] + Math.cos(a) * radius, at[1] + i * .0009 + (r() - .5) * .004, at[2] + Math.sin(a) * radius])
  }
  wire(p, turns, .0028, '#8d7a54')
  for (const s of [-1, 1]) wire(p, [turns[s < 0 ? 0 : 48], [at[0] + radius + .012 * s, at[1] - .03, at[2] + .02 * s], [at[0] + radius + .02 * s, at[1] - .09 - r() * .04, at[2] + .025 * s]], .0022, '#8d7a54')
}

// A rusty post on a concrete block, wire tied round it in two places.
export function rustPost(height: number, seed: number) {
  const g = new T.Group()
  const foot = new T.Mesh(new RoundedBoxGeometry(.12, .08, .12, 2, .012), oldConcrete('#8d8575', 46))
  foot.position.y = .04
  g.add(foot)
  rod(g, [0, .06, 0], [.008, height, 0], .017, rusty(), 10)
  const cap = new T.Mesh(new T.SphereGeometry(.02, 10, 6), rusty())
  cap.position.set(.008, height, 0)
  g.add(cap)
  tie(g, [.005, height * .72, 0], .021, seed)
  tie(g, [.002, height * .41, 0], .021, seed + 1)
  return g
}

// An old water pipe stood up as a support, with a socket and a capped top.
export function standingPipe(height: number) {
  const g = new T.Group()
  rod(g, [0, .001, 0], [0, height, 0], .019, grey(), 12)
  for (const y of [.02, height * .55, height - .02]) rod(g, [0, y - .018, 0], [0, y + .018, 0], .025, dark(), 12)
  return g
}

// Window-bar offcuts leaned together as a trellis and tied where they cross. It leans back toward -X by 'lean'.
export function trellis(wide: number, high: number, lean: number, seed: number) {
  const g = new T.Group(), r = random(seed)
  const at = (z: number, y: number): XYZ => [-lean * y / high, y, z]
  const uprights = [-.5, -.17, .2, .5].map(s => s * wide)
  uprights.forEach((z, i) => {
    const top = high * (.86 + r() * .14)
    rod(g, at(z + (r() - .5) * .05, .006), at(z + (r() - .5) * .08, top), i % 3 ? .006 : .009, rusty(), 7)
  })
  for (const y of [high * .3, high * .66]) {
    rod(g, at(-wide * .57, y), at(wide * .57, y + (r() - .5) * .06), .007, rusty(), 7)
    for (const z of [uprights[1], uprights[3]]) tie(g, at(z, y - .012), .012, seed + Math.round(z * 100))
  }
  rod(g, at(-wide * .5, high * .12), at(wide * .34, high * .8), .005, rusty(), 6)
  return g
}

// A tall screen of thin iron bars on two rails, as round a cage or a drying rack. It stands in the YZ plane.
export function barScreen(wide: number, high: number) {
  const g = new T.Group()
  for (const z of [-wide / 2, wide / 2]) rod(g, [0, .001, z], [0, high, z], .014, dark(), 9)
  for (let i = 1; i < 6; i++) {
    const z = -wide / 2 + i * wide / 6
    rod(g, [.004, .12, z], [.004, high - .03 - (i % 3) * .02, z + (i === 4 ? .025 : 0)], .0055, i % 2 ? dark() : rusty(), 6)
  }
  for (const y of [.14, high * .52, high - .12]) rod(g, [-.006, y, -wide / 2], [-.006, y, wide / 2], .008, dark(), 7)
  return g
}

// A white corrugated sheet, rolls running up its length. It stands on y = 0 in the YZ plane, facing +X.
export function whiteSheet(wide: number, long: number) {
  const g = new T.Group()
  const r = random(91)
  const map = canvasMap(256, 512, c => {
    c.fillStyle = '#cfd1cb'
    c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 900; i++) { c.fillStyle = r() < .6 ? 'rgba(98,90,70,.14)' : 'rgba(255,255,255,.2)'; c.fillRect(r() * 256, r() * 512, 1 + r() * 4, 2 + r() * 10) }
    for (let i = 0; i < 26; i++) {
      const x = r() * 256, y = r() < .6 ? 420 + r() * 90 : r() * 40
      const run = c.createLinearGradient(0, y, 0, y + 80)
      run.addColorStop(0, 'rgba(134,76,34,.6)'); run.addColorStop(1, 'rgba(134,76,34,0)')
      c.fillStyle = run; c.fillRect(x, y, 2 + r() * 7, 80)
    }
    c.fillStyle = 'rgba(96,88,66,.35)'; c.fillRect(0, 466, 256, 46)
    // Dirt lies in the troughs, so that the rolls read where no light rakes them.
    const rolls = wide / .076
    for (let x = 0; x < 256; x++) {
      const crest = Math.sin((x / 256 - .5) * rolls * Math.PI * 2)
      c.fillStyle = crest < 0 ? `rgba(40,38,30,${-crest * .34})` : `rgba(255,255,250,${crest * .22})`
      c.fillRect(x, 0, 1, 512)
    }
  })
  const geometry = new T.PlaneGeometry(wide, long, Math.round(wide / .076) * 8, 1), at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, Math.sin(at.getX(i) / .076 * Math.PI * 2) * .012)
  geometry.translate(0, long / 2, 0).rotateY(Math.PI / 2)
  geometry.computeVertexNormals()
  g.add(new T.Mesh(geometry, new T.MeshStandardMaterial({ map, roughness: .55, metalness: .2, side: T.DoubleSide })))
  return g
}

// A grey cast coping slab with broken arrises, lying along +Z about its own centre.
export function copingSlab(wide: number, thick: number, long: number, seed: number) {
  const r = random(seed), geometry = new RoundedBoxGeometry(wide, thick, long, 3, .014), at = geometry.attributes.position
  // Chips: corners of the slab pulled in by their place, so that shared vertices move together.
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), n = Math.sin(x * 91 + y * 57 + z * 23 + seed) * Math.sin(z * 67 - x * 31)
    if (n > .45) at.setXYZ(i, x * (1 - (n - .45) * .16), y * (1 - (n - .45) * .2), z)
  }
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, oldConcrete(r() < .5 ? '#8c887e' : '#9a958a', 47 + seed % 2))
  return mesh
}

// A red rag thrown over a sawn stump: folds falling from a humped middle.
export function ragOnStump(seed: number) {
  const g = new T.Group(), r = random(seed)
  const stump = new T.Mesh(new T.CylinderGeometry(.052, .058, .24, 11), oldConcrete('#6a5238', 52))
  stump.position.y = .12
  g.add(stump)
  const cloth = new T.RingGeometry(.001, 1, 44, 12).rotateX(-Math.PI / 2), at = cloth.attributes.position, turn = r() * 6
  for (let i = 0; i < at.count; i++) {
    const ux = at.getX(i), uz = at.getZ(i), share = Math.hypot(ux, uz), a = Math.atan2(uz, ux)
    // A square rag: four corners hang lower than its sides, one lowest of all.
    const edge = .135 / Math.max(Math.abs(Math.cos(a - turn)), Math.abs(Math.sin(a - turn))) + .05 * Math.max(0, Math.cos(a - 2)) ** 3
    const d = share * edge, over = Math.max(0, d - .056)
    const fold = (Math.sin(a * 7 + turn) + .5 * Math.sin(a * 13)) * Math.min(.022, over * .35)
    // On top of the stump it lies rumpled; over the edge it falls close round the sides.
    const reach = Math.min(d, .06 + over * .16) + (over ? Math.max(-.004, fold) : 0)
    at.setXYZ(i, Math.cos(a) * reach, .248 - Math.min(.2, over * (1.25 - .2 * Math.sin(a * 2))) + (over ? 0 : Math.sin(ux * 17 + uz * 9) * .006 + .006), Math.sin(a) * reach)
  }
  cloth.computeVertexNormals()
  g.add(new T.Mesh(cloth, new T.MeshStandardMaterial({ color: '#a8261f', roughness: .95, side: T.DoubleSide })))
  return g
}
