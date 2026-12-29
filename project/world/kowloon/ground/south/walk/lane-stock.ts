//<jerry-can
import { hungTube } from '../../../../../components/household/hung-tube'
import { jerryCan as fuelCan, oilPatch } from '../../../../../components/props/jerry-can'
//jerry-can>
import { sections } from '../../../shops/shared/said'
import * as T from 'three'
import { random, rod } from '../../../../../../engine/objects'
import { stackSacks } from './lane-sacks'
import { map, mesh } from './lane-goods-kit'
import { shopFinish } from '../../../../../materials/shop-finish'
import { oldBoards } from './lane-boards'
import { squareTin } from '../../../../../components/props/biscuit-tin'

// Cutouts goods-4 (stacked sacks, leaning slabs, tin, tube lamp) and goods-10 (red jerry can on wet tiles).

export function sacks() {
  const g = new T.Group()
  const said = sections(g)
  stackSacks(g)
  said('shop-sacks')
  oldBoards(g)
  said('shop-old-boards')
  // Stand the tin and offcut on the timber block in front of the sacks.
  const tin = squareTin()
  tin.position.set(.235, .265, .284)
  tin.rotation.y = -.08
  g.add(tin)
  rod(g, [.38, .162, .294], [.38, .322, .294], .022, shopFinish('rosewood', .7), 8)
  said('shop-biscuit-tin')
  // A fluorescent tube on its batten, high on the left, slung on two wires from above.
  const tube = hungTube(.6, 1.6, .59)
  tube.position.set(-.55, 1.96, -.11)
  tube.rotation.y = Math.PI / 2
  g.add(tube)
  const glow = new T.PointLight('#e8f4dc', .5, 2, 2)
  glow.position.set(-.55, 1.85, .05)
  g.add(glow)
  said('shop-tube-light')
  return g
}

export function jerryCan() {
  const g = new T.Group()
  //<jerry-can
  const can = fuelCan()
  const oil = oilPatch()
  oil.position.set(0, .0085, 0)
  // Its bottom seam stands just clear of the tiles and the oil.
  can.position.y = .0092
  g.add(oil, can)
  //jerry-can>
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
