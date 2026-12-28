import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { crumpledSheet, noise, scrap, soddenSheet } from '../ground'

// What feet have spread between the heaps of an alley: a thin smear of black muck, pulp pressed flat into it,
// shreds, grit and a few small scraps. It covers `wide` x `long` metres about the origin, thickest toward both
// sides and in patches, so that it never ends on a straight line. `floor` gives the paving height at x, z.
// No small scrap is left where it would cut into one of the `solid` boxes, the hard things already lying there.
export function troddenLitter(wide: number, long: number, seed: number, floor: (x: number, z: number) => number = () => 0, solid: T.Box3[] = []) {
  const g = new T.Group(), r = random(seed)
  // A place to drop something: more by the walls, gathered in patches and thinning to both ends.
  const spot = () => {
    for (let tries = 0; ; tries++) {
      const u = r() - .5, x = Math.sign(u) * Math.abs(u * 2) ** .6 * wide / 2, z = (r() - .5) * long
      const keep = noise(x * 4 + seed, z * 3) * (1 - T.MathUtils.smoothstep(Math.abs(z) / long, .3, .5))
      if (keep > r() * .7 || tries > 8) return [x, z] as const
    }
  }

  // The muck, draped on the paving. Its cover fades out before every edge of the sheet.
  const cover = canvasMap(256, 1024, c => {
    const s = random(seed + 1)
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 1024)
    const px = 256 / wide, pz = 1024 / long
    for (let i = 0; i < 2600; i++) {
      const u = s() - .5, x = Math.sign(u) * Math.abs(u * 2) ** .55 * wide * .44, z = (s() - .5) * long * .88
      const size = (.006 + s() * s() * .045) * (noise(x * 4 + seed, z * 3) * 1.4)
      // Drawn out along the alley, the way feet drag it.
      c.save(); c.translate(128 + x * px, 512 + z * pz); c.rotate((s() - .5) * .7); c.scale(px * (.35 + s() * .4), pz * (1 + s() * 2.2))
      const blot = c.createRadialGradient(0, 0, 0, 0, 0, size + .001)
      blot.addColorStop(0, `rgba(255,255,255,${.07 + s() * .2})`); blot.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = blot; c.fillRect(-.1, -.1, .2, .2); c.restore()
    }
  })
  cover.colorSpace = T.NoColorSpace
  const sheet = new T.PlaneGeometry(wide, long, 12, Math.ceil(long * 12)).rotateX(-Math.PI / 2)
  const p = sheet.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, floor(p.getX(i), p.getZ(i)) + .00065)
  sheet.computeVertexNormals()
  g.add(new T.Mesh(sheet, new T.MeshStandardMaterial({ color: '#17130d', roughness: .34, alphaMap: cover, transparent: true, depthWrite: false })))

  // Paper trodden to pulp: ragged, nearly flat, and browned to the colour of the floor.
  const pulps = ['#5d5340', '#746d5b', '#453a28'].map(color => ({
    material: new T.MeshStandardMaterial({ color, roughness: .5, flatShading: true, side: T.DoubleSide }), list: [] as T.BufferGeometry[] }))
  const count = Math.round(long * (lightGraphics ? 14 : 30))
  for (let i = 0; i < count; i++) {
    const [x, z] = spot(), size = .018 + r() * r() * .075
    const geo = crumpledSheet(size, size * (.4 + r() * .5), r, { cuts: 5, crumple: .0016, folds: 0, lift: 0, torn: .45 })
    geo.rotateY(r() * 6.3).translate(x, floor(x, z) + r() * .0012, z)
    pulps[i % 3].list.push(geo)
  }
  for (const { material, list } of pulps) g.add(new T.Mesh(mergeGeometries(list)!, material))

  // Grit, shreds and cigarette ends, and here and there a small scrap still whole enough to tell.
  const loose = (thing: T.Object3D) => {
    const [x, z] = spot()
    thing.position.set(x, floor(x, z) + .0016, z); thing.rotation.y = r() * 6.3
    const box = new T.Box3().setFromObject(thing)
    if (!solid.some(other => other.intersectsBox(box))) g.add(thing)
  }
  for (let i = 0; i < Math.round(long * 6); i++) loose(scrap('crumbs', seed * 100 + i))
  for (let i = 0; i < Math.round(long * 5); i++) {
    const small = i % 3 ? soddenSheet(.04 + r() * .05, .03 + r() * .035, seed * 300 + i, i, { high: .005, rolls: 1 })
      : scrap(i % 2 ? 'wrapper' : 'stick', seed * 300 + i)
    if (!(i % 3)) small.scale.setScalar(.7)
    loose(small)
  }
  return g
}
