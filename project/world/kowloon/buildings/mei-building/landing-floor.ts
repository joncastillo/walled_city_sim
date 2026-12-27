// The 1/F landing's small square tiles (P38), painted for that one floor: each tile sits a little differently, some
// are chipped, cracked, lost or patched in cement, and feet have worn a way from the doorway to the flight.
// Canvas right is the door wall (south), top is the east wall, bottom is the nosing over the stair.
import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

const PX = 1024 // per metre
export function landingTiles(wide: number, deep: number) {
  const w = Math.round(wide * PX), h = Math.round(deep * PX), step = 34
  const map = canvasMap(w, h, c => {
    const r = random(83)
    const poly = (points: [number, number][], fill: string) => {
      c.fillStyle = fill
      c.beginPath()
      points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y))
      c.fill()
    }
    // A rough round of given reach, for chips, spills and patches.
    const blot = (x: number, y: number, far: number, fill: string, ragged = .5) => {
      const n = 14, points: [number, number][] = []
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2, reach = far * (1 - ragged / 2 + r() * ragged)
        points.push([x + Math.cos(a) * reach, y + Math.sin(a) * reach * .8])
      }
      poly(points, fill)
    }
    c.fillStyle = '#454030'
    c.fillRect(0, 0, w, h)
    for (let ty = 0; ty * step < h; ty++) for (let tx = 0; tx * step < w; tx++) {
      const x = tx * step + (r() - .5) * 2, y = ty * step + (r() - .5) * 2, s = step - 3 - r() * 2
      const odd = r(), k = .84 + r() * .26
      const [red, green, blue] = odd < .025 ? [128, 108, 80] : odd < .04 ? [70, 82, 70] : [114, 112, 96]
      c.save()
      c.translate(x + step / 2, y + step / 2)
      c.rotate((r() - .5) * .05)
      c.fillStyle = `rgb(${red * k},${green * k},${blue * k})`
      c.fillRect(-s / 2, -s / 2, s, s)
      // Each bevel its own: some tiles stand proud on one side, some are trodden flat.
      const lean = r() * Math.PI * 2, proud = r() * r()
      for (const [turn, nx, ny] of [[0, 0, -1], [1, 1, 0], [2, 0, 1], [3, -1, 0]]) {
        const lit = nx * Math.cos(lean) + ny * Math.sin(lean)
        c.save()
        c.rotate(turn * Math.PI / 2)
        c.fillStyle = lit > 0 ? `rgba(225,220,196,${lit * proud * .75})` : `rgba(10,8,4,${-lit * (.15 + proud * .7)})`
        c.fillRect(-s / 2, -s / 2, s, 2 + proud * 3)
        c.restore()
      }
      c.restore()
      const lot = r()
      // A corner knocked off down to the biscuit, or a crack across.
      if (lot < .045) blot(x + (r() < .5 ? 2 : s), y + (r() < .5 ? 2 : s), 4 + r() * 9, '#5d5038')
      else if (lot < .075) {
        c.strokeStyle = 'rgba(18,14,8,.75)'
        c.lineWidth = 1.3
        c.beginPath()
        c.moveTo(x + r() * s, y)
        c.lineTo(x + r() * s, y + s * (.3 + r() * .4))
        c.lineTo(x + r() * s, y + s)
        c.stroke()
      }
    }
    // Tiles gone, the bed showing with its trowel grit: singly and in two little runs.
    const gone = (x: number, y: number) => {
      c.fillStyle = '#4a4436'
      c.fillRect(x, y, step - 2, step - 2)
      c.fillStyle = 'rgba(8,6,2,.55)'
      c.fillRect(x, y, step - 2, 5)
      for (let i = 0; i < 40; i++) {
        c.fillStyle = r() < .5 ? 'rgba(20,16,8,.6)' : 'rgba(150,138,110,.45)'
        c.fillRect(x + r() * (step - 5), y + r() * (step - 5), 1 + r() * 3, 1 + r() * 3)
      }
    }
    for (const [x, y, n] of [[5, 2, 3], [21, 13, 2], [13, 7, 1], [27, 4, 1], [2, 11, 1], [44, 1, 1]]) {
      for (let i = 0; i < n; i++) gone((x + i) * step, (y + (i > 1 ? 1 : 0)) * step)
    }
    // A square patched with cement by somebody in a hurry, proud of the tiles.
    const patchX = w * .2, patchY = h * .28
    blot(patchX + 5, patchY + 6, 66, 'rgba(8,6,2,.5)', .3)
    blot(patchX, patchY, 66, '#67645a', .3)
    for (let i = 0; i < 500; i++) {
      c.fillStyle = r() < .5 ? 'rgba(40,36,28,.4)' : 'rgba(150,145,130,.35)'
      c.fillRect(patchX + (r() - .5) * 100, patchY + (r() - .5) * 74, 2, 2)
    }
    // The way people walk: from the door (right) down to the head of the flight, scuffed pale in the middle.
    for (let i = 0; i < 900; i++) {
      const t = r(), x = w * (.82 - .62 * t) + (r() - .5) * 190, y = h * (.45 + .4 * t * t) + (r() - .5) * 170
      c.strokeStyle = `rgba(178,168,142,${.05 + r() * .16})`
      c.lineWidth = .8 + r() * 2
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x - 8 - r() * 26, y + (r() - .3) * 16)
      c.stroke()
    }
    // Dirt banked along the walls where no broom reaches, and in the corners most of all.
    for (let i = 0; i < 5200; i++) {
      const side = r(), t = r(), off = r() ** 3 * 90
      const [x, y] = side < .45 ? [t * w, off] : side < .72 ? [w - off, t * h] : [off, t * h]
      blot(x, y, 2 + r() * r() * 12, `rgba(30,24,13,${.12 + r() * .3})`, .9)
    }
    for (const [x, y] of [[0, 0], [w, 0]]) {
      const corner = c.createRadialGradient(x, y, 0, x, y, 260)
      corner.addColorStop(0, 'rgba(24,18,8,.8)')
      corner.addColorStop(1, 'rgba(24,18,8,0)')
      c.fillStyle = corner
      c.fillRect(0, 0, w, h)
    }
    // Old spills and a few flattened wrappers' worth of gum.
    for (let i = 0; i < 16; i++) {
      const x = r() * w, y = r() * h, far = 14 + r() * r() * 70
      for (let k = 0; k < 3; k++) blot(x + (r() - .5) * far, y + (r() - .5) * far, far * (.4 + r() * .6), 'rgba(28,20,8,.13)', .7)
    }
    for (let i = 0; i < 24; i++) blot(r() * w, r() * h, 5 + r() * 6, r() < .7 ? 'rgba(20,18,14,.75)' : 'rgba(170,158,136,.7)', .4)
    // Grime trodden in unevenly: broad soft clouds that dull the glaze away from the walked line.
    for (let i = 0; i < 70; i++) {
      const x = r() * w, y = r() * h, far = 60 + r() * 190
      const cloud = c.createRadialGradient(x, y, 0, x, y, far)
      cloud.addColorStop(0, `rgba(44,34,16,${.18 + r() * .28})`)
      cloud.addColorStop(1, 'rgba(44,34,16,0)')
      c.fillStyle = cloud
      c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    // The two grooves along the nosing, filled with black.
    for (const y of [h - 18, h - 36]) {
      c.fillStyle = '#1d1a12'
      c.fillRect(0, y, w, 6)
      c.fillStyle = 'rgba(214,206,180,.35)'
      c.fillRect(0, y + 6, w, 2)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.1, roughness: .6, metalness: .02 })
}
