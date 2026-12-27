// What lies on the floor of the packing shop: the rush mat down the middle, and the rubbish of the trade trodden
// flat or kicked to the walls (torn paper, crumpled wrappers, sweet twists and plum stones). All inferred.
import { T, random, canvasMap } from './kit'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { RIGHT, LEFT } from './packing-room'

const MAT = { x: -.5, z: -1.75, wide: .72, long: 1.7, yaw: .03 }
// The top of the mat where it lies highest: what stands on the mat stands here.
export const MAT_TOP = .0078

// Plaited rush matting: over and under in two straws, frayed and blackened where it has been walked on.
function weave() {
  const W = 512, H = Math.round(W * MAT.long / MAT.wide)
  return canvasMap(W, H, c => {
    const r = random(46)
    c.fillStyle = '#3c3320'
    c.fillRect(0, 0, W, H)
    for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) {
      const across = ((x + y) / 16) % 2
      for (let k = 1; k < 16; k += 4) {
        c.fillStyle = ['#8a7a4c', '#776a40', '#968654', '#63573a', '#a39060'][Math.floor(r() * 5)]
        if (across) c.fillRect(x, y + k, 16, 3)
        else c.fillRect(x + k, y, 3, 16)
      }
    }
    const soil = (x: number, y: number, reach: number, tone: string) => {
      const dirt = c.createRadialGradient(x, y, 0, x, y, reach)
      dirt.addColorStop(0, tone)
      dirt.addColorStop(1, tone.slice(0, 7) + '00')
      c.fillStyle = dirt
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    // The path down the middle, then wet blots, then grit.
    for (let i = 0; i < 40; i++) soil(W * (.5 + (r() - .5) * .35), r() * H, 40 + r() * 80, '#1a140a48')
    for (let i = 0; i < 70; i++) soil(r() * W, r() * H, 8 + r() ** 2 * 70, '#0e0a0690')
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 3 ? '#140e0850' : '#c8b88040'
      c.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 2)
    }
    // The bound ends, where the warp is turned back and tied.
    for (const y of [0, H - 18]) {
      c.fillStyle = '#4a3a20'
      c.fillRect(0, y, W, 18)
      for (let x = 3; x < W; x += 13) { c.fillStyle = '#9a8450'; c.fillRect(x, y + 2, 5, 14) }
    }
  })
}

// A thin sheet that does not quite lie flat, with a ragged edge and loose straws at its ends.
export function rushMat() {
  const g = new T.Group(), r = random(461), map = weave()
  const material = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: .82 })
  const shape = new T.PlaneGeometry(MAT.wide, MAT.long, 36, 85).rotateX(-Math.PI / 2), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    let x = at.getX(i), z = at.getZ(i)
    const side = Math.abs(x) > MAT.wide / 2 - .001, end = Math.abs(z) > MAT.long / 2 - .001
    if (side) x -= Math.sign(x) * (.004 + .004 * Math.sin(z * 37) + r() * .006)
    if (end) z -= Math.sign(z) * r() * .012
    const ripple = .0012 * Math.sin(x * 23 + z * 9) + .0009 * Math.sin(z * 31 - x * 11)
    at.setXYZ(i, x, .0055 + ripple, z)
  }
  shape.computeVertexNormals()
  g.add(new T.Mesh(shape, material))
  const straw = new T.MeshStandardMaterial({ color: '#8a7648', roughness: .85 })
  const loose = new T.InstancedMesh(new T.BoxGeometry(.0026, .0012, 1), straw, 90), dummy = new T.Object3D()
  for (let i = 0; i < 90; i++) {
    const e = i % 2 ? 1 : -1, long = .012 + r() * .03
    dummy.position.set((r() - .5) * (MAT.wide - .06), .0018 + r() * .0006, e * (MAT.long / 2 + long / 2 - .014))
    dummy.rotation.set(0, (r() - .5) * .9, 0)
    dummy.scale.set(1, 1, long)
    dummy.updateMatrix()
    loose.setMatrixAt(i, dummy.matrix)
  }
  loose.raycast = () => {}
  g.add(loose)
  g.position.set(MAT.x, 0, MAT.z)
  g.rotation.y = MAT.yaw
  return g
}

