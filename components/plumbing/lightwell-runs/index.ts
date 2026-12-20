import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { clip, run } from '../canopy'

// Services strung up a lightwell. Walls are at x = +-width/2 and z = +-depth/2; y runs from 0 to height.
export function lightwellRuns({ width = 1.6, depth = 1.4, height = 9, seed = 6 } = {}) {
  const g = new T.Group(), r = random(seed), hw = width / 2, hd = depth / 2, steel = aged('#4a4238')
  const tones = ['#6d695d', '#4b4a44', '#5a4332', '#7a7466']
  // Risers climb the side and back walls, clamped at every storey or so.
  for (let i = 0; i < 16; i++) {
    const side = i % 3, radius = .012 + r() ** 2 * .03
    const along = (r() - .5) * .85
    const wall: [number, number] = side === 0 ? [-hw, along * depth] : side === 1 ? [hw, along * depth] : [along * width, -hd]
    const out: [number, number] = side === 0 ? [1, 0] : side === 1 ? [-1, 0] : [0, 1]
    const off = radius + .03 + r() * .06, x = wall[0] + out[0] * off, z = wall[1] + out[1] * off
    const top = height * (.55 + r() * .45), low = r() * height * .25
    run(g, [[wall[0], low, wall[1]], [x, low, z], [x, top, z], [wall[0], top, wall[1]]], radius, tones[i % 4])
    for (let y = low + .5 + r() * .5; y < top - .2; y += 1.3) clip(g, [x, y, z], [0, 1, 0], radius, [wall[0], y, wall[1]])
  }
  // Angle irons span the shaft, ends let into the walls.
  for (let i = 0; i < 7; i++) {
    const y = 2.4 + i * (height - 2.4) / 7 + r() * .3
    if (i % 2) box(g, [0, y, (r() - .5) * depth * .7], [width, .025, .03], steel)
    else box(g, [(r() - .5) * width * .7, y, 0], [.03, .025, depth], steel)
  }
  // Taut lines cross the shaft from wall to wall, each pinned to an eye at both ends.
  const eye = (p: XYZ, side: number) => rod(g, p, [p[0] - side * .04, p[1], p[2]], .016, steel, 6)
  for (let i = 0; i < 34; i++) {
    const a: XYZ = [-hw, r() * height, (r() - .5) * depth], b: XYZ = [hw, a[1] + (r() - .35) * 3.2, (r() - .5) * depth]
    const mid: XYZ = [(r() - .5) * .2, (a[1] + b[1]) / 2 - r() * r() * .4, (a[2] + b[2]) / 2]
    wire(g, [a, mid, b], .002 + r() * .004, ['#1a1917', '#6f6a5a', '#2e2b26', '#8d846c'][i % 4])
    eye(a, -1); eye(b, 1)
  }
  // Cords drop the length of the shaft, hitched to the irons and wall eyes.
  for (let i = 0; i < 12; i++) {
    const x = (r() - .5) * width * .85, z = (r() - .5) * depth * .85, top: XYZ = [hw * (i % 2 ? 1 : -1), height * (.7 + r() * .3), z * .5]
    const foot: XYZ = [-top[0], .2 + r(), z]
    wire(g, [foot, [x, height * .25, z * .8], [x * .3 + top[0] * .5, height * .6, z * .6], top], .002 + r() * .004, ['#8d846c', '#1a1917', '#59544a'][i % 3])
    eye(foot, Math.sign(foot[0])); eye(top, Math.sign(top[0]))
  }
  // A clothes pole on two wall pins, hung with washing.
  const rail = height * .5
  rod(g, [-hw, rail, -hd * .55], [hw, rail + .06, -hd * .55], .016, steel, 8)
  for (let i = 0; i < 5; i++) {
    const x = -.28 + i * .14, long = .45 + r() * .5
    const shirt = new T.Mesh(new T.PlaneGeometry(.13, long), new T.MeshLambertMaterial({ color: ['#2c3d72', '#c9b23c', '#8d8674', '#4a2f55', '#b8b2a2'][i], side: T.DoubleSide }))
    shirt.position.set(x, rail - long / 2, -hd * .55 + r() * .03)
    shirt.rotation.y = (r() - .5) * .8
    g.add(shirt)
  }
  // A sagging brown sheet slung down one side from three lines.
  const tarp = new T.PlaneGeometry(.6, 1.9, 10, 22), tv = tarp.attributes.position
  for (let k = 0; k < tv.count; k++) {
    const u = tv.getX(k), v = tv.getY(k)
    tv.setX(k, u * (.45 + .55 * (.5 - v / 1.9)))
    tv.setZ(k, Math.sin(u * 19 + v * 4) * .05 + Math.sin(v * 9) * .03)
  }
  tarp.computeVertexNormals()
  const sheet = new T.Mesh(tarp, new T.MeshLambertMaterial({ color: '#54483a', side: T.DoubleSide }))
  sheet.position.set(-hw * .7, 1.9, -.05)
  sheet.rotation.set(0, 1, -.08)
  g.add(sheet)
  for (const z of [-.3, .1]) wire(g, [[-hw * .7, 2.85, -.05], [-hw * .85, 3.2, z], [-hw, 3.4, z]], .006, '#c2b694')
  // An iron grating fixed to the other wall.
  for (let y = 1.6; y < 5.6; y += .42) box(g, [hw - .03, y, 0], [.04, .035, depth * .9], steel)
  for (let z = -hd * .9; z <= hd * .9; z += .25) rod(g, [hw - .05, 1.6, z], [hw - .05, 5.3, z], .008, steel, 5)
  // A plank ledge across the back wall, heaped with fallen paper and plastic.
  box(g, [0, 2.6, -hd + .17], [width, .05, .34], aged('#4b4035'))
  for (const x of [-hw + .1, hw - .1]) rod(g, [x, 2.35, -hd], [x, 2.58, -hd + .3], .012, steel, 6)
  for (let i = 0; i < 90; i++) {
    const scrap = new T.Mesh(new T.PlaneGeometry(.04 + r() * .14, .03 + r() * .09), new T.MeshLambertMaterial({ color: ['#c9c4b6', '#8f887a', '#b5a06a', '#5d5f6a', '#a58f86'][i % 5], side: T.DoubleSide }))
    scrap.position.set((r() - .5) * width * .95, 2.55 + r() * r() * .22, -hd + .33 + r() * .08)
    scrap.rotation.set((r() - .5) * 2, (r() - .5) * 1.4, r() * 3)
    g.add(scrap)
  }
  // Rags and sheeting caught over the lines.
  for (let i = 0; i < 12; i++) {
    const long = .18 + r() * .5, wide = .06 + r() * .2
    const cloth = new T.PlaneGeometry(wide, long, 8, 12), v = cloth.attributes.position
    for (let k = 0; k < v.count; k++) {
      // Gathered where it hangs over the line, with deep folds below.
      const down = .5 - v.getY(k) / long, x = v.getX(k)
      v.setX(k, x * (.3 + down * .8) + Math.sin(down * 8 + i) * .03)
      v.setZ(k, Math.sin(x / wide * 17 + i) * .05 * down + Math.sin(down * 11 + i * 2) * .025)
    }
    cloth.computeVertexNormals()
    const rag = new T.Mesh(cloth, new T.MeshLambertMaterial({ color: ['#5d574b', '#474138', '#6b675d', '#2c3442', '#54401f'][i % 5], side: T.DoubleSide }))
    const x = (r() - .5) * width * .7, y = 1 + r() * height * .7, z = (r() - .5) * depth * .7
    rag.position.set(x, y - long / 2, z)
    rag.rotation.y = r() * 3
    g.add(rag)
    wire(g, [[-hw, y + .02, z], [x, y, z], [hw, y + .08, z]], .004, '#2e2b26')
  }
  return g
}
