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

// Four bays by four storeys of a public housing block, after the photograph of the estate opposite (photo guide U06): a
// white pier between every bay, a grey balcony front per storey, windows with green shutters above, washing and boxes.
function estateTile(seed: number, wall: string) {
  const r = random(seed)
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  return paint(low ? 256 : 512, (c, s) => {
    const k = s / 512, rect = (colour: string, x: number, y: number, w: number, h: number) => { c.fillStyle = colour; c.fillRect(x * k, y * k, w * k, h * k) }
    rect(wall, 0, 0, 512, 512)
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      const x = col * 128, y = row * 128
      rect('#22231f', x + 8, y + 12, 112, 64) // the open flat behind
      const shutter = pick(['#6f8a70', '#6f8a70', '#7d9480', '#4f8c8a', '#8a8d80'])
      let at = x + 10
      while (at < x + 116) {
        const w = 16 + r() * 16, kind = r(), wide = Math.min(w, x + 118 - at)
        if (kind < .28) rect(shutter, at, y + 14, wide - 2, 60)
        else if (kind < .8) {
          rect(pick(['#d9d8cc', '#c8c9bd', '#b9bcb0']), at, y + 22, wide - 2, 48)
          rect(pick(['#2b2f31', '#4d5a5e', '#76878b', '#c9b27c']), at + 3, y + 25, wide - 8, 42)
          rect('#d9d8cc', at + wide / 2 - 2, y + 22, 2, 48); rect('#d9d8cc', at, y + 45, wide - 2, 2)
        }
        at += w
      }
      // The balcony front, its top rail and the shadow under the slab.
      rect(pick(['#8f8f84', '#9a998d', '#86877d', '#a3a195']), x + 6, y + 76, 116, 40)
      rect('#d3d1c4', x + 4, y + 73, 120, 5)
      rect('rgba(20,20,18,.5)', x + 6, y + 116, 116, 8)
      rect('#c9c7ba', x + 4, y + 124, 120, 4)
      // Washing on poles and over the rail, a box cooler now and then.
      for (let n = 2 + Math.floor(r() * 9); n > 0; n--) {
        const gx = x + 10 + r() * 92, gy = y + pick([34, 56, 74]) + r() * 6, gw = 8 + r() * 18, gh = 14 + r() * 28
        rect(pick(['#e6e2d6', '#e6e2d6', '#b4423a', '#35597e', '#c9a24a', '#2c2c30', '#7fa38a']), gx, gy, gw, gh)
        // A fold down the garment and the peg at its top.
        rect('rgba(20,18,16,.25)', gx + gw * (.3 + r() * .4), gy + 2, 2, gh - 2); rect('#4a4438', gx + 2, gy - 3, 2, 5)
      }
      if (r() < .14) { const ax = x + 16 + r() * 72; rect('#b9bab2', ax, y + 58, 24, 17); rect('#5d5f5a', ax + 3, y + 62, 18, 9) }
    }
    for (let col = 0; col <= 4; col++) { rect('#dedcd0', col * 128 - 6, 0, 12, 512); rect('rgba(30,28,22,.25)', col * 128 + 6, 0, 4, 512) }
    for (let i = 0; i < 110; i++) rect('rgba(70,62,46,' + (.05 + r() * .1) + ')', r() * 512, r() * 512, 2 + r() * 6, 16 + r() * 90)
  })
}

// A sprig of small pointed leaves, clear between them, so a crown shows sky through its edge.
function leaves() {
  const map = paint(256, c => {
    const q = random(415)
    for (let i = 0; i < 520; i++) {
      const a = q() * 7, d = Math.sqrt(q()) * 118, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, tone = 46 + q() * 58 - y * .12
      c.fillStyle = 'rgb(' + Math.round(tone * .72) + ',' + Math.round(tone + 14) + ',' + Math.round(tone * .46) + ')'
      c.beginPath()
      c.ellipse(x, y, 7 + q() * 6, 2.5 + q() * 3, q() * 7, 0, Math.PI * 2)
      c.fill()
    }
  })
  return map
}

// Sprigs set around a rounded head, each facing its own way.
function crown() {
  const q = random(416), list: T.BufferGeometry[] = []
  for (let i = 0; i < (low ? 12 : 30); i++) {
    const a = q() * Math.PI * 2, up = q() * 2 - 1, out = Math.sqrt(1 - up * up) * (.5 + q() * .6)
    const g = new T.PlaneGeometry(1.5, 1.5)
    g.rotateX((q() - .5) * 1.6).rotateY(q() * 7).translate(Math.cos(a) * out * 1.3, up * 1.05, Math.sin(a) * out * 1.3)
    list.push(g)
  }
  return merge(list)
}

