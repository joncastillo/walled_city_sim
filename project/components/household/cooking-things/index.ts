// The cooking things of a tenement corner: a one-ring gas stove and its cylinder, a seasoned wok, an enamel
// basin and water urn with a brass tap, dry-goods jars, a tiled splashback with hung utensils and a basket of
// greens. Each faces +Z with y measured from the surface it stands on, unless it says otherwise.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { memo, printed, cloth, solid, plain, worn } from '../cloth/print'
import { canvasMap } from '../../../materials/canvas-map'
import { basket } from '../../street/market-stall/stock'

type XYZ = [number, number, number]

function add(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: XYZ = [0, 0, 0]) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  g.add(mesh)
  return mesh
}
const slab = (g: T.Object3D, size: XYZ, at: XYZ, material: T.Material, round = .008) =>
  add(g, new RoundedBoxGeometry(...size, 2, Math.min(round, ...size.map(s => s * .45))), material, at)
const tube = (g: T.Object3D, points: XYZ[], radius: number, material: T.Material, tension = .5) =>
  add(g, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', tension), points.length * 8, radius, 8), material)
const turned = (profile: number[][], sides = 32) => new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), sides)
const flatRing = (radius: number, gauge: number) => new T.TorusGeometry(radius, gauge, 6, 36).rotateX(Math.PI / 2)

const brass = () => solid('#a8843f', .32, .8)
const alloy = () => solid('#a9aaa2', .38, .75)
const black = () => solid('#1d1b19', .55, .35)
const wood = () => solid('#5c3d24', .7)

// Enamel chipped to its black iron, mostly round the foot and lip.
const enamel = (key: string, colour: string) => printed('enamel-' + key, 256, 128, (c, r) => {
  c.fillStyle = colour; c.fillRect(0, 0, 256, 128)
  worn(c, r, 256, 128, 1.2)
  for (let i = 0; i < 22; i++) {
    const x = r() * 256, y = r() < .5 ? r() * 14 : 128 - r() * 16, s = 1 + r() * r() * 7
    c.fillStyle = '#7a4a28'; c.beginPath(); c.ellipse(x, y, s * 1.4, s, r() * 3, 0, 7); c.fill()
    c.fillStyle = '#1b1715'; c.beginPath(); c.ellipse(x, y, s * .8, s * .55, r() * 3, 0, 7); c.fill()
  }
}, .22)

// White glazed tiles gone yellow with cooking: dark grout, soot above the flame and grease runs.
export function splashback(width: number, height: number, flameAt: number) {
  const tile = .108, w = 768, h = Math.round(w * height / width)
  const map = printed('splashback' + width + height, w, h, (c, r) => {
    const step = w * tile / width
    c.fillStyle = '#6f6656'; c.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += step) for (let y = h - step; y > -step; y -= step) {
      const tone = 196 + r() * 24
      c.fillStyle = 'rgb(' + Math.round(tone) + ',' + Math.round(tone * .97) + ',' + Math.round(tone * .86) + ')'
      c.fillRect(x + 1.5, y + 1.5, step - 3, step - 3)
      c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x + 4, y + 4, step - 8, 3)
      if (r() < .12) { c.strokeStyle = 'rgba(70,55,35,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x + r() * step, y); c.lineTo(x + r() * step, y + step); c.stroke() }
    }
    const at = w * flameAt / width, soot = c.createRadialGradient(at, h, 10, at, h, h * .9)
    soot.addColorStop(0, 'rgba(40,24,8,.75)'); soot.addColorStop(.5, 'rgba(110,70,20,.34)'); soot.addColorStop(1, 'rgba(120,80,30,0)')
    c.fillStyle = soot; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(120,76,20,' + (.15 + r() * .35) + ')'; c.beginPath(); c.arc(at + (r() - .5) * r() * w * .7, h - r() * r() * h, 1 + r() * r() * 4, 0, 7); c.fill() }
    for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(128,84,26,.22)'; c.fillRect(r() * w, r() * h * .7, 2 + r() * 4, 20 + r() * 90) }
    worn(c, r, w, h)
  }, .2)
  return new T.Mesh(new T.PlaneGeometry(width, height), map)
}

