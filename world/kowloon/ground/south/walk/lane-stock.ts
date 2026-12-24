//<jerry-can
import { jerryWear } from './jerry-wear'
//jerry-can>
import { sections } from '../../../shops/shared/said'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { map, mesh, sackShape } from './lane-goods-kit'
import { shopFinish } from '../../../../../materials/shop-finish'
import { oldBoards } from './lane-boards'
import { squareTin } from '../../../../../components/props/biscuit-tin'

// Cutouts goods-4 (stacked sacks, leaning slabs, tin, tube lamp) and goods-10 (red jerry can on wet tiles).

function grime(base: string, blot: string, n: number, seed: number, weave = false) {
  return map(256, 256, (c, r) => {
    c.fillStyle = base
    c.fillRect(0, 0, 256, 256)
    if (weave) for (let i = 0; i < 256; i += 2) { c.fillStyle = i % 4 ? '#8d877814' : '#f2eee414'; c.fillRect(0, i, 256, 1); c.fillRect(i, 0, 1, 256) }
    for (let i = 0; i < n; i++) {
      const x = r() * 256, y = r() * 256, size = 3 + r() * 30, s = c.createRadialGradient(x, y, 0, x, y, size)
      s.addColorStop(0, blot + (i % 3 ? '38' : '55'))
      s.addColorStop(1, blot + '00')
      c.fillStyle = s
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 700; i++) { c.fillStyle = blot + '50'; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2) }
  }, seed)
}

export function sacks() {
  const g = new T.Group(), r = random(52)
  const thread = new T.MeshStandardMaterial({ color: '#3f2c1a', roughness: .9 })
  const said = sections(g)
  let y = 0
  for (const [i, [w, dx, turn, tint, h]] of ([[.62, .08, .09, '#b4ab9a', .2], [.78, -.02, -.02, '#e6dac4', .23], [.74, .01, .04, '#cdbfa6', .23], [.72, -.03, .05, '#d9cfba', .22], [.66, -.07, -.1, '#ece2ce', .23]] as const).entries()) {
    const skin = shopFinish('hessian', .98, 0, tint, 2.5), shape = sackShape(w, h * 1.12, .42, 60 + i), p = shape.attributes.position
    // The mouth of a filled sack is flattened and sewn shut, so each end pinches to a wide lip.
    for (let v = 0; v < p.count; v++) {
      const u = p.getX(v) / (w / 2), pinch = T.MathUtils.smoothstep(Math.abs(u), .8, 1)
      p.setY(v, p.getY(v) * (1 - .72 * pinch) - (i ? .014 : .004) * u * u)
      p.setZ(v, p.getZ(v) * (1 + .1 * pinch * pinch))
    }
    shape.computeVertexNormals()
    const uv = shape.attributes.uv
    for (let v = 0; v < uv.count; v++) uv.setXY(v, p.getX(v) / .17 + i * .31, (p.getY(v) + p.getZ(v)) / .17 + i * .17)
    const m = mesh(g, shape, skin, dx, y + h * .42, r() * .03)
    m.rotation.set(0, turn, (r() - .5) * .05)
    for (const end of [-1, 1]) {
      const stitches: [number, number, number][] = Array.from({ length: 27 }, (_, k) =>
        [end * (w / 2 - .022 - (k % 2) * .014), .2 * h - (i ? .012 : .003), (k / 26 - .5) * .36])
      wire(m, stitches, .0016, thread)
      // Two corner ears stand out past the seam.
      for (const side of [-1, 1]) {
        const ear = new T.Mesh(new T.ConeGeometry(.034, .075, 7), skin)
        ear.position.set(end * (w / 2 + .006), -.012, side * .19)
        m.add(ear)
        ear.rotation.set(0, side * end * .6, -end * 1.45)
        ear.scale.z = .34
      }
    }
    y += h * .68
  }
  said('shop-sacks')
  oldBoards(g)
  said('shop-old-boards')
  // The old biscuit tin, lid on, leaning on the stack.
  const tin = squareTin()
  tin.position.set(.24, .27, .26)
  tin.rotation.set(-.12, -.22, .12)
  g.add(tin)
  rod(g, [.37, 0, .34], [.39, .24, .3], .022, shopFinish('rosewood', .7), 8)
  said('shop-biscuit-tin')
  // A fluorescent tube on its batten, high on the left.
  box(g, [-.55, 1.12, -.12], [.36, .055, .05], '#6a675c')
  // It stands on a length of pipe.
  rod(g, [-.55, 0, -.12], [-.55, 1.1, -.12], .012, new T.MeshStandardMaterial({ color: '#4a4640', metalness: .6, roughness: .5 }), 8)
  rod(g, [-.71, .945, -.09], [-.39, .945, -.09], .02, new T.MeshBasicMaterial({ color: '#eef6dc' }), 10)
  const glow = new T.PointLight('#e8f4dc', .5, 2, 2)
  glow.position.set(-.55, .93, .05)
  g.add(glow)
  said('shop-tube-light')
  return g
}

