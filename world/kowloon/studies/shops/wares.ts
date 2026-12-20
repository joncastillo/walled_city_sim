import { T, box, rod, random, canvasMap, drum, place } from './kit'
import { glossy } from '../../../../materials/shop-reflection'

// Invented packaging. Names and marks belong to no real company.
const cache = new Map<string, T.Material>()
export function print(ware: Ware, repeat = 1) {
  const { name, caption, ground, ink } = ware, key = name + caption + ground + repeat
  if (!cache.has(key)) {
    const map = canvasMap(256, 160, c => {
      const r = random(name.charCodeAt(0) + caption.length)
      c.fillStyle = ground
      c.fillRect(0, 0, 256, 160)
      c.fillStyle = ink
      c.fillRect(0, 10, 256, 8)
      c.fillRect(0, 140, 256, 8)
      c.textAlign = 'center'
      c.font = 'bold 62px "Microsoft JhengHei",serif'
      c.fillText(name, 128, 88, 236)
      c.font = 'bold 30px Georgia,serif'
      c.fillText(caption, 128, 128, 240)
      for (let i = 0; i < 240; i++) {
        c.fillStyle = i % 3 ? '#2d1c1022' : '#fff3d428'
        c.fillRect(r() * 256, r() * 160, 1 + r() * 9, 1 + r() * 2)
      }
    })
    map.repeat.x = repeat
    cache.set(key, new T.MeshStandardMaterial({ map, roughness: .42, metalness: .08 }))
  }
  return cache.get(key)!
}

export type Ware = { name: string, caption: string, ground: string, ink: string }
const w = (name: string, caption: string, ground: string, ink: string): Ware => ({ name, caption, ground, ink })
export const wares = {
  dace: w('\u{9bea}\u{9b5a}', 'OCEAN PEARL', '#1f4f96', '#f4ead0'),
  tomato: w('\u{8304}\u{6c41}', 'RED ROOSTER', '#b12a1e', '#f6e3a8'),
  beans: w('\u{8c46}\u{8c49}', 'GOLD BOAT', '#e0b22c', '#8c1f16'),
  milk: w('\u{7149}\u{5976}', 'TWIN CRANE', '#e8dcc0', '#1f4e82'),
  pork: w('\u{5348}\u{9910}', 'JADE CUP', '#2e6b48', '#f0e2b0'),
  lychee: w('\u{8354}\u{679d}', 'SPRING', '#d9808a', '#fff0d8'),
  tissue: w('\u{7d19}\u{5dfe}', 'SOFT CLOUD', '#dfe6ee', '#2a5aa0'),
  rose: w('\u{885b}\u{751f}\u{7d19}', 'ROSE', '#e2a0b2', '#7b2a50'),
  mint: w('\u{885b}\u{751f}\u{7d19}', 'MINT', '#9ccdb4', '#1f5a46'),
  gum: w('\u{9999}\u{53e3}\u{7cd6}', 'GREEN LEAF', '#c8cf52', '#2b5a2a'),
  soap: w('\u{80a5}\u{7682}', 'LUCKY STAR', '#e8e2d2', '#b12a1e'),
  cigarette: w('\u{91d1}\u{7345}', 'GOLDEN LION', '#e9e2d0', '#b3271e'),
  soda: w('\u{6a58}\u{6c41}', 'SUNNY', '#e08a22', '#fff3d8'),
  beer: w('\u{5564}\u{9152}', 'HARBOUR', '#d9d2bc', '#8c1f16'),
  sauce: w('\u{8c49}\u{6cb9}', 'NINE DRAGONS', '#b12a1e', '#f6e3a8'),
  snack: w('\u{8766}\u{689d}', 'CRISPY', '#c8362a', '#f8e6b0'),
  candy: w('\u{6885}\u{5b50}', 'PLUM', '#2b5f8f', '#f6e8c0'),
}

// A block of tins: columns wide, levels high, with a few gaps and turns. Left end at x.
export function tinStack(g: T.Object3D, ware: Ware, x: number, y: number, z: number, columns: number, levels: number, radius = .04, height = .062, seed = 1, yaw = 0) {
  const r = random(seed * 331 + columns), holder = place(g, new T.Group(), x, y, z, yaw)
  const side = print(ware, 2), top = glossy({ color: '#b6b09a' }, .3)
  for (let i = 0; i < columns; i++) {
    const tall = Math.max(1, levels - (r() < .28 ? 1 : 0))
    for (let j = 0; j < tall; j++) {
      const px = i * (radius * 2 + .004) + radius + (r() - .5) * .004
      drum(holder, px, j * (height + .004), (r() - .5) * .012, radius, height, side, top, r() * .9 - .45)
      drum(holder, px, j * (height + .004) + height - .002, (r() - .5) * .002, radius + .002, .005, top, top)
    }
  }
}

