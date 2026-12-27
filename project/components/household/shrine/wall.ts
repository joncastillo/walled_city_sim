import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { random, rod, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A doorway earth-god shrine that hangs on a wall: painted paper in a lacquered frame, a pleated red
// swag, two gold paper flowers, two red candle lamps, an incense burner, tea cups and oranges.
// Origin at the middle of the back, facing +Z. It is 0.37 wide, 0.6 tall and about 0.09 deep.
const han = '"DFKai-SB", "KaiTi", "STKaiti", "PMingLiU", "MingLiU_HKSCS", "SimSun", serif'
const std = (color: string, roughness = .7, metalness = 0, extra: T.MeshStandardMaterialParameters = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })

function add(o: T.Group, geometry: T.BufferGeometry, material: T.Material, at: XYZ) {
  const m = new T.Mesh(geometry, material)
  m.position.set(...at)
  o.add(m)
  return m
}
// Shrine lamps and embers stay lit by day, so these are not tagged as street lamps.
const lit = (color: string) => new T.MeshBasicMaterial({ color })
const slab = (o: T.Group, at: XYZ, [w, h, d]: XYZ, material: T.Material) =>
  add(o, new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * .3), material, at)
const turned = (o: T.Group, profile: [number, number][], material: T.Material, at: XYZ, sides = 18) =>
  add(o, new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides), material, at)

function paper(o: T.Group) {
  const map = canvasMap(256, 384, c => {
    c.fillStyle = '#8e2414'; c.fillRect(0, 0, 256, 384)
    c.strokeStyle = '#c99c3c'; c.lineWidth = 6; c.strokeRect(12, 12, 232, 360)
    c.lineWidth = 2; c.strokeRect(24, 24, 208, 336)
    c.fillStyle = '#e0b552'; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.font = 'bold 34px ' + han
    ;[...'\u{9580}\u{53e3}\u{571f}\u{5730}\u{8ca1}\u{795e}'].forEach((t, i) => c.fillText(t, 150, 66 + i * 46))
    c.font = 'bold 27px ' + han
    ;[...'\u{4e94}\u{65b9}\u{4e94}\u{571f}'].forEach((t, i) => c.fillText(t, 92, 112 + i * 38))
    // Incense soot rising from the burner, and water marks in the paper.
    const soot = c.createLinearGradient(0, 384, 0, 90)
    soot.addColorStop(0, 'rgba(14,6,3,.7)'); soot.addColorStop(1, 'rgba(14,6,3,0)')
    c.fillStyle = soot; c.fillRect(0, 90, 256, 294)
    const r = random(17)
    for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(20,8,4,' + r() * .35 + ')'; c.fillRect(r() * 256, r() * 384, 1 + r() * 2, 1 + r() * 2) }
  })
  add(o, new T.PlaneGeometry(.25, .39), std('#fff', .85, 0, { map, emissive: '#fff', emissiveMap: map, emissiveIntensity: .1 }), [0, .025, .009])
}

// A hanging length of cloth with soft vertical folds.
function pleats(o: T.Group, at: XYZ, w: number, h: number, folds: number, cloth: T.Material, hem: (u: number) => number) {
  const g = new T.PlaneGeometry(w, h, folds * 6, 6), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w + .5, down = .5 - p.getY(i) / h
    p.setXYZ(i, p.getX(i), h / 2 - down * h * hem(u), Math.sin(u * folds * Math.PI * 2) * .006 * (.35 + down))
  }
  g.computeVertexNormals()
  add(o, g, cloth, at)
}

function goldFlower(o: T.Group, at: XYZ, side: number, gilt: T.Material, cloth: T.Material) {
  const petal = new T.SphereGeometry(1, 8, 5)
  for (const [ring, count, long] of [[0, 11, .046], [1, 7, .029]]) {
    for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 2 + ring * .3
      const m = add(o, petal, gilt, [at[0] + Math.cos(a) * long * .62, at[1] + Math.sin(a) * long * .62, at[2] + ring * .006])
      m.scale.set(long * .55, long * .2, .004); m.rotation.z = a
    }
  }
  add(o, new T.SphereGeometry(.012, 10, 8), cloth, [at[0], at[1], at[2] + .012])
  // Two red sash tails under the flower.
  for (const lean of [-.14, .2]) {
    const tail = add(o, new T.PlaneGeometry(.022, .15, 1, 1), cloth, [at[0] + side * lean * .1, at[1] - .11, at[2] - .004])
    tail.rotation.z = lean * side
  }
}

