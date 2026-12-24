import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, rod, random, canvasMap, drum, place } from './kit'
import { glossy } from '../../../../materials/shop-reflection'
import { artMaterial } from './art'

// Branded goods use artwork redrawn from the photos. Wrappers with no legible brand stay plain.
const cache = new Map<string, T.Material>()
export function print(ware: Ware, repeat = 1) {
  if (ware.art) return artMaterial(ware.art, repeat)
  const { name, caption, ground, ink } = ware, key = name + caption + ground + repeat
  if (!cache.has(key)) {
    const map = canvasMap(256, 160, c => {
      const r = random(ground.charCodeAt(1) * 31 + name.length + caption.length)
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

export type Ware = { name: string, caption: string, ground: string, ink: string, art?: string }
const plain = (ground: string, ink: string): Ware => ({ name: '', caption: '', ground, ink })
const brand = (art: string): Ware => ({ name: '', caption: '', ground: '#888888', ink: '#888888', art })
export const wares = {
  maling: brand('tin-maling'),
  sardine: brand('tin-sardine-red'),
  fish: brand('tin-sardine-yellow'),
  ovaltine: brand('tin-ovaltine'),
  fruit: brand('tin-fruit'),
  knorr: brand('knorr'),
  butter: brand('butter-cookies'),
  laurier: brand('laurier'),
  gum: brand('doublemint'),
  sunkist: brand('sunkist'),
  yakult: brand('yakult'),
  chocolate: brand('fruitnut'),
  soda: plain('#d8cfb4', '#8a2a1c'),
  cigarette: brand('pack-marlboro'),
  milk: plain('#e8dcc0', '#1f4e82'),
  tissue: plain('#dfe6ee', '#2a5aa0'),
  pink: plain('#e2a0b2', '#c2607a'),
  green: plain('#9ccdb4', '#4a8a70'),
  soap: plain('#e8e2d2', '#b12a1e'),
  sauce: plain('#b12a1e', '#f6e3a8'),
  snack: plain('#c8362a', '#f8e6b0'),
  candy: plain('#2b5f8f', '#f6e8c0'),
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

// A square-shouldered plastic preserve jar with a red screw lid, after P15: dried fruit packed to the shoulder
// and a narrow paper label down one front corner.
export function preserveJar(g: T.Object3D, x: number, y: number, z: number, width: number, height: number, name: string, seed: number, yaw = 0) {
  const r = random(seed * 53 + 9), holder = place(g, new T.Group(), x, y, z, yaw), body = height * .86, half = width / 2
  // Dried peel goes in as curled strips, plums as wrinkled balls. The faint emissive stops the study's self-light
  // pass from washing the dark fruit out to grey.
  const peel = name === '陳皮', count = 420
  const mix = new T.InstancedMesh(peel ? new T.CylinderGeometry(width * .14, width * .14, width * .07, 7, 1, false, 0, 4)
    : new T.IcosahedronGeometry(width * .085, 0), new T.MeshStandardMaterial({ roughness: .55, emissive: '#0c0502', side: T.DoubleSide }), count)
  const bit = new T.Object3D(), tone = new T.Color()
  const tones = peel ? ['#b8641c', '#d0822a', '#94480e', '#e09a40', '#6e3410', '#a85818'] : ['#8a3426', '#a44a30', '#6a2014', '#b86848', '#4e180c', '#c89478']
  for (let i = 0; i < count; i++) {
    bit.position.set((r() - .5) * width * .8, .012 + r() * body * .72, (r() - .5) * width * .8)
    bit.rotation.set(r() * 3, r() * 3, r() * 3)
    bit.scale.set(.7 + r() * .6, peel ? .5 + r() : .6 + r() * .4, .7 + r() * .6)
    bit.updateMatrix()
    mix.setMatrixAt(i, bit.matrix)
    mix.setColorAt(i, tone.set(tones[Math.floor(r() * 6)]))
  }
  holder.add(mix)
  // Old PET: brown-tinted, scuffed and filmed with dust.
  const film = canvasMap(256, 256, c => {
    const s = random(seed + 61)
    c.fillStyle = '#5c4434'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 3 ? '#e8dcc41c' : '#1c100840'
      c.fillRect(s() * 256, s() * 256, 1 + s() * 3, 1 + s() * s() * 26)
    }
  })
  const skin = new T.MeshPhongMaterial({ map: film, transparent: true, opacity: .34, depthWrite: false, shininess: 90, specular: 0x9a8a78, emissive: 0x2a2018 })
  // The second jar's plastic is clouded and brown with age.
  if (seed % 2) { skin.opacity = .42; skin.color.set('#b89a80') }
  film.wrapS = T.RepeatWrapping
  place(holder, new T.Mesh(new RoundedBoxGeometry(width, body, width, 4, width * .17), skin), 0, body / 2, 0)
  // Sticky dust spotted over the plastic, thickest round the foot.
  const dust = canvasMap(256, 256, c => {
    const s = random(seed + 131)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 4 ? 'rgba(24,14,6,.35)' : 'rgba(196,170,120,.12)'
      const v = s() ** .5
      c.fillRect(s() * 256, v * 256, 1 + s() * s() * 9, 1 + s() * 4)
    }
  })
  place(holder, new T.Mesh(new T.PlaneGeometry(width * .82, body * .82), new T.MeshStandardMaterial({ map: dust, transparent: true, depthWrite: false, roughness: .5 })), 0, body * .48, half + .0013)
  drum(holder, 0, body - .004, 0, half * .74, height * .05, skin, skin)
  const lid = new T.MeshStandardMaterial({ color: '#8e140e', roughness: .34 })
  drum(holder, 0, height * .89, 0, half * .84, height * .11, lid, lid)
  place(holder, new T.Mesh(new T.TorusGeometry(half * .84, .004, 6, 32), lid), 0, height * .895, 0).rotation.x = Math.PI / 2
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2
    box(holder, [Math.sin(a) * half * .845, height * .95, Math.cos(a) * half * .845], [.0025, height * .08, .0025], lid).rotation.y = a
  }
  const slip = canvasMap(96, 256, c => {
    const s = random(seed + 97)
    c.fillStyle = '#c9a050'
    c.fillRect(0, 0, 96, 256)
    c.fillStyle = '#8c1c10'
    c.fillRect(8, 8, 80, 240)
    c.fillStyle = '#e8d49a'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 54px "KaiTi","Microsoft JhengHei",serif'
    for (const [i, ch] of [...name].entries()) c.fillText(ch, 48, 62 + i * 66)
    for (let i = 0; i < 500; i++) {
      c.fillStyle = i % 3 ? '#3a241440' : '#f4e8c430'
      c.fillRect(s() * 96, s() * 256, 1 + s() * 7, 1 + s() * 3)
    }
  })
  place(holder, new T.Mesh(new T.PlaneGeometry(width * .27, height * .48), new T.MeshStandardMaterial({ map: slip, roughness: .7 })), width * .3, body * .52, half + .0015)
}

// A bottle standing on its base.
export function bottle(g: T.Object3D, x: number, y: number, z: number, tall: number, body: string, ware: Ware, cap = '#c6a53c') {
  const profile = [[0, .03], [.022, 0], [.031, 0], [.033, .025], [.0325, .58], [.0315, .63], [.027, .7], [.018, .765], [.0125, .83], [.0115, .93], [.0145, .945], [.0145, .965], [.0115, .975], [0, .975]]
  const shape = new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b * tall)), 18)
  place(g, new T.Mesh(shape, glossy({ color: body }, .25)), x, y, z)
  // As many sides as the glass, or the two surfaces cut through each other in slits.
  const band = new T.Mesh(new T.CylinderGeometry(.0338, .0338, tall * .24, 18, 1, true), print(ware, 2))
  place(g, band, x, y + tall * .34, z, x * 37)
  rod(g, [x, y + tall * .968, z], [x, y + tall * 1.022, z], .0133, cap, 18)
  // The crimped skirt of the cap and a narrow neck label.
  rod(g, [x, y + tall * .962, z], [x, y + tall * .976, z], .0146, cap, 18)
  const neck = new T.Mesh(new T.CylinderGeometry(.0122, .0126, tall * .045, 18, 1, true), glossy({ color: '#d9cfae' }, .1))
  place(g, neck, x, y + tall * .865, z)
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