// Cartons, tissue blocks or soap stacked in courses. Left end at x.
export function cartons(g: T.Object3D, ware: Ware, x: number, y: number, z: number, columns: number, levels: number, size: [number, number, number], seed = 1) {
  const r = random(seed * 577 + 2), face = print(ware)
  const [a, b, c] = size
  for (let i = 0; i < columns; i++) {
    const tall = levels - (r() < .3 ? 1 : 0)
    for (let j = 0; j < tall; j++) {
      const pack = box(g, [x + i * (a + .006) + a / 2, y + j * (b + .002) + b / 2, z + (r() - .5) * .02], [a, b, c], face)
      pack.rotation.y = (r() - .5) * .14
    }
  }
}

// A sweet jar: glass body, loose contents and a screw lid.
export function jar(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, fill: string, lid = '#a92a1e', seed = 1) {
  const r = random(seed * 41 + 3)
  const body = new T.MeshPhongMaterial({ color: '#d8e6da', transparent: true, opacity: .34, depthWrite: false, shininess: 60, specular: 0xbbbbbb })
  const sweet = new T.MeshLambertMaterial({ color: fill })
  const count = 110, lumps = new T.InstancedMesh(new T.DodecahedronGeometry(radius * .18, 0), sweet, count)
  const m = new T.Matrix4(), tint = new T.Color()
  for (let i = 0; i < count; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * radius * .7
    m.makeRotationFromEuler(new T.Euler(r() * 3, r() * 3, r() * 3)).setPosition(x + Math.cos(a) * d, y + .02 + r() * height * .66, z + Math.sin(a) * d)
    lumps.setMatrixAt(i, m)
    lumps.setColorAt(i, tint.setScalar(.6 + r() * .8))
  }
  g.add(lumps)
  drum(g, x, y, z, radius, height, body, body)
  // Lip rings and a highlight keep the clear body readable.
  const lip = new T.MeshBasicMaterial({ color: '#8fa39a' })
  for (const h of [.006, height * .9]) place(g, new T.Mesh(new T.TorusGeometry(radius, .0028, 5, 32), lip), x, y + h, z).rotation.x = Math.PI / 2
  box(g, [x - radius * .55, y + height * .48, z + radius * .86], [.006, height * .7, .002], lip)
  place(g, new T.Mesh(new T.PlaneGeometry(radius * 1.1, height * .26), print(wares.candy)), x + radius * .1, y + height * .34, z + radius + .002)
  const cap = new T.MeshStandardMaterial({ color: lid, roughness: .45 })
  drum(g, x, y + height, z, radius * .74, .045, cap, cap)
}

// A bottle standing on its base.
export function bottle(g: T.Object3D, x: number, y: number, z: number, tall: number, body: string, ware: Ware, cap = '#c6a53c') {
  const profile = [[0, 0], [.031, 0], [.033, .02], [.033, .6], [.028, .7], [.012, .82], [.012, .99], [0, .99]]
  const shape = new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b * tall)), 12)
  place(g, new T.Mesh(shape, glossy({ color: body }, .25)), x, y, z)
  const band = new T.Mesh(new T.CylinderGeometry(.0338, .0338, tall * .24, 12, 1, true), print(ware, 2))
  place(g, band, x, y + tall * .34, z, x * 37)
  rod(g, [x, y + tall * .98, z], [x, y + tall * 1.03, z], .0135, cap, 8)
}

// A strip of snack packets hanging from a clip.
export function snackStrip(g: T.Object3D, x: number, y: number, z: number, count: number, ware: Ware, seed = 1) {
  const r = random(seed * 67 + 1), face = print(ware)
  rod(g, [x, y, z], [x, y - count * .085, z], .002, '#8d8a7c', 4)
  for (let i = 0; i < count; i++) {
    const pack = box(g, [x + (r() - .5) * .025, y - .05 - i * .085, z + .006 + (i % 2) * .006], [.075 + r() * .02, .092, .012], face)
    pack.rotation.z = (r() - .5) * .35
    pack.rotation.y = (r() - .5) * .5
  }
}

// A shelf board with a worn lip, from x0 to x1.
export function board(g: T.Object3D, x0: number, x1: number, y: number, z: number, depth: number, color = '#5b4330') {
  box(g, [(x0 + x1) / 2, y - .012, z], [x1 - x0, .024, depth], color)
  box(g, [(x0 + x1) / 2, y - .012, z + depth / 2 + .004], [x1 - x0, .03, .008], '#8d7a58')
}
