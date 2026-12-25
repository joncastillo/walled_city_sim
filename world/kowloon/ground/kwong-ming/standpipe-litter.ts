import * as T from 'three'
import { rod, random, type XYZ } from '../../../../engine/objects'
import { tag } from '../../../../engine/tag'
import { aged } from '../../../../materials/oxidation'
import { hose } from '../../../../components/plumbing/rubber-hose'
import { rubble, stoneFinish } from '../../../../components/props/worn-stone'
import { dampStone } from './stone-damp'

// study-14: what has collected under the hoses and at the wall foot: broken plaster, paper, pipe offcuts, a
// beige hose, a cut black end, a crumpled red bag and two big lumps of concrete against the side wall.
function crumpled(radius: number, seed: number, material: T.Material, squash: number) {
  const r = random(seed), geometry = new T.IcosahedronGeometry(radius, 3), at = geometry.attributes.position
  const p = new T.Vector3(), phase = r() * 6
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    const fold = 1 + .28 * Math.sin(p.x / radius * 4.1 + phase) * Math.sin(p.y / radius * 3.7) + .2 * Math.sin(p.z / radius * 6.3 + p.x / radius * 5)
    p.multiplyScalar(fold)
    at.setXYZ(i, p.x, p.y * squash, p.z)
  }
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.position.y = radius * squash * .85
  return mesh
}

// A broken piece of cast concrete: a block with flat faces, knocked corners and a rough fracture.
function brokenBlock(width: number, height: number, depth: number, seed: number, material: T.Material) {
  const r = random(seed)
  const geometry = new T.BoxGeometry(width, height, depth, 9, 7, 7), at = geometry.attributes.position
  const half = new T.Vector3(width / 2, height / 2, depth / 2), p = new T.Vector3()
  // Planes that shear the corners and one end off at odd angles.
  const cuts = [[1, 1, 1], [-1, 1, -1], [1, 1, -1], [-1, -1, 1], [1, .2, .3], [-.2, 1, .25]].map(n => {
    const normal = new T.Vector3(...n as [number, number, number]).normalize()
    return { normal, reach: (Math.abs(normal.x) * half.x + Math.abs(normal.y) * half.y + Math.abs(normal.z) * half.z) * (.72 + r() * .2) }
  })
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    for (const { normal, reach } of cuts) { const over = p.dot(normal) - reach; if (over > 0) p.addScaledVector(normal, -over) }
    // Pitted and uneven, worked out from the point so that the faces stay joined.
    const rough = .006 * Math.sin(p.x * 61 + p.y * 23) * Math.sin(p.z * 53 - p.y * 37) + .003 * Math.sin(p.x * 157) * Math.sin(p.y * 171 + p.z * 149)
    p.multiplyScalar(1 + rough / .12)
    at.setXYZ(i, p.x, p.y, p.z)
  }
  geometry.computeVertexNormals()
  return new T.Mesh(geometry, material)
}