export function jerryCan() {
  const g = new T.Group(), can = new T.Group()
  const paint = grime('#9c2318', '#30100a', 45, 91)
  const red = new T.MeshStandardMaterial({ map: paint, roughness: .36 })
  const dark = new T.MeshStandardMaterial({ color: '#6c150f', roughness: .45 })
  mesh(can, new RoundedBoxGeometry(.23, .37, .17, 4, .032), red, 0, .19, 0)
  mesh(can, new RoundedBoxGeometry(.2, .05, .14, 3, .022), red, 0, .385, 0)
  for (let i = 0; i < 6; i++) mesh(can, new RoundedBoxGeometry(.008, .29, .009, 2, .003), dark, -.116, .18, -.06 + i * .024)
  for (const x of [-.082, .082]) mesh(can, new RoundedBoxGeometry(.01, .3, .008, 2, .003), dark, x, .18, .086)
  // Wide open neck at the front, the short capped filler behind it.
  mesh(can, new T.CylinderGeometry(.04, .046, .045, 20), red, .045, .428, .02)
  mesh(can, new T.TorusGeometry(.033, .009, 8, 22), red, .045, .452, .02).rotation.x = Math.PI / 2
  mesh(can, new T.CircleGeometry(.028, 20), new T.MeshStandardMaterial({ color: '#1d0806', roughness: .6 }), .045, .452, .02).rotation.x = -Math.PI / 2
  mesh(can, new T.CylinderGeometry(.03, .033, .055, 16), red, -.045, .435, -.02)
  mesh(can, new T.SphereGeometry(.032, 16, 8, 0, 7, 0, 1.4), red, -.045, .46, -.02).scale.y = .6
  //<jerry-can
  jerryWear(can)
  //jerry-can>
  g.add(can)
  can.userData.doc = 'shop-jerry-can'
  const said = sections(g)
  // Wet glazed tiles with strips of small dark squares, and a mossy stone kerb behind.
  const tiles = map(512, 512, (c, q) => {
    c.fillStyle = '#8d8a7c'
    c.fillRect(0, 0, 512, 512)
    for (let y = 0; y < 512; y += 32) for (let x = 0; x < 512; x += 32) {
      const strip = x % 128 === 64
      c.fillStyle = strip ? '#99937f' : q() > .5 ? '#66645a' : '#716d62'
      c.fillRect(x + 1, y + 1, 30, 30)
      if (strip) { c.fillStyle = '#2f3b33'; c.fillRect(x + 8, y + 8, 16, 16) }
    }
    for (let i = 0; i < 90; i++) {
      const x = q() * 512, y = q() * 512, size = 10 + q() * 50, s = c.createRadialGradient(x, y, 0, x, y, size)
      s.addColorStop(0, i % 3 ? '#1c160c66' : '#40321a55')
      s.addColorStop(1, '#1c160c00')
      c.fillStyle = s
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  }, 93)
  // The grout lies low and the glaze stands proud of it; puddles are mirror smooth and the dry edge dull.
  const relief = map(512, 512, c => {
    c.fillStyle = '#303030'; c.fillRect(0, 0, 512, 512)
    c.fillStyle = '#c8c8c8'
    for (let y = 0; y < 512; y += 32) for (let x = 0; x < 512; x += 32) { c.fillRect(x + 3, y + 3, 26, 26) }
  }, 95)
  relief.colorSpace = T.NoColorSpace
  const sheen = map(256, 256, (c, q) => {
    c.fillStyle = '#5a5a5a'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 40; i++) {
      const x = q() * 256, y = q() * 256, size = 8 + q() * q() * 56, s = c.createRadialGradient(x, y, 0, x, y, size)
      s.addColorStop(0, '#0a0a0af0'); s.addColorStop(.7, '#0a0a0ac0'); s.addColorStop(1, '#0a0a0a00')
      c.fillStyle = s; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  }, 96)
  sheen.colorSpace = T.NoColorSpace
  // Broken tiles round the edge, so the patch ends raggedly on the paving instead of as a mat.
  const ragged = map(256, 256, (c, q) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#fff'
    for (let y = 0; y < 256; y += 16) for (let x = 0; x < 256; x += 16) {
      const edge = Math.min(x, y, 240 - x, 240 - y)
      if (edge >= 32 || q() < .35 + edge / 48) c.fillRect(x, y, 16, 16)
    }
  }, 97)
  ragged.colorSpace = T.NoColorSpace
  const floor = mesh(g, new T.PlaneGeometry(.9, .8), new T.MeshStandardMaterial({
    map: tiles, color: '#c9ccc4', bumpMap: relief, bumpScale: 2.5, roughnessMap: sheen, roughness: 1, metalness: .3, alphaMap: ragged, alphaTest: .5,
  }), 0, .006, -.02)
  floor.rotation.x = -Math.PI / 2
  // A brass floor trap, choked with a few leaves, takes the water.
  const brass = new T.MeshStandardMaterial({ color: '#a8864c', roughness: .3, metalness: .8 })
  const trap = mesh(g, new T.CylinderGeometry(.062, .068, .008, 24), brass, .2, .01, .12)
  mesh(g, new T.CircleGeometry(.045, 20), new T.MeshStandardMaterial({ color: '#0c0a08', roughness: .2 }), .2, .0142, .12).rotation.x = -Math.PI / 2
  for (let k = -2; k <= 2; k++) mesh(g, new T.BoxGeometry(.009, .004, .09 - Math.abs(k) * .016), brass, .2 + k * .018, .0155, .12)
  trap.receiveShadow = true
  const leaf = new T.MeshStandardMaterial({ color: '#6f7a3c', roughness: .35, side: T.DoubleSide }), bits = random(98)
  for (let i = 0; i < 16; i++) {
    const m = mesh(g, new T.CircleGeometry(.012 + bits() * .014, 7), leaf, .2 + (bits() - .5) * .3, .0095 + i * .0001, .1 + (bits() - .5) * .26)
    m.rotation.set(-Math.PI / 2 + (bits() - .5) * .2, 0, bits() * 6)
    m.scale.y = .5
  }
  said('shop-wet-tiles')
  // Two lengths of granite kerb, their arrises knocked off.
  const kerb = shopFinish('granite', .55, 0, '#8d877a', 3), chips = random(94)
  for (const [w, h, d, x, z, turn] of [[.3, .1, .18, -.32, -.12, .35], [.62, .09, .14, .08, -.38, 0]] as const) {
    const block = new T.BoxGeometry(w, h, d, 14, 4, 6), p = block.attributes.position, uv = block.attributes.uv
    const phase = chips() * 6
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), pz = p.getZ(i)
      // Edges lie where two sides are near their limit; wear and breaks bite in there.
      const near = [Math.abs(px) / w, Math.abs(py) / h, Math.abs(pz) / d].filter(v => v > .47).length
      const bite = near > 1 ? .09 + .09 * Math.max(0, Math.sin(px * 63 + py * 91 + pz * 47 + phase)) ** 3 : 0
      const rough = .0025 * Math.sin(px * 140 + pz * 117 + phase) * Math.sin(py * 180 + px * 71)
      p.setXYZ(i, px * (1 - bite * d / w) + rough, py * (1 - bite) + rough, pz * (1 - bite) + rough)
      uv.setXY(i, uv.getX(i) * w * 5, uv.getY(i) * d * 5)
    }
    block.computeVertexNormals()
    mesh(g, block, kerb, x, h / 2, z).rotation.y = turn
  }
  said('shop-kerb')
  return g
}