// A one-ring table stove: pressed steel body on stub feet, pan supports, burner and a turning knob. 9 cm high.
export function gasStove() {
  const g = new T.Group(), shell = enamel('stove', '#cfc8ae'), iron = black()
  slab(g, [.32, .062, .3], [0, .045, 0], shell, .02)
  slab(g, [.325, .01, .305], [0, .079, 0], alloy(), .004)
  for (const x of [-.13, .13]) for (const z of [-.12, .12]) add(g, new T.CylinderGeometry(.014, .017, .016, 10), iron, [x, .008, z])
  add(g, turned([[0, 0], [.062, 0], [.058, .012], [.036, .016], [0, .016]]), iron, [0, .083, 0])
  add(g, flatRing(.038, .006), brass(), [0, .099, 0])
  add(g, flatRing(.1, .0055), iron, [0, .092, 0])
  for (let i = 0; i < 4; i++) {
    const prong = new T.Group()
    prong.rotation.y = i * Math.PI / 2 + .78
    g.add(prong)
    tube(prong, [[.1, .092, 0], [.092, .116, 0], [.055, .121, 0]], .0055, iron, .1)
  }
  add(g, new T.CylinderGeometry(.022, .025, .024, 20).rotateX(Math.PI / 2), iron, [.07, .045, .162])
  slab(g, [.006, .03, .006], [.07, .045, .176], alloy(), .002)
  return g
}

// The bottled gas under the counter, its paint knocked to rust, with a collar guard, valve and regulator.
export function gasCylinder() {
  const g = new T.Group(), paint = enamel('cylinder', '#8f2a1e')
  add(g, turned([[0, .02], [.085, .02], [.11, .06], [.112, .27], [.095, .315], [.05, .34], [0, .345]]), paint)
  add(g, new T.CylinderGeometry(.09, .09, .03, 28, 1, true), paint, [0, .015, 0])
  add(g, new T.CylinderGeometry(.062, .062, .07, 24, 1, true, .7, Math.PI * 2 - 1.4), paint, [0, .365, 0])
  add(g, flatRing(.062, .005), paint, [0, .4, 0])
  add(g, flatRing(.113, .003), black(), [0, .17, 0])
  add(g, new T.CylinderGeometry(.018, .02, .05, 14), brass(), [0, .365, 0])
  add(g, new T.CylinderGeometry(.03, .032, .022, 20), solid('#3f5a68', .45, .4), [0, .398, 0])
  return g
}

// The wok's skin, laid along its turned profile: the top half of the picture is the inside, from the middle of
// the bowl (top edge) out to the rim, and the bottom half is the outside, from the rim down to the middle.
const wokSkin = () => memo('wok-skin', () => {
  const paint = (rough: boolean) => canvasMap(256, 256, c => {
    const r = random(771)
    const band = c.createLinearGradient(0, 0, 0, 256)
    const stops: [number, string, string][] = rough
      ? [[0, '#4c4c4c', ''], [.18, '#585858', ''], [.34, '#707070', ''], [.5, '#8c8c8c', ''], [.6, '#c4c4c4', ''], [1, '#d8d8d8', '']]
      : [[0, '#81776a', ''], [.11, '#6c5d4c', ''], [.22, '#4a3626', ''], [.36, '#2e241d', ''], [.49, '#3a2a20', ''], [.56, '#6a4028', ''], [.72, '#3b2a20', ''], [.85, '#181513', ''], [1, '#100e0d', '']]
    for (const [at, colour] of stops) band.addColorStop(at, colour)
    c.fillStyle = band; c.fillRect(0, 0, 256, 256)
    // Baked oil and, outside, rust where the flame misses.
    for (let i = 0; i < 520; i++) {
      const x = r() * 256, y = r() * 256, outside = y > 133
      c.fillStyle = rough ? 'rgba(' + (i % 2 ? '40,40,40' : '210,210,210') + ',.22)'
        : outside ? (i % 3 ? 'rgba(148,78,36,.32)' : 'rgba(12,9,7,.45)') : (i % 3 ? 'rgba(22,12,6,.3)' : 'rgba(176,112,52,.24)')
      c.beginPath(); c.ellipse(x, y, 1 + r() * r() * 9, .6 + r() * r() * 4, 0, 0, 7); c.fill()
    }
    // The shovel's strokes: up and down the sides, and round the bottom.
    for (let i = 0; i < 150; i++) {
      c.fillStyle = rough ? 'rgba(30,30,30,.3)' : 'rgba(196,184,164,' + (.08 + r() * .16) + ')'
      if (i % 3) c.fillRect(r() * 256, r() * r() * 90, .8, 6 + r() * 30)
      else c.fillRect(r() * 256, r() * 70, 8 + r() * 40, .8)
    }
  })
  const map = paint(false), roughnessMap = paint(true)
  roughnessMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, roughnessMap, roughness: 1, metalness: .38, side: T.DoubleSide })
})

