import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'

// What a refuse bin holds and what missed it: crumpled newspaper, outer vegetable leaves, eggshell and a milk tin.
let made: { news: T.Material, leaf: T.Material, shell: T.Material, tin: T.Material, label: T.Material } | undefined
function materials() {
  if (made) return made
  const news = canvasMap(256, 256, c => {
    const r = random(4411)
    c.fillStyle = '#b9b19a'; c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#2e2a22'
    for (let col = 0; col < 4; col++) for (let y = 14; y < 250; y += 6) {
      if (y % 72 < 12) { if (y % 72 < 6) c.fillRect(8 + col * 62, y, 40 + r() * 14, 7); continue }
      for (let x = 8 + col * 62; x < 60 + col * 62; x += 4 + r() * 3) c.fillRect(x, y, 2 + r() * 3, 2.5)
    }
    c.fillStyle = '#5c584c'; c.fillRect(70, 90, 108, 62)
    for (let i = 0; i < 40; i++) {
      c.fillStyle = 'rgba(120,88,30,' + r() * .25 + ')'
      c.beginPath(); c.arc(r() * 256, r() * 256, 4 + r() * 24, 0, 7); c.fill()
    }
  })
  const leaf = canvasMap(256, 256, c => {
    const r = random(4412)
    const body = c.createLinearGradient(0, 0, 0, 256)
    body.addColorStop(0, '#4c5c27'); body.addColorStop(.6, '#667536'); body.addColorStop(1, '#a3a672')
    c.fillStyle = body; c.fillRect(0, 0, 256, 256)
    const blot = (x: number, y: number, size: number, tone: string, alpha: number) => {
      const s = c.createRadialGradient(x, y, 0, x, y, size)
      s.addColorStop(0, `rgba(${tone},${alpha})`); s.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = s; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 90; i++) blot(r() * 256, r() * 256, 6 + r() * 34, r() < .5 ? '150,142,52' : '30,40,10', .15 + r() * .25)
    // Wilted and browned from the edges.
    for (let i = 0; i < 70; i++) blot(r() < .5 ? r() * 46 : 256 - r() * 46, r() * 256, 5 + r() * 22, '112,78,24', .3 + r() * .4)
    // A broad pale midrib tapering to the tip, side veins branching off it and finer ones between.
    c.fillStyle = '#b9bd88'
    c.beginPath(); c.moveTo(117, 256); c.lineTo(127, 6); c.lineTo(129, 6); c.lineTo(139, 256); c.fill()
    c.lineCap = 'round'
    for (let y = 40; y < 250; y += 24) for (const s of [-1, 1]) {
      const from = y + r() * 14, tx = 128 + s * (70 + r() * 45), ty = from - 36 - r() * 26
      c.strokeStyle = 'rgba(180,186,126,.6)'; c.lineWidth = 2.6
      c.beginPath(); c.moveTo(128, from); c.quadraticCurveTo(128 + s * 26, from - 12, tx, ty); c.stroke()
      c.strokeStyle = 'rgba(176,182,124,.3)'; c.lineWidth = 1
      for (let k = 0; k < 4; k++) {
        const t = .2 + k * .2, px = 128 + (tx - 128) * t, py = from + (ty - from) * t
        c.beginPath(); c.moveTo(px, py); c.lineTo(px + s * (8 + r() * 18), py - 16 + r() * 30); c.stroke()
      }
    }
  })
  const label = canvasMap(256, 64, c => {
    c.fillStyle = '#a8322a'; c.fillRect(0, 0, 256, 64)
    c.fillStyle = '#e9dcb4'; c.fillRect(0, 10, 256, 44)
    c.fillStyle = '#7c241c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 30px "KaiTi","Noto Serif CJK TC",serif'
    for (const x of [64, 192]) c.fillText('\u7149\u4e73', x, 33)
  })
  return made = {
    news: new T.MeshStandardMaterial({ map: news, roughness: .95, side: T.DoubleSide, flatShading: true }),
    leaf: new T.MeshStandardMaterial({ map: leaf, roughness: .6, side: T.DoubleSide }),
    shell: new T.MeshStandardMaterial({ color: '#d9c7a4', roughness: .55, side: T.DoubleSide }),
    tin: new T.MeshStandardMaterial({ color: '#a7a99f', roughness: .35, metalness: .85 }),
    label: new T.MeshStandardMaterial({ map: label, roughness: .7 }),
  }
}

// A sheet of paper crushed in the hand: a ball folded in on itself, or with `flat` a creased scrap.
function crumple(size: number, r: () => number, flat: boolean) {
  if (flat) {
    const sheet = new T.PlaneGeometry(size * 2, size * 1.5, 4, 3), p = sheet.attributes.position
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (.75 + r() * .5), p.getY(i) * (.75 + r() * .5), r() * size * .3)
    sheet.rotateX(-Math.PI / 2).computeVertexNormals()
    return sheet
  }
  const ball = new T.IcosahedronGeometry(size, 1), p = ball.attributes.position, pushed = new Map<string, number>()
  for (let i = 0; i < p.count; i++) {
    // Corners shared between faces move together, so the ball stays closed.
    const key = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(4)).join()
    const k = pushed.get(key) ?? pushed.set(key, .6 + r() * .7).get(key)!
    p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .75, p.getZ(i) * k)
  }
  ball.computeVertexNormals()
  return ball
}

