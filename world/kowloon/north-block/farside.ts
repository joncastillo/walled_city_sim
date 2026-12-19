import * as T from 'three'
import { random } from '../../../engine/objects'
import { tier } from '../../../engine/quality'

// The far side of Tung Tau Tsuen Road: a continuous row of 10 to 16 storey tenements with shops under them, seen from
// the block across the traffic (city4, study-5, blue0, moma90). It is only ever seen from 25 m or more, so the whole row
// is a few merged boxes with painted facade tiles, one instanced AC and balcony set and a few instanced blade signs.
// Draw calls: 4 facades, 3 shop fronts, 1 back row, 1 ground, 3 street pieces, 2 instanced fittings, 4 sign types. Scene fog fades it.
const low = tier === 'low'

function paint(size: number, draw: (c: CanvasRenderingContext2D, s: number) => void) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  draw(c.getContext('2d')!, size)
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}

const walls = ['#cdbf9f', '#b9b4a2', '#d2b8a6', '#a9aa94', '#c8c0b0', '#b7a690']
const greens = ['#4f7a5a', '#6b8f6c', '#a0452f', '#476d86', '#8a7a4a']
// Two-character shop names as code points (wine house, gold shop, clinic, dentist, ginseng, Kowloon, department store, Mou Kei).
const names = [[0x9152, 0x5bb6], [0x91d1, 0x92ea], [0x8a3a, 0x6240], [0x7259, 0x79d1], [0x53c2, 0x8338], [0x4e5d, 0x9f8d], [0x767e, 0x8ca8], [0x8302, 0x8a18]]

// One tile is 2 bays by 2 storeys (6.4 m by 6 m): shut and open windows, caged balconies with laundry, stains, slab edges.
export function facadeTile(seed: number, wall: string) {
  const r = random(seed)
  return paint(low ? 128 : 256, (c, s) => {
    c.fillStyle = wall
    c.fillRect(0, 0, s, s)
    for (let i = 0; i < 26; i++) {
      c.fillStyle = 'rgba(40,36,30,' + (.05 + r() * .09) + ')'
      c.fillRect(r() * s, r() * s * .4, 2 + r() * 5, s * (.2 + r() * .6))
    }
    for (let row = 0; row < 2; row++) for (let col = 0; col < 2; col++) {
      const x = col * s / 2, y = row * s / 2, w = s / 2, h = s / 2
      c.fillStyle = 'rgba(30,28,24,.5)'
      c.fillRect(x, y + h - 5, w, 5)
      const kind = r()
      if (kind < .5) {
        c.fillStyle = '#26231f'
        c.fillRect(x + w * .1, y + h * .22, w * .8, h * .64)
        c.strokeStyle = greens[Math.floor(r() * greens.length)]
        c.lineWidth = 2
        for (let k = 0; k <= 8; k++) { c.beginPath(); c.moveTo(x + w * (.1 + .1 * k), y + h * .2); c.lineTo(x + w * (.1 + .1 * k), y + h * .88); c.stroke() }
        c.strokeRect(x + w * .1, y + h * .2, w * .8, h * .68)
        for (let k = 0; k < 4; k++) { c.fillStyle = ['#e8e4da', '#c24b3a', '#3d6a8f', '#e0b84a', '#d9d9c8'][Math.floor(r() * 5)]; c.fillRect(x + w * (.16 + k * .18 + r() * .04), y + h * .3, w * .1, h * (.2 + r() * .22)) }
      } else if (kind < .85) {
        c.fillStyle = '#6f7f86'
        c.fillRect(x + w * .22, y + h * .26, w * .56, h * .5)
        c.fillStyle = r() < .4 ? '#2a2a28' : '#8da0a6'
        c.fillRect(x + w * .25, y + h * .3, w * .22, h * .42)
        c.fillStyle = r() < .5 ? '#2a2a28' : '#9fb0b3'
        c.fillRect(x + w * .53, y + h * .3, w * .22, h * .42)
        c.strokeStyle = '#d6d1c2'; c.lineWidth = 2
        c.strokeRect(x + w * .2, y + h * .24, w * .6, h * .54)
        if (r() < .5) { c.fillStyle = '#9b9588'; c.fillRect(x + w * .2, y + h * .8, w * .6, 4) }
      } else {
        c.fillStyle = 'rgba(30,26,22,.22)'
        c.fillRect(x + w * .3, y, w * .25, h)
        c.fillStyle = '#6d6a61'
        c.fillRect(x + w * .8, y, 4, h)
      }
    }
  })
}