export function standpipeLitter(g: T.Group) {
  const r = random(1414)
  const stone = (radius: number, seed: number, x: number, z: number, tone: string) => {
    const lump = rubble(radius, seed, stoneFinish(tone, .9))
    lump.position.set(x, lump.userData.sink, z)
    lump.rotation.y = r() * 6
    g.add(tag(lump, 'lane-stones'))
    return lump
  }
  // The big block at the right end, at the foot of the lane's west gate, a second below it and grit and crumbled mortar round them.
  const big = brokenBlock(.31, .2, .2, 141, stoneFinish('#a39a86', .92))
  big.position.set(-1.5, .13, -.36)
  big.rotation.set(.05, .22, .3)
  g.add(tag(big, 'lane-stones'))
  dampStone(g, big, .13, 11)
  stone(.085, 142, -1.53, -.57, '#8c8371')
  for (let i = 0; i < 40; i++) stone(.007 + r() * r() * .03, 150 + i, -1.64 + r() * r() * .5, -.62 + r() * .42, i % 3 ? '#776d5e' : '#968d7b')
  // And more along the foot of the side wall behind the hoses.
  for (let i = 0; i < 24; i++) stone(.008 + r() * r() * .034, 190 + i, -1.91 + r() * r() * .27, .08 + r() * .76, i % 3 ? '#776d5e' : '#968d7b')

  // Plaster and mortar scraps spread under the hoses, clear of the bucket.
  for (let i = 0; i < 34; i++) stone(.009 + r() * r() * .028, 230 + i, -.68 - r() * .36, -.38 + r() * .34, i % 4 ? '#bcb4a2' : '#a58f70')
  for (let i = 0; i < 8; i++) stone(.009 + r() * .013, 270 + i, -.27 - r() * .11, -.28 + r() * .2, '#bcb4a2')
  const paper = (tone: string, x: number, z: number, size: number, y: number) => {
    const torn = new T.Shape(Array.from({ length: 7 }, (_, i) => {
      const a = i * .9 + r() * .5, d = size * (.45 + r() * .75)
      return new T.Vector2(Math.cos(a) * d, Math.sin(a) * d * .7)
    }))
    const scrap = new T.Mesh(new T.ShapeGeometry(torn), new T.MeshStandardMaterial({ color: tone, roughness: .95, side: T.DoubleSide }))
    scrap.rotation.set(-Math.PI / 2 + (r() - .5) * .24, (r() - .5) * .24, r() * 6)
    scrap.position.set(x, y, z)
    g.add(scrap)
  }
  for (let i = 0; i < 16; i++) paper(['#aaa492', '#937e59', '#b9b4a6'][i % 3], -.68 - r() * .36, -.38 + r() * .32, .02 + r() * .03, .014 + i * .0009)
  paper('#c9c4b5', -1.32, -.52, .05, .036)
  // A white lump of crumpled paper and a red bag with a white patch at the foot of the hoses.
  const white = crumpled(.055, 61, new T.MeshStandardMaterial({ color: '#bdb9ac', roughness: .8, flatShading: true }), .7)
  white.position.x = -.33; white.position.z = -.2
  g.add(white)
  const red = crumpled(.085, 62, new T.MeshStandardMaterial({ color: '#97271f', roughness: .34, flatShading: true }), .65)
  red.position.x = -1.0; red.position.z = -.23
  g.add(red)
  const patch = crumpled(.035, 63, new T.MeshStandardMaterial({ color: '#b9b3a4', roughness: .5, flatShading: true }), .6)
  patch.position.set(-.965, .082, -.265)
  g.add(patch)

  // Offcuts: a tan pipe and two shorter ends, hollow ones ringed dark.
  const tan = aged('#a5875c'), dark = new T.MeshStandardMaterial({ color: '#16130f', roughness: 1 })
  const offcut = (from: XYZ, to: XYZ, radius: number) => {
    rod(g, from, to, radius, tan, 14)
    for (const [a, b] of [[from, to], [to, from]]) {
      const d = new T.Vector3(...a).sub(new T.Vector3(...b)).normalize()
      const mouth = new T.Mesh(new T.CircleGeometry(radius * .68, 14), dark)
      mouth.position.set(...a).addScaledVector(d, .0012)
      mouth.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d)
      g.add(mouth)
    }
  }
  offcut([-.62, .03, -.29], [-1.04, .03, -.36], .0155)
  offcut([-.74, .03, -.06], [-.88, .03, -.19], .013)
  offcut([-1.62, .022, -.02], [-1.5, .022, .08], .012)
  for (const part of hose(g, [[-.46, .03, -.16], [-.58, .018, -.1], [-.74, .018, -.13], [-.8, .02, -.22], [-.72, .045, -.26], [-.68, .03, -.17], [-.8, .018, -.06], [-.98, .018, -.12]], .0145, '#a58f66')) tag(part, 'lane-hoses')
  // The cut end of a black hose at the front of the slab.
  for (const part of hose(g, [[-.16, .043, -.72], [-.25, .043, -.75], [-.34, .043, -.82], [-.41, .043, -.87]], .02, '#1c1b19')) tag(part, 'lane-hoses')
  const cut = new T.Mesh(new T.CircleGeometry(.0135, 16), dark)
  cut.position.set(-.4111, .043, -.8708)
  cut.rotation.y = Math.atan2(-.07, -.05)
  g.add(cut)
}