export function wallShrine(o: T.Group) {
  const lacquer = std('#5e0d0a', .35), dark = std('#2c0806', .5), gilt = std('#d8a838', .24, .7, { emissive: '#3c2804' })
  const cloth = std('#86120e', .8, 0, { side: T.DoubleSide })
  slab(o, [0, .02, .004], [.32, .46, .008], dark)
  paper(o)
  for (const s of [-1, 1]) {
    slab(o, [s * .148, .02, .024], [.032, .45, .04], lacquer)
    rod(o, [s * .129, -.17, .028], [s * .129, .23, .028], .0035, gilt, 8)
  }
  // Crest board with a scalloped top edge.
  const crest = new T.Shape()
  crest.moveTo(-.18, 0); crest.lineTo(.18, 0)
  crest.quadraticCurveTo(.15, .012, .145, .035); crest.quadraticCurveTo(.09, .03, .065, .058)
  crest.quadraticCurveTo(0, .09, -.065, .058); crest.quadraticCurveTo(-.09, .03, -.145, .035)
  crest.quadraticCurveTo(-.15, .012, -.18, 0)
  add(o, new T.ExtrudeGeometry(crest, { depth: .022, bevelThickness: .004, bevelSize: .004, bevelSegments: 2 }), lacquer, [0, .238, .024])
  add(o, new T.TorusGeometry(.019, .0045, 8, 24), gilt, [0, .272, .052])
  pleats(o, [0, .222, .062], .32, .06, 8, cloth, u => .62 + .38 * Math.abs(Math.cos(u * Math.PI * 3)))
  for (const s of [-1, 1]) pleats(o, [s * .158, .09, .056], .045, .31, 2, cloth, u => .9 + .1 * (s > 0 ? 1 - u : u))
  const r = random(29)
  for (let i = 0; i < 46; i++) {
    const u = i / 45, y = .222 + .03 - .06 * (.62 + .38 * Math.abs(Math.cos(u * Math.PI * 3)))
    rod(o, [(u - .5) * .31, y, .066], [(u - .5) * .31 + (r() - .5) * .003, y - .018 - r() * .006, .066], .0013, gilt, 4)
  }
  for (const s of [-1, 1]) goldFlower(o, [s * .105, .15, .058], s, gilt, cloth)
  // Shelf, apron and painted frieze.
  slab(o, [0, -.19, .047], [.37, .022, .09], lacquer)
  const frieze = canvasMap(512, 80, c => {
    c.fillStyle = '#5a0e0a'; c.fillRect(0, 0, 512, 80)
    c.strokeStyle = '#b98d33'; c.lineWidth = 4; c.strokeRect(8, 8, 496, 64)
    c.fillStyle = '#d0a444'; c.font = 'bold 44px ' + han; c.textAlign = 'center'; c.textBaseline = 'middle'
    ;[...'\u{51fa}\u{5165}\u{5e73}\u{5b89}'].forEach((t, i) => c.fillText(t, 112 + i * 96, 42))
  })
  slab(o, [0, -.234, .03], [.33, .062, .045], lacquer)
  add(o, new T.PlaneGeometry(.3, .047), std('#fff', .5, .2, { map: frieze }), [0, -.234, .0535])
  // Red electric candles on turned brass holders.
  for (const x of [-.13, .13]) {
    turned(o, [[0, 0], [.02, 0], [.019, .006], [.006, .012], [.005, .045], [.012, .052], [0, .052]], gilt, [x, -.179, .05])
    rod(o, [x, -.128, .05], [x, -.075, .05], .0065, std('#8c150f', .4), 10)
    const bulb = add(o, new T.SphereGeometry(.01, 12, 10), lit('#ff4a22'), [x, -.064, .05])
    bulb.scale.y = 1.5
  }
  // Incense burner: a footed brass bowl full of pale ash.
  turned(o, [[0, 0], [.022, 0], [.02, .007], [.034, .022], [.036, .036], [.04, .042], [.035, .043], [.031, .034]], gilt, [0, -.179, .06], 24)
  add(o, new T.CircleGeometry(.032, 20).rotateX(-Math.PI / 2), std('#8d877c', 1), [0, -.142, .06])
  for (const [dx, lean, length] of [[-.009, -.02, .11], [0, .003, .13], [.009, .024, .095]]) {
    const tip: XYZ = [dx + lean, -.142 + length, .058]
    rod(o, [dx, -.145, .06], tip, .0016, std('#7d4a26', .9), 5)
    rod(o, tip, [tip[0] + lean * .08, tip[1] + .012, tip[2]], .0018, std('#8e8a84', 1), 5)
    add(o, new T.SphereGeometry(.0026, 6, 5), lit('#ff7a2a'), tip)
  }
  // Three porcelain tea cups with a red band, and two oranges.
  const china = std('#c4c2b6', .22, 0, { side: T.DoubleSide }), band = std('#8b241a', .3)
  for (const x of [-.088, -.058, .058]) {
    const at: XYZ = [x, -.179, x === -.058 ? .078 : .066]
    turned(o, [[0, .002], [.008, 0], [.009, .004], [.013, .016], [.0145, .03], [.0128, .03], [.0115, .018], [0, .008]], china, at)
    add(o, new T.TorusGeometry(.0136, .0012, 4, 20).rotateX(Math.PI / 2), band, [at[0], at[1] + .022, at[2]])
    add(o, new T.CircleGeometry(.012, 16).rotateX(-Math.PI / 2), std('#4a2a0c', .15), [at[0], at[1] + .024, at[2]])
  }
  // Years of incense have blackened the plaster above, and the two lamps throw a red pool on it either side.
  const wash = (w: number, h: number, at: XYZ, draw: (c: CanvasRenderingContext2D) => void, additive = false) => {
    const map = canvasMap(256, 256, draw)
    const material = additive ? new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: T.AdditiveBlending })
      : new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 1 })
    add(o, new T.PlaneGeometry(w, h), material, at)
  }
  wash(.46, .5, [0, .47, -.0015], c => {
    const s = random(61)
    for (let i = 0; i < 260; i++) {
      const up = s() ** 1.4, x = 128 + (s() - .5) * (70 + up * 150), y = 246 - up * 215, far = 8 + s() * 24
      const dab = c.createRadialGradient(x, y, 0, x, y, far)
      dab.addColorStop(0, `rgba(18,11,6,${.2 * (1 - up)})`)
      dab.addColorStop(1, 'rgba(18,11,6,0)')
      c.fillStyle = dab
      c.fillRect(x - far, y - far, far * 2, far * 2)
    }
  })
  for (const x of [-.2, .2]) wash(.3, .36, [x, -.08, -.001], c => {
    const glow = c.createRadialGradient(128, 128, 0, 128, 128, 126)
    glow.addColorStop(0, 'rgba(120,30,10,.34)')
    glow.addColorStop(1, 'rgba(120,30,10,0)')
    c.fillStyle = glow
    c.fillRect(0, 0, 256, 256)
  }, true)
  // Thin smoke drawn up from each stick.
  const smoke = new T.MeshBasicMaterial({ color: '#c8c2b8', transparent: true, opacity: .07, depthWrite: false })
  for (const [x, y, sway] of [[-.029, -.02, -1], [.003, .001, 1], [.033, -.034, .6]]) {
    const path = new T.CatmullRomCurve3(Array.from({ length: 5 }, (_, i) => new T.Vector3(x + Math.sin(i * 1.3 + x * 90) * .0025 * i * sway, y + i * .03, .066 + i * .002)))
    add(o, new T.TubeGeometry(path, 40, .0009, 4), smoke, [0, 0, 0])
  }
  // Wax run down the holders, fallen ash on the shelf and two folded red paper offerings.
  const wax = std('#8c150f', .3)
  for (const x of [-.13, .13]) for (let i = 0; i < 5; i++) {
    const a = i * 2.3, drop = add(o, new T.SphereGeometry(.0028, 6, 5), wax, [x + Math.cos(a) * .0062, -.128 + (i % 3) * .012, .05 + Math.sin(a) * .0062])
    drop.scale.y = 2.2
  }
  for (let i = 0; i < 90; i++) {
    const a = r() * 7, far = .03 + r() * r() * .08
    add(o, new T.CircleGeometry(.0008 + r() * .0017, 5).rotateX(-Math.PI / 2), std('#9a948a', 1), [Math.cos(a) * far, -.1785, .06 + Math.sin(a) * far * .35])
  }
  for (const [x, turn] of [[-.036, .5], [.034, -.3]]) add(o, new T.BoxGeometry(.022, .0035, .016), std('#c0261a', .8), [x, -.177, .084]).rotation.y = turn
  const peel = std('#c8640f', .55)
  for (const [x, y, z] of [[.087, -.161, .066], [.116, -.163, .05]]) {
    add(o, new T.SphereGeometry(.0175, 16, 12), peel, [x, y, z]).scale.y = .88
    rod(o, [x, y + .014, z], [x + .002, y + .019, z], .002, std('#38491c', .9), 6)
  }
}
