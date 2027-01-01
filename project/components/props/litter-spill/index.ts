import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { pressedPaper } from './trodden'
import { rod, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { carrierBag, crumpledSheet, dots, litterSkins, paperBall, scrap, settle, soddenSheet, type Scrap } from '../ground'

// A spill of rubbish strewn right across an alley and trodden into the wet: sodden pulp and shreds under it, then
// soaked and folded sheets, torn paper, wrappers, film, balls of paper, carrier bags, a few tins and bottles, a flat yellow packet and a
// length of rusty pipe. It runs from -wide/2 to wide/2 in x, slanting through `long` in z, and is heaped up at
// the -X end, which lies toward -z. Each piece lies on those before it; the heap stands about a hand high.
// Strays reach about .1 beyond `wide`; the tongues
// trail about .5 * `long` to either side of the band.
// The small shreds avoid nearby objects in spill-local metres.
export function litterSpill(wide = 1.2, long = .7, seed = 3, nearby: T.Box3[] = []) {
  const g = new T.Group(), r = random(seed)
  // Where the band lies at x: a slanting, wandering line.
  const line = (x: number) => x / wide * long * .55 + Math.sin(x * 7 + seed) * long * .08
  const add = (thing: T.Object3D, x: number, z: number, y = .006, yaw = r() * 6.3) => {
    thing.position.set(x, y, z); thing.rotation.y = yaw; g.add(thing)
  }

  // The pulp it has all been trodden into, darkest and thickest along the band.
  const stain = canvasMap(256, 256, c => {
    const s = random(seed + 9)
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 420; i++) {
      const x = 24 + s() * 208, along = (x - 128) / 256 * 140
      const y = 128 + along + (s() - .5) * s() * 150, size = 2 + s() * s() * 22
      const blot = c.createRadialGradient(x, y, 0, x, y, size)
      blot.addColorStop(0, `rgba(255,255,255,${.25 + s() * .45})`); blot.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = blot; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  stain.colorSpace = T.NoColorSpace
  const pulp = new T.Mesh(new T.PlaneGeometry(wide * 1.15, long * 1.6).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ color: '#201c15', roughness: .2, metalness: .1, alphaMap: stain, transparent: true, depthWrite: false }))
  add(pulp, 0, 0, .0008, 0)

  // Keep the same random sequence for the larger pieces. Each shred has four fallback
  // spots along the spill if a bottle or another scrap covers its first spot.
  const shreds = Array.from({ length: 520 }, () => {
    const x = (r() - .5) * wide, z = line(x) + (r() - .5) * r() * long * 1.5
    const size = .008 + r() * r() * .036, turn = r() * 6.3
    const spots = [[x, z]]
    for (let i = 0; i < 4; i++) {
      const dx = (r() - .5) * wide
      spots.push([dx, line(dx) + (r() - .5) * long * 1.35])
    }
    return { size, turn, spots }
  })
  // The pipe lies under everything that has blown against it since it was dropped: an off-cut of water pipe,
  // rusted, with a socket screwed on one end and the other bent where it was wrenched off.
  const iron = new T.MeshStandardMaterial({ map: dots('#4a4038', ['#6e3f22', '#2b2119', '#8a5a30', '#5c3420'], seed + 4, 900, 7), roughness: .58, metalness: .45 })
  const pipe = new T.Group()
  const a = wide * .14, b = wide * .5, az = line(a) + long * .5, bz = line(b) + long * .2
  const along = (t: number, off = 0): [number, number, number] => [a + (b - a) * t, .019, az + (bz - az) * t + off]
  rod(pipe, along(0), along(.8), .015, iron, 14)
  rod(pipe, along(.8), along(1, .035), .0146, iron, 14)
  for (const [from, to] of [[0, .09], [.11, .13]]) rod(pipe, along(from), along(to), .0188, iron, 14)
  pipe.userData.lie = 'hard'
  g.add(pipe)
  // Tins and bottles go down first, and the paper lies round them.
  for (const [i, kind] of (['can', 'bottle', 'can', 'bottle', 'can'] as const).entries()) {
    const x = (-.4 + i * .2 + (r() - .5) * .1) * wide
    add(scrap(kind, seed * 17 + i), x, line(x) + (r() - .5) * long * .5, .001)
  }

  const kinds: Scrap[] = ['paper', 'paper', 'paper', 'paper', 'wrapper', 'wrapper', 'film', 'crumbs', 'crumbs', 'crumbs', 'stick', 'paper']
  const any = () => kinds[Math.floor(r() * kinds.length)]
  // The paper is soaked: each sheet creased, stained and rolled over at an edge.
  const piece = (kind: Scrap, at: number) => kind === 'paper'
    ? soddenSheet(.08 + r() * .13, .06 + r() * .1, at, at, { high: .006 + r() * .012, rolls: 1 + at % 2 })
    : scrap(kind, at)
  // Thick along the band, thinning into stray bits well to both sides of it.
  for (let i = 0; i < 82; i++) {
    const x = (r() - .5) * wide, z = line(x) + (r() - .5) * r() * long * 1.15
    add(piece(any(), seed * 200 + i), x, z, .001)
  }
  for (let i = 0; i < 26; i++) {
    const x = (r() - .5) * wide, z = line(x) + (r() < .5 ? -1 : 1) * long * (.2 + r() * .24)
    add(piece(i % 3 ? 'crumbs' : any(), seed * 300 + i), x, z, .001)
  }
  // The heap at the far end, kicked together against the side of the alley and highest in its middle.
  const heap = -wide * .34, heapZ = line(heap) - .04
  for (let i = 0; i < 90; i++) {
    const a = r() * 6.3, out = r() * .19, x = heap + Math.cos(a) * out
    add(piece(any(), seed * 400 + i), x, heapZ + Math.sin(a) * out * 1.15, .001)
  }
  // Two tongues trail off the band where feet have dragged the mess, so that it is not one even stripe.
  const tongues = [[wide * .16, 1], [-wide * .06, -1]]
  for (const [t, [from, way]] of tongues.entries()) for (let i = 0; i < 24; i++) {
    const out = r() * r() * .9 + .08, x = from + way * out * long * .35 + (r() - .5) * .16
    add(i % 4 ? piece(any(), seed * 500 + t * 40 + i) : soddenSheet(.07 + r() * .07, .05 + r() * .06, seed * 600 + t * 40 + i, i + t, { high: .006, rolls: 1 }), x, line(from) + way * out * long * .95, .001)
  }
  // Soaked sheets, rolled back and creased, over the flat stuff: thickest on the heap, a few along the band.
  for (let i = 0; i < 30; i++) {
    const heaped = i < 16, x = heaped ? heap + (r() - .5) * .3 : (r() - .5) * wide * .92
    const size = .08 + r() * .1
    add(soddenSheet(size, size * (.55 + r() * .4), seed * 700 + i, i, { high: .008 + r() * .016, rolls: 1 + i % 2 }), x, heaped ? heapZ + (r() - .5) * .28 : line(x) + (r() - .5) * long * .6, .001)
  }
  const tints = ['#8f8d84', '#6f4f52', '#3f4a58', '#77705c']
  // Bags and balled paper: the big soft shapes that stand up out of the heap, and a few strays along the band.
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4, out = .02 + i * .026
    add(carrierBag(.052 - i * .004, seed * 57 + i, tints[i % 4]), heap + Math.cos(a) * out, heapZ + Math.sin(a) * out, .001)
  }
  for (let i = 0; i < 26; i++) {
    const heaped = i < 14
    const x = heaped ? heap + (r() - .5) * .3 : (r() - .5) * wide * .9
    add(paperBall(heaped ? .022 + r() * .024 : .014 + r() * .022, seed * 31 + i), x, heaped ? heapZ + (r() - .5) * .3 : line(x) + (r() - .5) * long * .7, .001)
  }

  // The yellow packet lying face up apart from the rest, and a white wrapper beside it. The brand is invented.
  const face = canvasMap(256, 160, c => {
    c.fillStyle = '#d9ae1f'; c.fillRect(0, 0, 256, 160)
    c.fillStyle = '#a42a1a'; c.fillRect(0, 22, 256, 58)
    c.fillStyle = '#f6e7a8'; c.font = 'bold 44px "KaiTi","Noto Serif CJK TC",serif'; c.textAlign = 'center'
    c.fillText('\u{91d1}\u{9999}\u{8766}\u{689d}', 128, 66)
    c.fillStyle = '#3d6b2c'; c.beginPath(); c.ellipse(70, 118, 38, 24, -.3, 0, 7); c.fill()
    c.fillStyle = 'rgba(104,90,66,.28)'; c.fillRect(0, 0, 256, 160)
    for (const [x, y, far] of [[214, 130, 60], [30, 24, 40], [140, 92, 26]]) {
      const mud = c.createRadialGradient(x, y, 0, x, y, far)
      mud.addColorStop(0, 'rgba(52,40,24,.7)'); mud.addColorStop(1, 'rgba(52,40,24,0)')
      c.fillStyle = mud; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    for (let i = 0; i < 600; i++) { c.fillStyle = `rgba(50,36,16,${r() * .3})`; c.fillRect(r() * 256, r() * 160, 1 + r() * 7, 1 + r() * 3) }
  })
  const loose = (w: number, d: number, material: T.Material) => {
    const flat = new T.Group()
    flat.add(new T.Mesh(crumpledSheet(w, d, r, { cuts: 14, crumple: .004, folds: 1, lift: .012, torn: .1, creases: 5, relief: .014 }), material))
    flat.userData.lie = 'soft'
    return flat
  }
  add(loose(.16, .1, new T.MeshStandardMaterial({ map: face, roughness: .3, side: T.DoubleSide })), -wide * .1, line(-wide * .1) + long * .6, .001, .35)
  add(soddenSheet(.19, .14, seed * 800, 2, { high: .01, rolls: 2 }), wide * .12, line(wide * .12) + long * .3, .001, -.7)
  settle(g, .08)

  // Fit the last torn ends into gaps at floor level. The pulp underneath is at .8 mm.
  const occupied = g.children.filter(o => o !== pulp).map(o => new T.Box3().setFromObject(o, true))
  occupied.push(...nearby)
  const paper = random(seed + 47)
  const batches = [.33, .42, .51].map((roughness, i) => {
    const material = litterSkins().paper[i].clone()
    material.vertexColors = true
    material.roughness = roughness
    return { material, pieces: [] as T.BufferGeometry[] }
  })
  for (const [i, { size, turn, spots }] of shreds.entries()) {
    const geo = pressedPaper(size, size * (.32 + paper() * .53), paper).rotateY(turn)
    geo.computeBoundingBox()
    // Keep the tips below the water surface even where a corner curls up.
    const height = geo.boundingBox!.max.y
    if (height > .005) geo.scale(1, .005 / height, 1)
    for (const [x, z] of spots) {
      const offset = new T.Vector3(x, .0014, z)
      const box = geo.boundingBox!.clone().translate(offset).expandByScalar(.0003)
      if (occupied.some(other => other.intersectsBox(box))) continue
      occupied.push(box)
      batches[i % batches.length].pieces.push(geo.translate(x, offset.y, z))
      break
    }
  }
  for (const { material, pieces } of batches) {
    if (pieces.length) g.add(new T.Mesh(mergeGeometries(pieces)!, material))
  }
  return g
}