// A round-bottomed iron wok, its bottom scraped to brown-grey and its sides dark with years of oil, rusty outside
// where the flame misses, with a riveted wooden handle and a lifting ear. Its bottom is at y = 0 and the handle
// points to +X.
export function wok() {
  const g = new T.Group(), iron = wokSkin(), bare = solid('#6f675c', .34, .6), dark = solid('#2a241f', .45, .55)
  add(g, turned([[0, 0], [.055, .004], [.11, .028], [.15, .066], [.172, .102], [.178, .106], [.168, .105], [.146, .07], [.106, .033], [.052, .01], [0, .006]], 48), iron)
  // The rim is handled and knocked bright.
  add(g, flatRing(.174, .0035), bare, [0, .105, 0])
  // A skin of oil left in the bottom.
  add(g, new T.CircleGeometry(.036, 32).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: '#7a5418', transparent: true, opacity: .3, roughness: .05, metalness: .2, depthWrite: false }), [.006, .0085, -.004])
  for (const z of [-.012, .012]) add(g, new T.SphereGeometry(.0045, 10, 8), bare, [.1575, .089, z])
  tube(g, [[.165, .092, 0], [.215, .11, 0]], .011, dark)
  tube(g, [[.21, .108, 0], [.315, .142, 0]], .016, wood())
  add(g, new T.CylinderGeometry(.0175, .0175, .014, 14).rotateZ(-1.26), dark, [.217, .11, 0])
  add(g, new T.SphereGeometry(.016, 12, 8), wood(), [.315, .142, 0])
  add(g, new T.TorusGeometry(.036, .0065, 8, 18, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), dark, [-.17, .1, 0])
  return g
}

