import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { litterSkins, noise, scrap, soddenSheet } from '../ground'

// A torn strip in metres. Keep each column in its own band so even a deep tear
// cannot turn a triangle inside out. A pinched ridge dies away into the wet end.
export function pressedPaper(width: number, depth: number, r: () => number) {
  const geo = new T.PlaneGeometry(width, depth, 6, 4).rotateX(-Math.PI / 2)
  const { position, uv } = geo.attributes
  const colour = [], ridge = 2 + Math.floor(r() * 3)
  const height = width * (.025 + .12 * r() ** 2), curl = depth * .24 * r()
  const startU = r() * .55, startV = r() * .55
  for (let i = 0; i < position.count; i++) {
    const col = i % 7, row = Math.floor(i / 7)
    const edge = !col || col === 6 || !row || row === 4
    const u = (col + (r() - .5) * (col === 0 || col === 6 ? .8 : .24)) / 6
    const v = (row + (r() - .5) * (row === 0 || row === 4 ? .9 : .18)) / 4
    const lift = col === ridge ? height * (1 - row / 4) : col === 6 ? curl * (row / 4) ** 2 : 0
    const y = lift + (row === 4 ? 0 : r() * depth * .018)
    position.setXYZ(i, width * (u - .5), y, depth * (v - .5))
    uv.setXY(i, startU + u * width / .24, startV + (1 - v) * depth / .18)
    // The exposed high fibres stay pale. Mud wicks up the torn margins.
    const wet = 1 - T.MathUtils.smoothstep(y, 0, .004)
    const tone = (.94 - wet * .4 - r() * .12) * (edge ? .74 : 1)
    colour.push(tone, tone * (1 - wet * .08), tone * (1 - wet * .2))
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.computeVertexNormals()
  return geo
}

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

  // Reserve the full rotated footprint, including other scraps placed in this pass.
  const occupied = solid.slice()
  const place = (thing: T.Object3D) => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const [x, z] = spot()
      thing.position.set(x, floor(x, z) + .0016, z)
      thing.rotation.y = r() * 6.3
      const box = new T.Box3().setFromObject(thing, true).expandByScalar(.0004)
      if (occupied.some(other => other.intersectsBox(box))) continue
      occupied.push(box)
      return true
    }
    return false
  }

  // Crop the existing prints at paper scale. Batch the fragments by finish.
  const pulps = [.36, .47, .55].map((roughness, i) => {
    const material = litterSkins().paper[i].clone()
    material.vertexColors = true
    material.roughness = roughness
    return { material, list: [] as T.BufferGeometry[] }
  })
  const count = Math.round(long * (lightGraphics ? 14 : 30))
  for (let i = 0; i < count; i++) {
    const size = .018 + r() * r() * .075
    const geo = pressedPaper(size, size * (.4 + r() * .5), r)
    const batch = pulps[i % 3], piece = new T.Mesh(geo, batch.material)
    if (place(piece)) batch.list.push(geo.applyMatrix4(piece.matrix))
  }
  for (const { material, list } of pulps) {
    if (list.length) g.add(new T.Mesh(mergeGeometries(list)!, material))
  }

  // Grit, shreds and cigarette ends, and here and there a small scrap still whole enough to tell.
  const loose = (thing: T.Object3D) => {
    if (place(thing)) g.add(thing)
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