// Shop front tile (one 3.2 m bay by 4 m): lit interior, goods, shutter half up, fascia strip. Drawn bright so it reads under the fog.
export function shopTile(seed: number) {
  const r = random(seed)
  return paint(low ? 128 : 256, (c, s) => {
    c.fillStyle = '#2b2824'
    c.fillRect(0, 0, s, s)
    const lights = ['#ffe2a8', '#f4f0d0', '#ffd08a', '#e8f3e0']
    const grd = c.createLinearGradient(0, s * .3, 0, s)
    grd.addColorStop(0, lights[Math.floor(r() * 4)]); grd.addColorStop(1, '#8a6a44')
    c.fillStyle = grd
    c.fillRect(s * .06, s * .3, s * .88, s * .62)
    for (let i = 0; i < 24; i++) { c.fillStyle = ['#c0392b', '#2f6aa3', '#e0b030', '#3f8a54', '#eee', '#8a5a9a'][Math.floor(r() * 6)]; c.fillRect(s * (.08 + r() * .8), s * (.34 + r() * .5), s * (.04 + r() * .06), s * (.03 + r() * .08)) }
    c.fillStyle = 'rgba(20,18,16,.8)'
    c.fillRect(s * .06, s * .3, s * .88, s * .06 + r() * s * .12)
    c.fillStyle = '#74786f'
    c.fillRect(0, s * .92, s, s * .08)
    c.fillStyle = ['#a8281e', '#e8e0c8', '#e0b030', '#1f4f86'][Math.floor(r() * 4)]
    c.fillRect(s * .04, s * .06, s * .92, s * .18)
    c.fillStyle = 'rgba(0,0,0,.55)'
    for (let k = 0; k < 5; k++) c.fillRect(s * (.1 + k * .17), s * .1, s * .09, s * .1)
  })
}

function signTile(face: 'red' | 'white' | 'yellow' | 'neon', seed: number) {
  const r = random(seed)
  return paint(128, (c, s) => {
    const base = { red: '#b3261e', white: '#ece7d6', yellow: '#e2b02a', neon: '#1c4f90' }[face]
    const ink = { red: '#f4e7a0', white: '#1d1a17', yellow: '#2b1610', neon: '#ffe4a0' }[face]
    c.fillStyle = base
    c.fillRect(0, 0, s, s)
    c.fillStyle = ink
    c.font = 'bold ' + s * .3 + 'px sans-serif'
    c.textAlign = 'center'
    for (let k = 0; k < 4; k++) { const n = names[Math.floor(r() * names.length)]; c.fillText(String.fromCodePoint(n[r() < .5 ? 0 : 1]), s / 2, s * (.24 + k * .24)) }
    c.strokeStyle = ink; c.lineWidth = 4
    c.strokeRect(4, 4, s - 8, s - 8)
  })
}

// A box with UVs in metres, so a facade tile repeats once every tile of the given size.
export function slab(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tw: number, th: number) {
  const g = new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0)
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const side = Math.abs(n.getX(i)) > .5, u = side ? p.getZ(i) : p.getX(i)
    uv.setXY(i, u / tw, n.getY(i) !== 0 ? p.getZ(i) / th : p.getY(i) / th)
  }
  return g
}

export function merge(list: T.BufferGeometry[]) {
  const flat = list.map(g => g.index ? g.toNonIndexed() : g)
  let count = 0
  for (const g of flat) count += g.attributes.position.count
  const out = new T.BufferGeometry()
  for (const name of ['position', 'normal', 'uv']) {
    const size = name === 'uv' ? 2 : 3, a = new Float32Array(count * size); let o = 0
    for (const g of flat) { a.set(g.attributes[name].array as Float32Array, o); o += g.attributes[name].array.length }
    out.setAttribute(name, new T.BufferAttribute(a, size))
  }
  return out
}