// Thin aluminium sheet tacked over a counter board, its front edge turned down. Its top is 3 mm above y = 0 and
// its front faces +Z. 'flameAt' and 'waterAt' are where the stove and the basin stand, from 0 to 1 along it.
export function worktop(width: number, depth: number, flameAt = .25, waterAt = .75) {
  const g = new T.Group(), w = 768, h = Math.round(w * depth / width)
  const skin = memo('worktop' + [width, depth, flameAt, waterAt].join(), () => {
    const map = canvasMap(w, h, c => {
      const r = random(419)
      c.fillStyle = '#a3a39a'; c.fillRect(0, 0, w, h)
      for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? 'rgba(232,232,222,.3)' : 'rgba(62,58,50,.2)'; c.fillRect(r() * w, r() * h, 3 + r() * r() * 60, 1) }
      const stain = (x: number, y: number, size: number, colour: string) => {
        const fade = c.createRadialGradient(x, y, 0, x, y, size)
        fade.addColorStop(0, 'rgba(' + colour + ',.5)'); fade.addColorStop(1, 'rgba(' + colour + ',0)')
        c.fillStyle = fade; c.fillRect(x - size, y - size, size * 2, size * 2)
      }
      // Grease and spilt sauce round the stove, and dirt packed against the wall.
      for (let i = 0; i < 60; i++) stain(flameAt * w + (r() - .5) * 330, r() * h, 5 + r() * r() * 46, i % 4 ? '96,62,18' : '48,26,10')
      for (let x = 0; x < w; x += 14) stain(x, r() * 8, 12 + r() * 22, '50,38,22')
      // Rings left by wet pots and bowls.
      c.lineWidth = 2.2
      for (let i = 0; i < 9; i++) { c.strokeStyle = 'rgba(214,218,206,' + (.25 + r() * .35) + ')'; c.beginPath(); c.arc(waterAt * w + (r() - .5) * 280, r() * h, 16 + r() * 36, r() * 6, r() * 6 + 4); c.stroke() }
      // Cuts from the cleaver in the middle, and the front edge rubbed bright.
      c.lineWidth = 1
      for (let i = 0; i < 70; i++) { const x = w * .5 + (r() - .5) * 190, y = h * .62 + (r() - .5) * h * .5; c.strokeStyle = 'rgba(48,44,38,.55)'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 8 + r() * 26, y + (r() - .5) * 8); c.stroke() }
      c.fillStyle = 'rgba(236,234,222,.4)'; c.fillRect(0, h - 9, w, 9)
      worn(c, r, w, h, .7)
    })
    return new T.MeshStandardMaterial({ map, roughness: .42, metalness: .55 })
  })
  slab(g, [width, .003, depth], [0, .0015, 0], skin, .001)
  slab(g, [width, .036, .003], [0, -.015, depth / 2 - .0015], skin, .001)
  const tack = solid('#4d4a42', .45, .7)
  for (let i = 0; i < 7; i++) add(g, new T.SphereGeometry(.0042, 8, 6), tack, [(i / 6 - .5) * (width - .04), -.022, depth / 2])
  return g
}

// A grubby checked cloth thrown over a front edge. The edge is at the origin, the counter behind it at -Z.
export function teaCloth() {
  const weave = cloth('tea-cloth', 128, 256, (c, r) => {
    c.fillStyle = '#c9c1a9'; c.fillRect(0, 0, 128, 256)
    c.fillStyle = 'rgba(58,86,120,.55)'
    for (let x = 14; x < 128; x += 36) c.fillRect(x, 0, 7, 256)
    for (let y = 10; y < 256; y += 36) c.fillRect(0, y, 128, 5)
    worn(c, r, 128, 256, 3)
  }, .25)
  const path = new T.CatmullRomCurve3([[0, .005, -.075], [0, .006, -.025], [0, .006, .002], [0, -.008, .008], [0, -.08, .007], [0, -.17, .009]].map(p => new T.Vector3(...p as XYZ)))
  const geometry = new T.PlaneGeometry(.1, 1, 16, 32), at = geometry.attributes.position, uv = geometry.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const t = 1 - uv.getY(i), u = at.getX(i), point = path.getPoint(t), hang = T.MathUtils.smoothstep(t, .42, 1)
    at.setXYZ(i, u * (1 - hang * .14) + hang * .006, point.y + hang * u * .12, point.z + hang * (.005 + .004 * Math.sin(u * 150)))
  }
  geometry.computeVertexNormals()
  const g = new T.Group()
  add(g, geometry, weave)
  return g
}

// The dirt that splashes and mops leave up the foot of a leg or board: a fading film facing +Z, from y = 0.
export function footGrime(width: number, height = .16) {
  const film = memo('foot-grime', () => {
    const map = canvasMap(128, 64, c => {
      const r = random(97), fade = c.createLinearGradient(0, 0, 0, 64)
      fade.addColorStop(0, 'rgba(36,26,16,0)'); fade.addColorStop(.6, 'rgba(36,26,16,.28)'); fade.addColorStop(1, 'rgba(24,18,12,.75)')
      c.fillStyle = fade; c.fillRect(0, 0, 128, 64)
      for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(30,20,10,' + (.2 + r() * .4) + ')'; c.beginPath(); c.arc(r() * 128, 64 - r() * r() * 52, .5 + r() * 2, 0, 7); c.fill() }
    })
    return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .8 })
  })
  const g = new T.Group()
  add(g, new T.PlaneGeometry(width, height), film, [0, height / 2, 0])
  return g
}

