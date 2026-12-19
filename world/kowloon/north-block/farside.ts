import * as T from 'three'
import { random } from '../../../engine/objects'
import { tier } from '../../../engine/quality'

// The far side of Tung Tau Tsuen Road: Tung Tau Estate, Housing Authority slab blocks rebuilt through the 1980s, set back
// behind a fence and trees. The clinics and their signs were on the walled city's side, not here. Which blocks faced the
// city and their exact shapes are estimates. Only seen from 25 m or more: a few merged boxes with painted facades.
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

const greens = ['#4f7a5a', '#6b8f6c', '#a0452f', '#476d86', '#8a7a4a']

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

// Two bays by two storeys of an estate block: a slab band, a shared access or drying balcony with its parapet, plain
// windows behind and a little washing.
function estateTile(seed: number, paintColour: string) {
  const r = random(seed)
  return paint(low ? 128 : 256, (c, s) => {
    c.fillStyle = paintColour; c.fillRect(0, 0, s, s)
    for (let row = 0; row < 2; row++) {
      const y = row * s / 2
      c.fillStyle = '#4b4a45'; c.fillRect(0, y + s * .06, s, s * .27)
      for (let k = 0; k < 4; k++) {
        c.fillStyle = r() < .5 ? '#8fa0a4' : '#2e3133'
        c.fillRect(k * s / 4 + s * .05, y + s * .1, s * .13, s * .2)
        if (r() < .3) { c.fillStyle = ['#e8e4da', '#c24b3a', '#3d6a8f', '#e0b84a'][Math.floor(r() * 4)]; c.fillRect(k * s / 4 + s * (.04 + r() * .1), y + s * .2, s * .05, s * .12) }
      }
      c.fillStyle = '#d8d3c4'; c.fillRect(0, y + s * .32, s, s * .14)
      c.fillStyle = 'rgba(60,52,40,.35)'; c.fillRect(0, y + s * .455, s, s * .02)
      for (let k = 0; k <= 2; k++) { c.fillStyle = paintColour; c.fillRect(k * s / 2 - s * .02, y, s * .04, s / 2) }
    }
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(70,62,48,' + (.04 + r() * .08) + ')'; c.fillRect(r() * s, r() * s, 1 + r() * 4, s * (.05 + r() * .2)) }
  })
}

export function farSide(scene: T.Scene) {
  const root = new T.Group(), r = random(1982)
  root.name = 'far-side'
  const front = -38
  const facade: T.BufferGeometry[][] = [[], [], []], ends: T.BufferGeometry[] = [], back: T.BufferGeometry[] = []
  // Long slabs with open ground between them; a stair and lift core breaks each roofline.
  let x = -96, i = 0
  while (x < 96) {
    const w = 30 + r() * 10, floors = 14 + Math.floor(r() * 3), top = 3 + floors * 2.75, z = front - (i % 2 ? 7 : 0)
    facade[i % 3].push(slab(x, x + w, 3, top, z - 11, z, 6.4, 5.5))
    ends.push(slab(x, x + w, 0, 3, z - 11, z - .8, 6.4, 6))
    for (let px = x + 1; px < x + w; px += 5.4) ends.push(slab(px, px + .45, 0, 3, z - .5, z, 6.4, 6))
    ends.push(slab(x + w * .42, x + w * .42 + 4.5, 0, top + 3, z - 12, z - 9, 6.4, 6))
    x += w + 6 + r() * 4
    i++
  }
  for (let bx = -100; bx < 100; bx += 26 + r() * 12) back.push(slab(bx, bx + 14 + r() * 8, 0, 36 + r() * 14, -84, -72, 6.4, 5.5))

  const colours = ['#cfc6ac', '#bfc3b4', '#c9b7a4']
  const mats = colours.map((w, k) => {
    // Warmed a little of its own, so the shaded side still reads as the cream of the aerial photographs (P21).
    const map = estateTile(300 + k, w)
    return new T.MeshLambertMaterial({ map, emissive: '#ffdcae', emissiveMap: map, emissiveIntensity: .16 })
  })
  facade.forEach((list, k) => { if (list.length) root.add(new T.Mesh(merge(list), mats[k])) })
  root.add(new T.Mesh(merge(ends), new T.MeshLambertMaterial({ color: '#8f8b7c' })))
  root.add(new T.Mesh(merge(back), new T.MeshLambertMaterial({ map: estateTile(411, '#a9a89c') })))

  // Road surface past the existing plane (it stops at z -16.4), a far pavement, a railing and a row of street trees.
  const ground = new T.Mesh(new T.PlaneGeometry(300, 14), new T.MeshLambertMaterial({ color: '#3d3d3b' }))
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -.04, -23.4)
  root.add(ground)
  const pave = new T.Mesh(new T.BoxGeometry(300, .14, 9), new T.MeshLambertMaterial({ color: '#77746c' }))
  pave.position.set(0, .02, -33.8)
  root.add(pave)
  const iron = new T.MeshLambertMaterial({ color: '#3d4a42' }), d = new T.Object3D()
  const many = (geo: T.BufferGeometry, m: T.Material, at: [number, number, number, number][]) => {
    const mesh = new T.InstancedMesh(geo, m, at.length)
    at.forEach(([px, py, pz, scale], k) => { d.position.set(px, py, pz); d.scale.setScalar(scale); d.updateMatrix(); mesh.setMatrixAt(k, d.matrix) })
    root.add(mesh)
  }
  many(new T.BoxGeometry(.06, 1, .06), iron, Array.from({ length: 200 }, (_, k) => [-100 + k, .55, -31, 1]))
  for (const y of [.55, 1.05]) { const rail = new T.Mesh(new T.BoxGeometry(200, .05, .05), iron); rail.position.set(0, y, -31); root.add(rail) }
  const trees = Array.from({ length: low ? 10 : 22 }, (_, k) => [-95 + k * (low ? 19 : 8.6) + r() * 3, -33 - r() * 2, .8 + r() * .6])
  many(new T.CylinderGeometry(.14, .22, 3.2, 6), new T.MeshLambertMaterial({ color: '#4d3d2c' }), trees.map(([px, pz]) => [px, 1.6, pz, 1]))
  many(new T.IcosahedronGeometry(1.5, 1), new T.MeshLambertMaterial({ color: '#3f5a36', flatShading: true }), trees.map(([px, pz, s]) => [px, 3.5 + s * .5, pz, s]))
  // The hills north of the town, behind the estate in the aerial photographs (P20). Hazed by hand, since at this range
  // the scene's fog would erase them.
  for (const [z, base, colour, seed] of [[-150, 26, '#5d6d68', 7], [-175, 46, '#7d8d94', 19]] as const) {
    const q = random(seed), ridge = new T.Shape()
    ridge.moveTo(-320, 0)
    for (let px = -320; px <= 320; px += 20) ridge.lineTo(px, base * (.7 + q() * .5) + 6 * Math.sin(px / 47 + seed))
    ridge.lineTo(320, 0)
    const hill = new T.Mesh(new T.ShapeGeometry(ridge), new T.MeshLambertMaterial({ color: colour, fog: false }))
    hill.position.z = z
    root.add(hill)
  }
  scene.add(root)
  return root
}