// Creased, stained paper: pale, so that each piece's own colour tints it.
function paper() {
  return canvasMap(128, 128, c => {
    const r = random(2501)
    c.fillStyle = '#e8e6e0'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 46; i++) {
      c.fillStyle = i % 2 ? '#ffffff50' : '#4a3c2830'
      c.beginPath()
      c.moveTo(r() * 128, r() * 128)
      c.lineTo(r() * 128, r() * 128)
      c.lineTo(r() * 128, r() * 128)
      c.fill()
    }
    for (let i = 0; i < 24; i++) {
      c.fillStyle = '#3a2a1038'
      c.beginPath()
      c.ellipse(r() * 128, r() * 128, 2 + r() * 14, 2 + r() * 9, r() * 3, 0, Math.PI * 2)
      c.fill()
    }
    // Scraps of print from the card headers.
    c.fillStyle = '#8a2418a0'
    for (let x = 20; x < 100; x += 13) c.fillRect(x, 52, 8, 11)
  })
}

// Stand a piece on y = 0, so that the height it is laid at is the height of its lowest point.
function grounded(shape: T.BufferGeometry) {
  shape.computeBoundingBox()
  shape.translate(0, -shape.boundingBox!.min.y, 0)
  shape.computeVertexNormals()
  return shape
}

// A torn scrap, about two units long: ragged round the edge, creased, one corner curled up.
function scrap(seed: number) {
  const r = random(seed), shape = new T.PlaneGeometry(2, 1.4, 7, 5).rotateX(-Math.PI / 2), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    let x = at.getX(i), z = at.getZ(i)
    if (Math.abs(x) > .99) x *= .68 + r() * .34
    if (Math.abs(z) > .69) z *= .65 + r() * .4
    const curl = Math.max(0, x * .6 + z * .5 - .45) ** 2 * .9
    at.setXYZ(i, x, curl + .09 * Math.sin(x * 4.3 + seed) * Math.sin(z * 5.1 + seed) + r() * .05, z)
  }
  return grounded(shape)
}

// A screwed up wrapper: a ball pushed into soft folds and flattened underfoot.
function wad(seed: number) {
  const bare = new T.IcosahedronGeometry(1, 4)
  bare.deleteAttribute('normal')
  bare.deleteAttribute('uv')
  const shape = mergeVertices(bare), at = shape.attributes.position, d = new T.Vector3()
  const uv = new Float32Array(at.count * 2)
  for (let i = 0; i < at.count; i++) {
    d.fromBufferAttribute(at, i)
    uv.set([d.x * .5 + .5 + d.y * .2, d.z * .5 + .5 + d.y * .2], i * 2)
    const fold = 1 + .22 * Math.sin(d.x * 4.1 + seed) * Math.sin(d.y * 5.3 - d.z * 2)
      + .16 * Math.abs(Math.sin(d.z * 6 + d.x * 3 + seed)) - .1 * Math.abs(Math.sin(d.y * 9 - d.x * 7))
    at.setXYZ(i, d.x * fold, d.y * fold * .42, d.z * fold * .8)
  }
  shape.setAttribute('uv', new T.BufferAttribute(uv, 2))
  return grounded(shape)
}

// A sweet paper still twisted at its ends.
function twist() {
  const shape = new T.CylinderGeometry(1, 1, 2.8, 12, 14, true), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const t = at.getY(i) / 1.4, round = Math.abs(t) < .6 ? .5 * Math.cos(t * 2.2) + .09 : .11 + (Math.abs(t) - .6) * 1.2
    const a = Math.atan2(at.getZ(i), at.getX(i)) + t * Math.abs(t) * 2.4, k = round * (1 + .14 * Math.sin(a * 5 + t * 7))
    at.setXYZ(i, Math.cos(a) * k, at.getY(i), Math.sin(a) * k * .55)
  }
  shape.rotateZ(Math.PI / 2)
  return grounded(shape)
}