// A white enamel wash basin with a blue lip and a red flower, part full of water.
export function washBasin() {
  const g = new T.Group(), white = enamel('basin', '#dedbcd'), blue = solid('#27447a', .25)
  add(g, turned([[0, .002], [.098, 0], [.108, .01], [.15, .105], [.166, .112], [.157, .117], [.14, .108], [.1, .016], [0, .012]]), white)
  add(g, flatRing(.165, .0045), blue, [0, .114, 0])
  const water = new T.MeshStandardMaterial({ color: '#9fb4ae', transparent: true, opacity: .28, roughness: .03, metalness: .2, depthWrite: false })
  add(g, new T.CircleGeometry(.129, 32).rotateX(-Math.PI / 2), water, [0, .07, 0])
  const red = solid('#a52f25', .3)
  for (let i = 0; i < 5; i++) add(g, new T.SphereGeometry(.011, 10, 8), red, [Math.cos(i * 1.257) * .016, .06 + Math.sin(i * 1.257) * .016, .131]).scale.z = .15
  add(g, new T.SphereGeometry(.008, 8, 6), solid('#c9a23a', .3), [0, .06, .134]).scale.z = .2
  return g
}

// A lidded enamel drinking-water urn with two strap handles and a brass tap low on the front.
export function waterUrn() {
  const g = new T.Group(), green = enamel('urn', '#3f6e66'), metal = brass()
  add(g, turned([[0, 0], [.118, 0], [.128, .012], [.13, .22], [.118, .252], [.1, .266], [0, .266]]), green)
  for (const [radius, y] of [[.126, .006], [.131, .216], [.101, .267]]) add(g, flatRing(radius, .0045), black(), [0, y, 0])
  add(g, turned([[0, .298], [.04, .294], [.09, .278], [.106, .268], [.106, .262], [0, .262]]), green)
  add(g, turned([[0, .296], [.012, .298], [.008, .31], [.02, .318], [.016, .332], [0, .336]], 18), black())
  for (const side of [-1, 1]) tube(g, [[side * .127, .14, 0], [side * .162, .15, 0], [side * .162, .2, 0], [side * .127, .21, 0]], .007, black(), .2)
  add(g, new T.CylinderGeometry(.022, .022, .012, 20).rotateX(Math.PI / 2), metal, [0, .045, .132])
  tube(g, [[0, .045, .128], [0, .045, .175], [0, .033, .19], [0, .014, .192]], .009, metal, .2)
  add(g, new T.CylinderGeometry(.006, .006, .03, 10), metal, [0, .066, .168])
  slab(g, [.052, .009, .012], [0, .083, .168], solid('#8c2a1c', .4), .004)
  return g
}

// Glass jars of dry goods with tin lids and paper labels.
export function dryJar(kind: 0 | 1 | 2) {
  const g = new T.Group(), [fill, word, lid] = ([['#d8cfae', '\u767d\u7c73', '#a3291f'], ['#6e2a1c', '\u7d05\u8c46', '#b59a55'], ['#c4763a', '\u8766\u7c73', '#3f6a50']] as const)[kind]
  const radius = .05, high = .13 + kind * .022
  const grain = printed('grain' + kind, 128, 128, (c, r) => {
    c.fillStyle = fill; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? 'rgba(255,240,210,.35)' : 'rgba(40,20,8,.35)'; c.beginPath(); c.ellipse(r() * 128, r() * 128, 3, 2, r() * 3, 0, 7); c.fill() }
  }, .8)
  add(g, new T.CylinderGeometry(radius - .006, radius - .006, high * .68, 24), grain, [0, high * .34 + .006, 0])
  const glass = new T.MeshStandardMaterial({ color: '#cfe0d8', transparent: true, opacity: .26, roughness: .04, metalness: .3, depthWrite: false })
  add(g, turned([[0, 0], [radius, .004], [radius, high - .02], [radius * .78, high]]), glass)
  add(g, new T.CylinderGeometry(radius * .82, radius * .82, .022, 28), solid(lid, .35, .5), [0, high + .01, 0])
  add(g, flatRing(radius * .82, .0028), solid(lid, .35, .5), [0, high + .001, 0])
  const label = printed('jar-label' + kind, 128, 96, (c, r) => {
    c.fillStyle = '#d9c9a0'; c.fillRect(0, 0, 128, 96)
    c.strokeStyle = '#8a2a1c'; c.lineWidth = 5; c.strokeRect(5, 5, 118, 86)
    c.fillStyle = '#23180e'; c.textAlign = 'center'; c.font = 'bold 40px KaiTi,"AR PL UKai TW","Noto Serif CJK TC",serif'
    c.fillText(word, 64, 62, 100)
    worn(c, r, 128, 96, 2)
  }, .8)
  add(g, new T.CylinderGeometry(radius + .0008, radius + .0008, .062, 24, 1, true, -.9, 1.8), label, [0, high * .42, 0])
  return g
}

