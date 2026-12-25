import * as T from 'three'
import { rod, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { crumpledSheet, scrap, settle, wad, type Scrap } from '../ground'
import { newsprint } from '../street-litter/paper'

// A spill of rubbish strewn right across an alley and trodden into the wet: sodden pulp under it, then torn
// paper, wrappers, film, balls of paper, a few tins and bottles, a flat yellow packet and a length of dark pipe.
// It runs from -wide/2 to wide/2 in x, slanting through `long` in z, and is heaped up at the -X end, which lies
// toward -z. Each piece lies on those before it; the heap stands about as high as two tins.
export function litterSpill(wide = 1.2, long = .7, seed = 3) {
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

  // The pipe lies under everything that has blown against it since it was dropped.
  const iron = new T.MeshStandardMaterial({ color: '#1b1d20', roughness: .34, metalness: .7 })
  const pipe = new T.Group()
  const a = wide * .18, b = wide * .52, az = line(a) + long * .52, bz = line(b) + long * .2
  rod(pipe, [a, .027, az], [b, .027, bz], .022, iron, 14)
  for (const t of [0, .82]) rod(pipe, [a + (b - a) * t, .027, az + (bz - az) * t], [a + (b - a) * (t + .07), .027, az + (bz - az) * (t + .07)], .027, iron, 14)
  pipe.userData.lie = 'hard'
  g.add(pipe)
  // Tins and bottles go down first, and the paper lies round them.
  for (const [i, kind] of (['can', 'bottle', 'can', 'bottle', 'can'] as const).entries()) {
    const x = (-.4 + i * .2 + (r() - .5) * .1) * wide
    add(scrap(kind, seed * 17 + i), x, line(x) + (r() - .5) * long * .5, .001)
  }

  const kinds: Scrap[] = ['paper', 'paper', 'paper', 'paper', 'wrapper', 'wrapper', 'film', 'crumbs', 'crumbs', 'crumbs', 'stick', 'card']
  const any = () => kinds[Math.floor(r() * kinds.length)]
  // Thick along the band, thinning into stray bits on both sides of it.
  for (let i = 0; i < 82; i++) {
    const x = (r() - .5) * wide, z = line(x) + (r() - .5) * r() * long * 1.15
    add(scrap(any(), seed * 200 + i), x, z, .001)
  }
  // The heap at the far end, kicked together against the side of the alley.
  const heap = -wide * .34
  for (let i = 0; i < 44; i++) {
    const a = r() * 6.3, out = r() * .15, x = heap + Math.cos(a) * out
    add(scrap(any(), seed * 400 + i), x, line(x) - .03 + Math.sin(a) * out, .001)
  }
  for (let i = 0; i < 14; i++) {
    const heaped = i < 6
    const x = heaped ? heap + (r() - .5) * .24 : (r() - .5) * wide * .9
    const ball = wad(heaped ? .03 + r() * .018 : .016 + r() * .022, ['#8c8779', '#6e664f', '#969284', '#525a64'][i % 4], seed * 31 + i, i % 4 === 3)
    ball.userData.lie = 'loose'
    ball.traverse(o => { if (o instanceof T.Mesh) (o.material as T.MeshStandardMaterial).flatShading = true })
    add(ball, x, line(x) + (r() - .5) * long * (heaped ? .3 : .6), .001)
  }

  // The yellow packet lying face up apart from the rest, and a white wrapper beside it. The brand is invented.
  const face = canvasMap(256, 160, c => {
    c.fillStyle = '#d9ae1f'; c.fillRect(0, 0, 256, 160)
    c.fillStyle = '#a42a1a'; c.fillRect(0, 22, 256, 58)
    c.fillStyle = '#f6e7a8'; c.font = 'bold 44px "KaiTi","Noto Serif CJK TC",serif'; c.textAlign = 'center'
    c.fillText('\u{91d1}\u{9999}\u{8766}\u{689d}', 128, 66)
    c.fillStyle = '#3d6b2c'; c.beginPath(); c.ellipse(70, 118, 38, 24, -.3, 0, 7); c.fill()
    for (let i = 0; i < 600; i++) { c.fillStyle = `rgba(50,36,16,${r() * .3})`; c.fillRect(r() * 256, r() * 160, 1 + r() * 7, 1 + r() * 3) }
  })
  const loose = (w: number, d: number, material: T.Material) => {
    const flat = new T.Group()
    flat.add(new T.Mesh(crumpledSheet(w, d, r, { crumple: .004, folds: 1, lift: .012, torn: .06 }), material))
    flat.userData.lie = 'soft'
    return flat
  }
  add(loose(.16, .1, new T.MeshStandardMaterial({ map: face, roughness: .3, side: T.DoubleSide })), -wide * .1, line(-wide * .1) + long * .6, .001, .35)
  add(loose(.19, .14, newsprint(1)), wide * .12, line(wide * .12) + long * .3, .001, -.7)
  settle(g, .065)
  return g
}