// The ridged, pointed stone of a preserved plum.
function stone() {
  const shape = new T.SphereGeometry(1, 14, 10), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i), k = 1 + .07 * Math.sin(Math.atan2(z, y) * 9)
    at.setXYZ(i, x * (1 + .25 * x ** 6), y * .55 * k, z * .66 * k)
  }
  return grounded(shape)
}

// Feet of things that stand on the floor, as [x, z, radius]: nothing is dropped inside them.
const FEET: [number, number, number][] = [
  [-1.2, -1.9, .24], [-1.15, -2.3, .25], [-1.15, -3.5, .26], [-.98, -2.55, .06], [-.98, -2.95, .06],
  [-.243, -1.338, .15], [-.043, -2.58, .15], [-.19, -.8, .28], [-.2, -1.72, .16], [-.18, -2.22, .16],
  // The legs of the two packing tables and of the passage table with its stools.
  [.09, -1.23, .04], [.6, -1.25, .04], [.09, -2.01, .04], [.6, -2.03, .04],
  [.09, -2.21, .04], [.6, -2.23, .04], [.09, -2.99, .04], [.6, -3.01, .04],
  [-.46, -1.21, .05], [-.77, -.95, .05], [-.42, -1.5, .05], [-.73, -1.23, .05], [-1.07, -.94, .2], [-.4, -1.11, .18],
]

export function floorLitter(g: T.Object3D) {
  const r = random(2500), dummy = new T.Object3D(), tone = new T.Color(), map = paper()
  const paperSkin = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .78, side: T.DoubleSide })
  const pit = new T.MeshStandardMaterial({ roughness: .4 })
  const whites = ['#b4ae98', '#8e8670', '#c4bfae', '#6e644e', '#a89870'], wraps = ['#9a4030', '#b8a060', '#56704a', '#8a8a86', '#a8687a']
  // shape, how many, smallest and largest size in metres, colours
  const kinds: [T.BufferGeometry, number, number, number, string[], T.Material][] = [
    [scrap(1), 44, .012, .03, whites, paperSkin],
    [scrap(2), 36, .008, .022, whites, paperSkin],
    [scrap(3), 22, .01, .024, wraps, paperSkin],
    [wad(4), 22, .007, .019, whites, paperSkin],
    [wad(9), 16, .006, .014, wraps, paperSkin],
    [twist(), 30, .008, .012, wraps, paperSkin],
    [stone(), 60, .006, .009, ['#3a1c10', '#57301a', '#24140c', '#6a4426'], pit],
  ]
  for (const [shape, count, small, large, colours, material] of kinds) {
    const heap = new T.InstancedMesh(shape, material, count)
    for (let i = 0; i < count;) {
      const size = small + r() ** 2 * (large - small), reach = size * 1.3
      // Most of it has been kicked against the two walls: clear of the boards at the left and the plinth at the right.
      const edge = r() < .65, west = r() < .6, low = LEFT + .07 + reach, high = RIGHT - .11 - reach
      const x = edge ? (west ? low + r() ** 2 * .28 : high - r() ** 2 * .18) : low + r() * (high - low)
      const z = -.2 - r() * 3.5
      if (FEET.some(([fx, fz, radius]) => Math.hypot(x - fx, z - fz) < radius + reach)) continue
      const dx = x - MAT.x, dz = z - MAT.z, across = dx * Math.cos(MAT.yaw) - dz * Math.sin(MAT.yaw), along = dx * Math.sin(MAT.yaw) + dz * Math.cos(MAT.yaw)
      const onMat = Math.abs(across) < MAT.wide / 2 + reach && Math.abs(along) < MAT.long / 2 + reach
      // The mat is swept more than the edges are.
      if (onMat && r() < .5) continue
      dummy.position.set(x, (onMat ? MAT_TOP : .0032) + r() * .0012, z)
      dummy.rotation.set(0, r() * Math.PI * 2, 0)
      dummy.scale.set(size, size * (.6 + r() * .5), size * (.75 + r() * .4))
      dummy.updateMatrix()
      heap.setMatrixAt(i, dummy.matrix)
      heap.setColorAt(i, tone.set(colours[Math.floor(r() * colours.length)]).multiplyScalar(.65 + r() * .45))
      i++
    }
    heap.raycast = () => {}
    g.add(heap)
  }
}