// A rail on the wall with a wok shovel, a ladle and a cleaver hung from it. The rail is at y = 0.
export function utensilRail() {
  const g = new T.Group(), steel = alloy(), handle = wood()
  tube(g, [[-.14, 0, .022], [.14, 0, .022]], .006, steel)
  for (const x of [-.14, .14]) tube(g, [[x, 0, 0], [x, 0, .024]], .006, steel)
  for (const x of [-.09, 0, .09]) tube(g, [[x, .008, .02], [x, .004, .034], [x, -.028, .03], [x, -.02, .04]], .0022, black())
  // The shovel: a long grip and a broad curved blade.
  tube(g, [[-.09, -.024, .032], [-.09, -.13, .032]], .011, handle)
  tube(g, [[-.09, -.12, .032], [-.09, -.23, .032]], .005, steel)
  add(g, new T.CylinderGeometry(.03, .045, .085, 20, 1, true, -1, 2), new T.MeshStandardMaterial({ color: '#8f908a', roughness: .35, metalness: .75, side: T.DoubleSide }), [-.09, -.27, .005])
  tube(g, [[0, -.024, .032], [0, -.22, .034], [0, -.25, .052]], .0055, steel, .2)
  add(g, new T.SphereGeometry(.036, 18, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new T.MeshStandardMaterial({ color: '#8f908a', roughness: .35, metalness: .75, side: T.DoubleSide }), [0, -.248, .052])
  tube(g, [[.09, -.024, .032], [.09, -.12, .032]], .012, handle)
  const blade = new T.Shape()
  blade.moveTo(-.018, 0); blade.lineTo(.062, -.006); blade.lineTo(.058, -.15); blade.quadraticCurveTo(.02, -.162, -.018, -.15)
  const hole = new T.Path()
  hole.absarc(.042, -.025, .007, 0, Math.PI * 2, true)
  blade.holes.push(hole)
  add(g, new T.ExtrudeGeometry(blade, { depth: .004, bevelThickness: .001, bevelSize: .001, bevelSegments: 1 }), solid('#6d6c66', .3, .85), [.082, -.115, .03])
  return g
}

// A flat cane basket of choy sum, with ginger and two tomatoes. Stands on y = 0.
export function greensBasket(seed = 9) {
  const g = basket(.16, .06), r = random(seed)
  const leaf = printed('choy-leaf', 64, 128, (c, q) => {
    c.fillStyle = '#3d682c'; c.fillRect(0, 0, 64, 128)
    c.strokeStyle = '#b5c988'; c.lineWidth = 5; c.beginPath(); c.moveTo(32, 128); c.lineTo(32, 20); c.stroke()
    c.lineWidth = 1.3
    for (let y = 108; y > 24; y -= 15) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(32, y); c.quadraticCurveTo(32 + s * 16, y - 8, 32 + s * (22 + q() * 8), y - 24); c.stroke() }
    for (let i = 0; i < 180; i++) { c.fillStyle = q() < .5 ? 'rgba(190,200,80,.25)' : 'rgba(10,30,8,.3)'; c.fillRect(q() * 64, q() * 128, 3, 3) }
  }, .6)
  const blade = new T.PlaneGeometry(.062, .13, 6, 10), at = blade.attributes.position
  for (let i = 0; i < at.count; i++) {
    const v = at.getY(i) / .13 + .5, u = at.getX(i), wide = v < .3 ? .16 : Math.sin(Math.min(1, (v - .3) / .7 * .9 + .1) * Math.PI) ** .7
    at.setX(i, u * wide)
    at.setZ(i, v * v * .022 + Math.abs(u * wide) * .35 + .004 * Math.sin(v * 24 + u * 160))
  }
  blade.translate(0, .06, 0).rotateX(Math.PI / 2)
  blade.computeVertexNormals()
  const stem = solid('#b4c68a', .55)
  for (let i = 0; i < 11; i++) {
    const x = (r() - .5) * .14, z = -.09 + r() * .06, y = .03 + i * .004, turn = (r() - .5) * .7
    tube(g, [[x, y, z - .02], [x + turn * .03, y + .008, z + .06], [x + turn * .08, y + .012, z + .1]], .0055 - r() * .0015, stem)
    for (let k = 0; k < 2; k++) {
      const one = add(g, blade, leaf, [x + turn * .03 * k, y + .012 + k * .004, z + .035 + k * .03])
      one.rotation.set(-.12 - r() * .2, turn + (k ? .55 : -.5) * r(), (r() - .5) * .6)
    }
  }
  const skin = plain('#b89c62', .1)
  for (const [x, z, s] of [[.09, -.02, 1], [.108, .006, .7], [.078, .012, .6]]) add(g, new T.SphereGeometry(.022 * s, 12, 10), skin, [x, .05, z]).scale.set(1.3, .7, .9)
  for (const [x, z] of [[-.09, .05], [-.05, .085]]) {
    add(g, new T.SphereGeometry(.028, 20, 14), solid('#b8361f', .25), [x, .055, z]).scale.y = .85
    add(g, new T.CylinderGeometry(.003, .007, .008, 6), solid('#45602a', .8), [x, .08, z])
  }
  return g
}