export function farSide(scene: T.Scene) {
  const root = new T.Group(), r = random(1989)
  root.name = 'far-side'
  const front = -30, storey = 3, shopH = 4
  const facade: T.BufferGeometry[][] = [[], [], [], []]
  const shopFronts: T.BufferGeometry[][] = [[], [], []], back: T.BufferGeometry[] = []
  const fittings: { x: number, y: number, z: number, kind: 'ac' | 'balcony' }[] = []
  const signs: { x: number, y: number, z: number, face: number, h: number }[] = []
  const step = low ? 2 : 1
  let x = -62, i = 0
  while (x < 62) {
    const w = 6.4 * (1 + Math.floor(r() * 2)) + (r() < .3 ? 3.2 : 0)
    const z0 = front - r() * 2.5, floors = 10 + Math.floor(r() * 7), top = shopH + floors * storey
    const bucket = i % 4, x1 = Math.min(x + w, 62)
    facade[bucket].push(slab(x, x1, shopH, top, z0 - 12, z0, 6.4, 6))
    shopFronts[i % 3].push(slab(x, x1, 0, shopH, z0 - 12, z0, 3.2, 4))
    if (r() < .6) facade[(bucket + 1) % 4].push(slab(x + 1, x + 2.6, top, top + 1.6 + r() * 1.5, z0 - 6, z0 - 3.5, 6.4, 6))
    for (let k = 0; k < (low ? 1 : 3); k++) if (r() < .85) signs.push({ x: x + .5 + r() * (x1 - x - 1), y: 3 + r() * (k ? 6 : 1), z: z0 + .8, face: Math.floor(r() * 4), h: 1.4 + r() * 1.8 })
    for (let f = 1; f < floors; f += step) for (let bay = 0; bay < (x1 - x) / 3.2; bay++) {
      const bx = x + (bay + .5) * 3.2, by = shopH + f * storey
      if (r() < .22) fittings.push({ x: bx + (r() - .5) * .8, y: by + 1.2, z: z0 + .35, kind: 'ac' })
      else if (r() < (low ? .1 : .16)) fittings.push({ x: bx, y: by + .1, z: z0 + .45, kind: 'balcony' })
    }
    x = x1
    i++
  }
  // A second row, taller and further off: neighbouring blocks, plain and dark. One draw.
  for (let bx = -80; bx < 80; bx += 9 + r() * 7) back.push(slab(bx, bx + 8 + r() * 5, 0, 34 + r() * 30, -62 - r() * 10, -50, 6.4, 6))

  const facadeMats = [0, 1, 2, 3].map(k => new T.MeshLambertMaterial({ map: facadeTile(300 + k, walls[k]) }))
  facade.forEach((list, k) => { if (list.length) root.add(new T.Mesh(merge(list), facadeMats[k])) })
  shopFronts.forEach((list, k) => { if (list.length) root.add(new T.Mesh(merge(list), new T.MeshBasicMaterial({ map: shopTile(77 + k * 13) }))) })
  root.add(new T.Mesh(merge(back), new T.MeshLambertMaterial({ map: facadeTile(411, '#8f8c82'), color: '#b0b4b8' })))

  // Road surface past the existing plane (it stops at z -16.4), a far pavement and a canopy line over the shops.
  const ground = new T.Mesh(new T.PlaneGeometry(300, 14), new T.MeshLambertMaterial({ color: '#3d3d3b' }))
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.04, -23.4)
  root.add(ground)
  const kerb = new T.Mesh(new T.BoxGeometry(300, .14, 2), new T.MeshLambertMaterial({ color: '#8d8a82' }))
  kerb.position.set(0, .02, -30.2)
  root.add(kerb)
  const canopy = new T.Mesh(new T.BoxGeometry(124, .1, 1.1), new T.MeshLambertMaterial({ color: '#59605a' }))
  canopy.position.set(0, shopH - .1, front + .1)
  root.add(canopy)

  const place = (kind: string, size: [number, number, number], color: string) => {
    const list = fittings.filter(f => f.kind === kind)
    const m = new T.InstancedMesh(new T.BoxGeometry(...size), new T.MeshLambertMaterial({ color }), list.length)
    const d = new T.Object3D()
    list.forEach((f, k) => { d.position.set(f.x, f.y, f.z); d.updateMatrix(); m.setMatrixAt(k, d.matrix) })
    root.add(m)
  }
  place('ac', [.8, .55, .5], '#c9c6bd')
  place('balcony', [2.4, .12, .9], '#6f6a60')
  ;(['red', 'white', 'yellow', 'neon'] as const).forEach((face, fi) => {
    const list = signs.filter(s => s.face === fi)
    const m = new T.InstancedMesh(new T.BoxGeometry(.06, 1, .7), new T.MeshBasicMaterial({ map: signTile(face, 90 + fi) }), Math.max(1, list.length))
    const d = new T.Object3D()
    list.forEach((s, k) => { d.position.set(s.x, s.y + s.h / 2, s.z); d.scale.set(1, s.h, 1); d.updateMatrix(); m.setMatrixAt(k, d.matrix) })
    m.count = list.length
    root.add(m)
  })
  scene.add(root)
  return root
}
