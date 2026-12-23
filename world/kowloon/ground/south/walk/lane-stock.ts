import { sections } from '../../../shops/shared/said'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod } from '../../../../../engine/objects'
import { map, mesh, sackShape } from './lane-goods-kit'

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
  // Plain flour sacking, blotched and floured, with no woven stripe.
  const cloth = grime('#bdb5a2', '#4e422e', 190, 611)
  const skin = new T.MeshStandardMaterial({ map: cloth, bumpMap: cloth, bumpScale: 4, roughness: .98 })
  const said = sections(g)
  let y = 0
  for (const [i, [w, dx, turn, tint, h]] of ([[.62, .08, .09, '#b9bbb4', .2], [.78, -.02, -.02, '#d9d4c8', .23], [.74, .01, .04, '#cbc3b6', .23], [.72, -.03, .05, '#d2ccbd', .22], [.66, -.07, -.1, '#dcd8cc', .23]] as const).entries()) {
    const material = skin.clone()
    material.color.set(tint)
    const shape = new RoundedBoxGeometry(w, h, .42, 7, h * .3), p = shape.attributes.position
    // Each sack sags over its own ends and keeps a few broad folds.
    for (let v = 0; v < p.count; v++) {
      const u = p.getX(v) / (w / 2)
      p.setY(v, p.getY(v) * (1 - .55 * u ** 6) - (i ? .022 : .006) * u * u + .011 * Math.sin(u * 9 + i * 2 + p.getZ(v) * 17) * (.3 + u * u) + .004 * Math.sin(u * 31 + p.getZ(v) * 23 + i))
    }
    shape.computeVertexNormals()
    const uv = shape.attributes.uv
    for (let v = 0; v < uv.count; v++) uv.setXY(v, p.getX(v) * 1.3 + i * .31, (p.getY(v) + p.getZ(v)) * 1.3 + i * .17)
    const m = mesh(g, shape, material, dx, y + h * .42, r() * .03)
    m.rotation.set(0, turn, (r() - .5) * .05)
    // The tied ear at the left end and a smaller gather at the right.
    for (const [end, size] of [[-1, 2.1], [1, 1.3]]) {
      const ear = mesh(g, new T.ConeGeometry(.028 * size, .065 * size, 6), material, dx + end * w * .49, y + h * .46, .08)
      ear.rotation.z = -end * (1.45 + r() * .5)
      ear.scale.z = .3
    }
    y += h * .68
  }
  said('shop-sacks')
  // Old boards and a zinc sheet leaning against the wall, and one laid across in front.
  const slab = (base: string, seed: number) => {
    const m = grime(base, '#4a3c2a', 80, seed)
    return new T.MeshStandardMaterial({ map: m, bumpMap: m, bumpScale: 2, roughness: .9 })
  }
  const lean = mesh(g, new RoundedBoxGeometry(.4, .52, .03, 2, .006), slab('#9a9c96', 7), -.58, .46, -.1)
  lean.rotation.set(-.14, .06, -.16)
  const flat = mesh(g, new RoundedBoxGeometry(.56, .3, .04, 2, .008), slab('#a39a88', 8), -.52, .24, .14)
  flat.rotation.set(-.55, .1, .08)
  mesh(g, new RoundedBoxGeometry(.66, .065, .09, 2, .008), slab('#564430', 9), -.45, .09, .3).rotation.z = .09
  mesh(g, new RoundedBoxGeometry(.3, .16, .2, 2, .008), slab('#57493a', 10), .28, .08, .24)
  said('shop-old-boards')
  // The old biscuit tin, lid on, leaning on the stack.
  const tinMap = grime('#8b8d74', '#4f3a20', 40, 12)
  const tin = new T.Group()
  mesh(tin, new RoundedBoxGeometry(.2, .2, .11, 3, .012), new T.MeshStandardMaterial({ map: tinMap, metalness: .65, roughness: .38 }))
  const brass = new T.MeshStandardMaterial({ color: '#8a7a48', metalness: .7, roughness: .4 })
  for (const s of [-1, 1]) {
    box(tin, [0, s * .086, .057], [.172, .007, .006], brass)
    box(tin, [s * .086, 0, .057], [.007, .172, .006], brass)
  }
  for (let a = 0; a < 6; a++) rod(tin, [0, 0, .057], [Math.cos(a * 1.05 + .3) * .065, Math.sin(a * 1.05 + .3) * .065, .056], .0022, brass, 4)
  tin.position.set(.24, .27, .26)
  tin.rotation.set(-.12, -.22, .12)
  g.add(tin)
  rod(g, [.37, 0, .34], [.39, .24, .3], .022, new T.MeshStandardMaterial({ color: '#3d2420', roughness: .7 }), 8)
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
  const floor = mesh(g, new T.PlaneGeometry(.9, .8), new T.MeshStandardMaterial({ map: tiles, roughness: .18, metalness: .25 }), 0, .006, -.02)
  floor.rotation.x = -Math.PI / 2
  said('shop-wet-tiles')
  const stone = grime('#57544a', '#1d2014', 120, 94)
  const kerb = new T.MeshStandardMaterial({ map: stone, bumpMap: stone, bumpScale: 4, roughness: .5 })
  mesh(g, new RoundedBoxGeometry(.3, .1, .18, 3, .025), kerb, -.32, .05, -.12).rotation.y = .35
  mesh(g, new RoundedBoxGeometry(.62, .09, .14, 3, .02), kerb, .08, .045, -.38)
  said('shop-kerb')
  return g
}