// The square tin of cooking oil and the lidded aluminium pot kept under a counter.
export function oilTinAndPot() {
  const g = new T.Group()
  const tin = printed('oil-tin', 256, 256, (c, r) => {
    c.fillStyle = '#c99a2c'; c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#a32a1c'; c.fillRect(0, 34, 256, 188)
    c.fillStyle = '#ecdfae'; c.textAlign = 'center'; c.font = 'bold 52px "Microsoft JhengHei","Noto Sans CJK TC",sans-serif'
    c.fillText('\u82b1\u751f\u6cb9', 128, 110, 220)
    c.font = 'bold 30px Arial'; c.fillText('PEANUT OIL', 128, 160, 220)
    c.beginPath(); c.ellipse(128, 192, 24, 13, .4, 0, 7); c.fill()
    worn(c, r, 256, 256, 2.4)
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(110,60,24,' + (.2 + r() * .4) + ')'; c.fillRect(r() * 256, 226 + r() * 30, 2 + r() * 8, 2 + r() * 6) }
  }, .34)
  slab(g, [.15, .22, .15], [-.11, .11, 0], tin, .012)
  add(g, new T.CylinderGeometry(.022, .022, .022, 16), alloy(), [-.14, .231, .03])
  tube(g, [[-.14, .222, -.03], [-.11, .25, -.03], [-.08, .222, -.03]], .004, alloy(), .2)
  const pot = enamel('pot', '#b7b8b0')
  add(g, turned([[0, 0], [.092, 0], [.102, .012], [.104, .12], [.11, .126], [0, .126]]), pot, [.1, 0, 0])
  add(g, turned([[0, .156], [.05, .15], [.103, .132], [.103, .126], [0, .126]]), pot, [.1, 0, 0])
  add(g, new T.SphereGeometry(.016, 12, 8), black(), [.1, .168, 0])
  for (const side of [-1, 1]) slab(g, [.03, .012, .05], [.1 + side * .114, .108, 0], black(), .004)
  return g
}
