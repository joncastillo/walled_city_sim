import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { lump, stone } from './index'
import { stoneNosing } from './nosing'

// The foot of a stair in a doorway, not part of the road (P22): a raised mosaic landing with a grooved
// stone nosing toward the lane, a dark sill, and the next mosaic tread behind. Origin on the floor at the
// middle of the front edge; the stair climbs toward +X and its width runs along Z.
// Pass full = false for the landing alone, without the sill and the tread above it.
// 'laid' draws the tiles as hands set them and years left them: sheets out of line with each other, no two tiles
// quite square, some lost to the mortar and a patch made good with whatever came to hand.
export function stairLanding(wide = 1.05, deep = .34, rise = .09, full = true, laid = false) {
  const g = new T.Group()
  const mosaic = (cols: number, rows: number, nosing: number, seed: number) => {
    const w = nosing + cols * 24, h = rows * 24
    return canvasMap(w, h, c => {
      const r = random(seed), tones = ['#b9b4a0', '#a3a595', '#c4bca4', '#86918d', '#9d886c', '#66788c', '#4a2420', '#2b3236']
      c.fillStyle = '#57523f'; c.fillRect(0, 0, w, h)
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        c.fillStyle = tones[Math.floor(r() * (r() < .84 ? 5 : 8))]
        if (!laid) { c.fillRect(nosing + x * 24 + 2 + r(), y * 24 + 2 + r(), 20, 20); continue }
        // Each pasted sheet of tiles sits a little off from the next, and wanders along its run.
        const sheet = Math.floor(x / 9) * 7 + Math.floor(y / 9) * 3
        const at = [nosing + x * 24 + 12 + 3.2 * Math.sin(sheet * 2.3) + 1.6 * Math.sin(y * .7 + sheet) + (r() - .5) * 3,
          y * 24 + 12 + 3.2 * Math.cos(sheet * 1.7) + 1.6 * Math.sin(x * .55 + sheet) + (r() - .5) * 3]
        const lost = r() < .022 || Math.hypot(x - cols * .62, (y - rows * .3) * 1.4) < 2.6 + r() * 1.2
        const patched = Math.hypot(x - cols * .3, y - rows * .72) < 3.4 + r()
        // A gap shows the cement bed, filled out to its neighbours.
        if (lost) { c.fillStyle = r() < .5 ? '#77705d' : '#645d4b'; c.fillRect(at[0] - 13, at[1] - 13, 26, 26); continue }
        if (patched) c.fillStyle = ['#7d4436', '#8e5a44', '#6f3c30'][Math.floor(r() * 3)]
        c.save()
        c.translate(at[0], at[1])
        c.rotate((r() - .5) * (patched ? .24 : .1))
        const half = 9 + r() * 1.6
        c.beginPath()
        // A corner knocked off here and there.
        const bite = r() < .12 ? 5 + r() * 7 : 0
        c.moveTo(-half + bite, -half); c.lineTo(half, -half); c.lineTo(half, half); c.lineTo(-half, half); c.lineTo(-half, -half + bite); c.closePath()
        c.fill()
        if (r() < .06) { c.strokeStyle = '#3c3627'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-half, (r() - .5) * half); c.lineTo(half, (r() - .5) * half); c.stroke() }
        c.restore()
      }
      // Years of feet: a rubbed pale way through from the door, dirt packed along every edge, old mop streaks.
      if (laid) {
        const way = c.createLinearGradient(0, 0, 0, h)
        for (const [at, a] of [[0, .45], [.16, .14], [.3, 0], [.42, 0], [.55, -.16], [.68, 0], [.86, .18], [1, .5]]) way.addColorStop(at, a < 0 ? `rgba(196,186,158,${-a})` : `rgba(24,19,9,${a})`)
        c.fillStyle = way; c.fillRect(nosing, 0, w - nosing, h)
        const back = c.createLinearGradient(w, 0, w * .72, 0)
        back.addColorStop(0, 'rgba(22,18,8,.75)'); back.addColorStop(1, 'rgba(22,18,8,0)')
        c.fillStyle = back; c.fillRect(nosing, 0, w - nosing, h)
        // A crack run across the bed, and a cement mend with a ragged edge.
        c.strokeStyle = 'rgba(20,16,8,.8)'; c.lineWidth = 2.4; c.beginPath()
        let cy = h * .42
        c.moveTo(nosing, cy)
        for (let x = nosing; x < w; x += 14) c.lineTo(x, cy += (r() - .45) * 22)
        c.stroke()
        c.fillStyle = '#7b7462'; c.beginPath()
        for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283, far = 34 + r() * 26; c.lineTo(w * .72 + Math.cos(a) * far, h * .2 + Math.sin(a) * far * 1.4) }
        c.fill()
        for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(${r() < .5 ? '60,52,36' : '170,162,140'},.6)`; c.fillRect(w * .72 + (r() - .5) * 90, h * .2 + (r() - .5) * 120, 2, 2) }
      }
      if (nosing) {
        c.fillStyle = '#98958a'; c.fillRect(0, 0, nosing, h)
        for (const x of [8, 24, 40]) { c.fillStyle = '#2a2924'; c.fillRect(x, 0, 6, h); c.fillStyle = '#c6c3b6'; c.fillRect(x + 6, 0, 2, h) }
      }
      for (let i = 0; i < 46; i++) { const x = r() * w, y = r() * h, far = 14 + r() * 46, soft = c.createRadialGradient(x, y, 0, x, y, far); soft.addColorStop(0, 'rgba(22,18,10,.55)'); soft.addColorStop(1, 'rgba(22,18,10,0)'); c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2) }
      for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(30,24,12,${.1 + r() * .35})`; c.beginPath(); c.arc(r() * w, r() * h, .5 + r() * r() * 9, 0, 7); c.fill() }
    })
  }
  const tiled = (face: T.Texture) => new T.MeshStandardMaterial({ map: face, color: '#e6e4d8', bumpMap: face, bumpScale: 1.5, roughness: .24, metalness: .08 })
  const body = stone('#55503f', .34, 31), rows = Math.round(wide / .032)
  const tread = (x: number, y: number, d: number, nosing: number, seed: number) => {
    box(g, [x + d / 2, y / 2 - .005, 0], [d, y, wide], body)
    const top = new T.Mesh(new T.PlaneGeometry(d, wide), tiled(mosaic(Math.round((d - (nosing ? .06 : 0)) / .032), rows, nosing, seed)))
    top.rotation.x = -Math.PI / 2; top.position.set(x + d / 2, y + .001, 0)
    g.add(top)
  }
  tread(0, rise, deep, 56, 211)
  // The nosing faces the lane, -X.
  const edge = stoneNosing(wide, 57)
  edge.rotation.y = -Math.PI / 2
  edge.position.set(.002, rise + .002, 0)
  g.add(edge)
  if (laid) {
    // Grit and crumbs swept into the back and the two ends.
    const r = random(83), crumbs = new T.Group(), dirt = new T.MeshStandardMaterial({ color: '#4a4334', roughness: .75 })
    for (let i = 0; i < 220; i++) {
      const s = .003 + r() ** 3 * .013, end = i % 3, bit = lump(s, s * .7, s, 900 + i % 40, dirt)
      bit.position.set(end ? .07 + r() * (deep - .08) : deep - r() ** 2 * .07, rise, end ? (end === 1 ? 1 : -1) * (wide / 2 - r() ** 2 * .09) : (r() - .5) * wide)
      crumbs.add(bit)
    }
    crumbs.traverse(o => { o.userData.excludeFromBake = true })
    g.add(crumbs)
  }
  if (!full) return g
  // The sill, worn round, and the tread above it.
  box(g, [deep + .06, rise + .035, 0], [.12, .08, wide + .06], stone('#4c4738', .3, 33))
  rod(g, [deep + .004, rise + .07, wide / 2], [deep + .004, rise + .07, -wide / 2], .016, body, 8)
  tread(deep + .12, rise + .17, .24, 0, 97)
  return g
}