export function farSide(scene: T.Scene) {
  const root = new T.Group(), r = random(1982)
  root.name = 'far-side'
  const front = -38
  const trim: T.BufferGeometry[] = []
  const facade: T.BufferGeometry[][] = [[], [], []], ends: T.BufferGeometry[] = [], back: T.BufferGeometry[] = []
  // Mei Tung Estate as in the 1989 aerial: one long, continuous slab of about nine storeys with a flat roof, in three
  // lengths that step a little, cream washed. Nothing stands west of it: that end is Carpenter Road.
  let i = 0
  for (const [x0, x1, floors, back0] of [[-40, 4, 9, 0], [4, 52, 9, 2.2], [52, 100, 8, 0]] as const) {
    const top = 3 + floors * 2.75, z = front - back0
    facade[i % 3].push(slab(x0, x1, 3, top, z - 11, z, 12.8, 11))
    // The ground floor stands well back behind its columns, under a projecting slab (U23-03).
    ends.push(slab(x0, x1, 0, 3, z - 11, z - 2.8, 6.4, 6))
    trim.push(slab(x0 - .3, x1 + .3, 2.85, 3.15, z - 1, z + 1.3, 6.4, 6))
    for (let px = x0 + 1; px < x1; px += 5.4) ends.push(slab(px, px + .45, 0, 3, z - .5, z, 6.4, 6))
    for (let px = x0 + 2.7; px < x1 - 4; px += 5.4) trim.push(slab(px, px + 3.2, .2, 2.3, z - 2.8, z - 2.74, 6.4, 6))
    // Pale stair shafts at intervals, a roof parapet and the lift and tank houses on top.
    for (let bx = x0 + 9; bx < x1 - 4; bx += 19) {
      trim.push(slab(bx, bx + 2.2, 3, top + .6, z, z + .25, 6.4, 6))
      for (let y = 4.4; y < top - 1; y += 2.75) ends.push(slab(bx + .6, bx + 1.6, y, y + .9, z + .25, z + .28, 6.4, 6))
      trim.push(slab(bx - 1, bx + 3.2, top, top + 2.2, z - 7, z - 3, 6.4, 6))
    }
    trim.push(slab(x0, x1, top, top + .7, z - .25, z, 6.4, 6))
    i++
  }
  // Tung Tau Estate's taller towers behind, toward the east end.
  for (let bx = 24; bx < 110; bx += 24 + r() * 8) back.push(slab(bx, bx + 14 + r() * 6, 0, 40 + r() * 8, -92, -80, 6.4, 5.5))

  const colours = ['#d3c4a2', '#d8cbab', '#cdbd9a']
  const mats = colours.map((w, k) => {
    // A little of its own light, so the shaded face still reads pale as in the photographs.
    const map = estateTile(300 + k, w)
    return new T.MeshLambertMaterial({ map, emissive: '#ffe6c0', emissiveMap: map, emissiveIntensity: .14 })
  })
  facade.forEach((list, k) => { if (list.length) root.add(new T.Mesh(merge(list), mats[k])) })
  root.add(new T.Mesh(merge(ends), new T.MeshLambertMaterial({ color: '#55554d' })))
  root.add(new T.Mesh(merge(trim), new T.MeshLambertMaterial({ color: '#b3a88e' })))
  root.add(new T.Mesh(merge(back), new T.MeshLambertMaterial({ map: estateTile(411, '#c9b49c') })))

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
  many(crown(), new T.MeshLambertMaterial({ map: leaves(), alphaTest: .5, side: T.DoubleSide, emissive: '#1a2614' }), trees.map(([px, pz, s]) => [px, 3.6 + s * .5, pz, s]))
  // Small park shelters under the trees: four posts and a shallow tiled roof with a bench (U29-03).
  const posts: [number, number, number, number][] = [], roofs: [number, number, number, number][] = [], seats: [number, number, number, number][] = []
  for (const px of low ? [-20, 34] : [-58, -20, 9, 34, 61]) {
    for (const dx of [-1.1, 1.1]) for (const dz of [-.8, .8]) posts.push([px + dx, 1.3, -35.6 + dz, 1])
    roofs.push([px, 2.75, -35.6, 1])
    seats.push([px, .55, -35.9, 1])
  }
  many(new T.BoxGeometry(.1, 2.6, .1), iron, posts)
  many(new T.ConeGeometry(2, .65, 4).rotateY(Math.PI / 4), new T.MeshLambertMaterial({ color: '#4f7a68', flatShading: true }), roofs)
  many(new T.BoxGeometry(1.7, .09, .4), new T.MeshLambertMaterial({ color: '#8a6a48' }), seats)
  many(new T.BoxGeometry(.08, .52, .34), iron, seats.flatMap(([px, , pz]) => [-.7, .7].map((dx): [number, number, number, number] => [px + dx, .26, pz, 1])))
  // The estate's yellow globe lamps along its pavement (U06).
  const lamps: [number, number, number, number][] = Array.from({ length: low ? 8 : 16 }, (_, k) => [-90 + k * (low ? 24 : 12), 0, -30.2, 1])
  many(new T.CylinderGeometry(.06, .08, 3.6, 6).translate(0, 1.8, 0), new T.MeshLambertMaterial({ color: '#1d1f1d' }), lamps)
  many(new T.SphereGeometry(.3, 12, 8).translate(0, 3.85, 0), new T.MeshLambertMaterial({ color: '#e8a618', emissive: '#e8a618', emissiveIntensity: .55 }), lamps)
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