// An outer leaf: pointed, cupped along the rib and curled at the tip.
function leafShape(size: number, r: () => number) {
  const leaf = new T.PlaneGeometry(1, 1, 8, 16), p = leaf.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i) + .5, wide = Math.sin(Math.min(1, v * .92 + .06) * Math.PI) * (.62 + .08 * Math.sin(v * 23 + u * 9) + .05 * Math.sin(v * 51 + u * 30))
    p.setXYZ(i, u * wide * size, (v - .5) * size * 1.6, (u * u * .7 + .18 * v * v + .025 * Math.sin(u * 17 + v * 13 + r())) * size)
  }
  leaf.rotateX(-Math.PI / 2).computeVertexNormals()
  return leaf
}

// Half an eggshell, its edge broken into points.
function shellShape(radius: number, open: number) {
  const shell = new T.SphereGeometry(radius, 18, 8, 0, Math.PI * 2, 0, open), at = shell.attributes.position
  for (let i = 8 * 19; i < at.count; i++) {
    const k = (i % 19) % 18, theta = open + .32 * Math.sin(k * 2.4) * Math.cos(k * 1.1)
    const flat = Math.hypot(at.getX(i), at.getZ(i)) || 1, out = radius * Math.sin(theta) / flat
    at.setXYZ(i, at.getX(i) * out, radius * Math.cos(theta), at.getZ(i) * out)
  }
  shell.computeVertexNormals()
  return shell
}

// An outer leaf draped over the rim towards +Z: out of the heap, over the roll and down clear of the wall.
function drapedLeaf(height: number) {
  const path = new T.CatmullRomCurve3([[.14, .036], [.172, .031], [.19, .022], [.197, .002], [.196, -.032], [.2, -.064]]
    .map(([out, up]) => new T.Vector3(0, height + up, out)))
  const leaf = new T.PlaneGeometry(1, 1, 6, 16), at = leaf.attributes.position, uv = leaf.attributes.uv
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), v = uv.getY(i), p = path.getPoint(v)
    const wide = .062 * Math.sin(Math.min(1, v * .8 + .18) * Math.PI) * (1 + .1 * Math.sin(v * 31 + u * 11))
    // The edges curl outwards, away from the bin.
    at.setXYZ(i, u * wide, p.y + .004 * Math.sin(v * 19 + u * 7) * Math.abs(u), p.z + u * u * .016)
  }
  leaf.computeVertexNormals()
  return leaf
}

// Stands on the paving at (x, z). A full bin, `height` above zero, also has a heap showing over its rim.
export function litter(g: T.Group, x: number, z: number, height: number, seed: number) {
  const r = random(seed * 13 + 5), m = materials()
  const put = (shape: T.BufferGeometry, material: T.Material, px: number, py: number, pz: number, tilt = 0) => {
    const mesh = new T.Mesh(shape, material)
    mesh.position.set(px, py, pz)
    mesh.rotation.set((r() - .5) * tilt, r() * 6.28, (r() - .5) * tilt)
    g.add(mesh)
    return mesh
  }
  if (height) {
    // A dark filling a little below the rim, then what will not fit heaped on it.
    put(new T.CircleGeometry(.165, 32).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#1c1810', roughness: .9 }), x, height - .035, z)
    const spot = (reach: number) => { const a = r() * 6.28, d = Math.sqrt(r()) * reach; return [x + Math.cos(a) * d, z + Math.sin(a) * d] as const }
    for (let i = 0; i < 9; i++) { const [a, b] = spot(.11); put(crumple(.033 + r() * .028, r, false), m.news, a, height - .012 + r() * .035, b, 3) }
    for (let i = 0; i < 16; i++) { const [a, b] = spot(.12); put(leafShape(.055 + r() * .05, r), m.leaf, a, height + .004 + r() * .045, b, 1.1) }
    for (let i = 0; i < 6; i++) { const [a, b] = spot(.1); put(shellShape(.021, 1.7), m.shell, a, height + .035 + r() * .02, b, 4) }
    const [a, b] = spot(.07), can = put(new T.CylinderGeometry(.033, .033, .08, 24, 1, true), m.label, a, height + .058, b)
    can.rotation.set(1.25, .6, .35)
    for (const end of [-.04, .04]) {
      const rim = new T.Mesh(new T.TorusGeometry(.032, .0028, 6, 24).rotateX(Math.PI / 2), m.tin)
      rim.position.y = end
      const disc = new T.Mesh(new T.CircleGeometry(.032, 24).rotateX(end > 0 ? -Math.PI / 2 : Math.PI / 2), m.tin)
      disc.position.y = end * .94
      can.add(rim, disc)
    }
    // One leaf hangs over the rim.
    const hang = new T.Mesh(drapedLeaf(height), m.leaf)
    hang.position.set(x - .02, 0, z)
    g.add(hang)
  }
  // Scraps that missed, lying flat on the paving.
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28, d = .235 + r() * .115, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d
    if (i % 3 === 0) put(leafShape(.04 + r() * .025, r), m.leaf, px, .011, pz)
    else if (i % 3 === 1) put(crumple(.018 + r() * .018, r, true), m.news, px, .011, pz)
    else put(shellShape(.013, 1.3), m.shell, px, .009, pz, 1)
  }
}
