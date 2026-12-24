import * as T from 'three'
import { rod, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { scrap, wad, type Scrap } from '../ground'
import { newsprint } from '../street-litter/paper'

// A spill of rubbish strewn right across an alley and trodden into the wet: sodden pulp under it, then torn
// paper, wrappers, film, balls of paper, a few tins and bottles, a flat yellow packet and a length of dark pipe.
// It runs from -wide/2 to wide/2 in x, slanting through `long` in z. Nothing stands higher than a tin lying down.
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
  add(pulp, 0, 0, .004, 0)

  const kinds: Scrap[] = ['paper', 'paper', 'paper', 'wrapper', 'wrapper', 'film', 'crumbs', 'crumbs', 'crumbs', 'stick', 'card']
  for (let i = 0; i < 64; i++) {
    const x = (r() - .5) * wide, z = line(x) + (r() - .5) * r() * long
    // Later pieces lie over earlier ones.
    add(scrap(kinds[Math.floor(r() * kinds.length)], seed * 200 + i), x, z, .005 + i * .00012)
  }
  for (let i = 0; i < 9; i++) {
    const x = (r() - .5) * wide * .9
    add(wad(.018 + r() * .024, ['#bdb9ac', '#8e867180', '#c9c6ba', '#6f7680'][i % 4].slice(0, 7), seed * 31 + i, i % 4 === 3), x, line(x) + (r() - .5) * long * .5)
  }
  for (const [i, kind] of (['can', 'bottle', 'can', 'bottle', 'can'] as const).entries()) {
    const x = (-.4 + i * .2 + (r() - .5) * .1) * wide
    add(scrap(kind, seed * 17 + i), x, line(x) + (r() - .5) * long * .4)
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
  const creased = (w: number, d: number, material: T.Material) => {
    const geo = new T.PlaneGeometry(w, d, 8, 6).rotateX(-Math.PI / 2), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, .008 * Math.abs(Math.sin(p.getX(i) * 55 + p.getZ(i) * 23)) + .004 * Math.sin(p.getZ(i) * 80))
    geo.computeVertexNormals()
    return new T.Mesh(geo, material)
  }
  add(creased(.16, .1, new T.MeshStandardMaterial({ map: face, roughness: .3, side: T.DoubleSide })), -wide * .4, line(-wide * .4) + long * .6, .012, .35)
  add(creased(.19, .14, newsprint(1)), wide * .12, line(wide * .12) + long * .3, .012, -.7)

  // A dark pipe end dropped across one end of the spill.
  const iron = new T.MeshStandardMaterial({ color: '#1b1d20', roughness: .34, metalness: .7 })
  const a = wide * .18, b = wide * .52, az = line(a) + long * .52, bz = line(b) + long * .2
  rod(g, [a, .026, az], [b, .026, bz], .022, iron, 14)
  for (const t of [0, .82]) rod(g, [a + (b - a) * t, .026, az + (bz - az) * t], [a + (b - a) * (t + .07), .026, az + (bz - az) * (t + .07)], .027, iron, 14)
  return g
}
