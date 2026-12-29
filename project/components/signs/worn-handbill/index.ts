import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { handbill, type Handbill } from '../handbill'
import { cockle, pasteSmear, sheetShadow } from '../pasted-paper'

// A handbill that has been on a damp passage wall for months. Its outline is torn and nicked, the print is faded
// in patches, rubbed, scraped and water-marked, and the paper cockles with one corner let go. The tears stop short
// of the telephone number, which is what the bill is there for. Width and height in metres, front on +Z. The
// sheet stands 1.2 to 2.6 mm off its origin apart from the lifted corner, and the paste lies 1.7 mm behind it.

// The torn outline on a w by h canvas, clockwise from the top left.
function outline(r: () => number, w: number, h: number) {
  // How much is gone from each corner: top left, top right, bottom right, bottom left. One top corner is the worst.
  const corners = [14 + r() * 26, 14 + r() * 26, 10 + r() * 42, 10 + r() * 42]
  corners[r() < .5 ? 0 : 1] = 56 + r() * 24
  const points: [number, number][] = []
  const edge = (length: number, bite: number, at: (t: number, d: number) => [number, number]) => {
    const wander = Array.from({ length: 8 }, () => r()), where = length * (.2 + r() * .6)
    for (let t = 0; t < length; t += 4 + r() * 5) {
      const p = t / length * 7, i = Math.floor(p)
      const nick = Math.max(0, 1 - Math.abs(t - where) / 34) * bite
      let [x, y] = at(t, 2 + T.MathUtils.lerp(wander[i], wander[i + 1], p - i) * 9 + r() * 3 + nick * (.7 + r() * .3))
      const corner = corners[y < h / 2 ? (x < w / 2 ? 0 : 1) : (x < w / 2 ? 3 : 2)]
      const short = (corner - Math.min(x, w - x) - Math.min(y, h - y)) / 2
      if (short > 0) {
        x += (x < w / 2 ? 1 : -1) * (short + r() * 4)
        y += (y < h / 2 ? 1 : -1) * (short + r() * 4)
      }
      points.push([x, y])
    }
  }
  edge(w, r() * 12, (t, d) => [t, d])
  edge(h, 8 + r() * 16, (t, d) => [w - d, t])
  // No bite out of the foot: the number sits just above it.
  edge(w, 0, (t, d) => [w - t, h - d])
  edge(h, 8 + r() * 16, (t, d) => [d, h - t])
  return points
}

function age(c: CanvasRenderingContext2D, r: () => number, bill: Handbill) {
  const { width: w, height: h } = c.canvas
  // Everything that takes print away stays above the telephone number.
  const above = h * .77
  const blot = (x: number, y: number, size: number, tone: string, strength: number) => {
    const fade = c.createRadialGradient(x, y, 0, x, y, size)
    fade.addColorStop(0, 'rgba(' + tone + ',' + strength + ')')
    fade.addColorStop(.65, 'rgba(' + tone + ',' + strength * .55 + ')')
    fade.addColorStop(1, 'rgba(' + tone + ',0)')
    c.fillStyle = fade
    c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  // The ink has not faded evenly: the paper's own colour creeps back over it in patches.
  const [red, green, blue] = [1, 3, 5].map(at => parseInt(bill.paper.slice(at, at + 2), 16))
  for (let i = 0; i < 11; i++) blot(r() * w, r() * above, 40 + r() * 100, red + ',' + green + ',' + blue, .18 + r() * .34)
  // A dull film of dust and smoke, then brown and grey-green staining.
  c.fillStyle = 'rgba(132,116,84,' + (.14 + r() * .12) + ')'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 18; i++) blot(r() * w, r() * h, 20 + r() * 90, i % 3 ? '108,76,32' : '58,58,38', .1 + r() * .22)
  // Water marks: the stain is pale inside and dark where it dried at its rim.
  for (let i = 0; i < 3; i++) {
    const x = r() * w, y = h * (.35 + r() * .65), size = 40 + r() * 90, phase = r() * 6
    c.beginPath()
    for (let a = 0; a < 6.28; a += .16) {
      const d = size * (1 + .2 * Math.sin(a * 3 + phase) + .09 * Math.sin(a * 7 + phase * 2) + .05 * r())
      c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .8)
    }
    c.closePath()
    c.fillStyle = 'rgba(112,82,36,.08)'
    c.fill()
    c.strokeStyle = 'rgba(88,58,22,' + (.2 + r() * .2) + ')'
    c.lineWidth = 1.5 + r() * 2.5
    c.stroke()
  }
  for (let i = 0; i < 7; i++) {
    const x = r() * w, top = r() * h * .4, long = h * (.2 + r() * .5), run = c.createLinearGradient(0, top, 0, top + long)
    run.addColorStop(0, 'rgba(90,60,24,0)')
    run.addColorStop(.9, 'rgba(90,60,24,' + (.12 + r() * .18) + ')')
    run.addColorStop(1, 'rgba(90,60,24,0)')
    c.fillStyle = run
    c.fillRect(x, top, 3 + r() * 11, long)
  }
  const foot = c.createLinearGradient(0, h, 0, h * .66)
  foot.addColorStop(0, 'rgba(56,40,18,.36)')
  foot.addColorStop(1, 'rgba(56,40,18,0)')
  c.fillStyle = foot
  c.fillRect(0, 0, w, h)
  // Fly spots, foxing and the grit that sticks to old paste, thickest low down.
  for (let i = 0; i < 1500; i++) {
    c.fillStyle = 'rgba(48,32,14,' + r() * .5 + ')'
    c.beginPath()
    c.arc(r() * w, i % 3 ? r() * h : h - r() ** 2 * h * .4, .5 + r() ** 4 * 3.6, 0, 6.3)
    c.fill()
  }
  // Creases where the wet sheet was brushed down crooked: a dark furrow, a lit ridge and ink cracked off along it.
  c.lineCap = 'round'
  for (let i = 0; i < 6; i++) {
    let x = r() * w, y = r() * above
    const heading = r() * 6.3, path: [number, number][] = [[x, y]]
    for (let k = 0; k < 9; k++) {
      x += Math.cos(heading) * 22 + r() * 10 - 5
      y += Math.sin(heading) * 22 + r() * 10 - 5
      path.push([x, Math.min(y, above)])
    }
    for (const [shift, colour, width] of [[0, 'rgba(52,36,16,.26)', 2.2], [2.6, 'rgba(255,246,220,.3)', 1.8]] as const) {
      c.strokeStyle = colour
      c.lineWidth = width
      c.beginPath()
      for (const [px, py] of path) c.lineTo(px + shift, py + shift)
      c.stroke()
    }
    c.fillStyle = bill.paper
    for (const [px, py] of path) if (r() < .6) c.fillRect(px + r() * 6 - 3, py + r() * 6 - 3, 2 + r() * 5, 1 + r() * 3)
  }
  // Somebody has been at it with a fingernail: the face of the paper is scraped off in short strokes to pale fibre.
  for (let i = 0; i < 3; i++) {
    const x = i % 2 ? r() * w * .2 : w * (.78 + r() * .22), y = h * (.15 + r() * .55), lean = r() * 1.2 - .6
    for (let k = 0; k < 46; k++) {
      c.strokeStyle = k % 4 ? 'rgba(226,216,190,' + (.35 + r() * .5) + ')' : 'rgba(96,76,46,.4)'
      c.lineWidth = 1 + r() * 4
      const px = x + r() * 46 - 23, py = y + r() * 54 - 27, long = 6 + r() * 24
      c.beginPath()
      c.moveTo(px, py)
      c.lineTo(px + Math.sin(lean) * long, py + Math.cos(lean) * long)
      c.stroke()
    }
  }
}

// Keep the same grid as the paper so layOver raises the shadow over earlier bills too.
// A loose edge casts a wider, paler shadow than the parts pressed into the paste.
function contactShadow(sheet: T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>) {
  const geometry = sheet.geometry.clone()
  const { position: at, uv } = geometry.attributes
  const { width, height } = geometry.parameters
  const colours = new T.BufferAttribute(new Float32Array(at.count * 4), 4)
  for (let i = 0; i < at.count; i++) {
    const lift = at.getZ(i)
    // Shift the torn outline in UV space so the two grids stay aligned over steep creases.
    at.setZ(i, lift - .00025)
    uv.setXY(i, Math.max(0, uv.getX(i) - lift * .36 / width), Math.min(1, uv.getY(i) + lift * .65 / height))
    colours.setXYZW(i, 0, 0, 0, .48 / (1 + 160 * lift))
  }
  geometry.setAttribute('color', colours)
  const shade = new T.Mesh(geometry, new T.MeshBasicMaterial({
    map: sheet.material.map, vertexColors: true, transparent: true, depthWrite: false,
  }))
  shade.raycast = () => {}
  sheet.add(shade)
}

export function wornHandbill(width: number, height: number, seed: number, bill: Handbill,
  // Which corner has let go: -1 or 1 across, then up.
  corner?: [-1 | 1, -1 | 1], layered = false) {
  const r = random(seed * 7919 + 13)
  r(); r()
  const w = 512, h = Math.round(w * height / width)
  const map = canvasMap(w, h, c => {
    const edge = outline(r, w, h)
    const trace = () => {
      c.beginPath()
      for (const [x, y] of edge) c.lineTo(x, y)
      c.closePath()
    }
    c.save()
    trace()
    c.clip()
    c.fillStyle = bill.paper
    c.fillRect(0, 0, w, h)
    handbill(c, bill)
    age(c, r, bill)
    // The pale core of the paper shows all round where it has torn, with loose fibres.
    trace()
    c.strokeStyle = 'rgba(232,222,194,.6)'
    c.lineWidth = 7
    c.stroke()
    c.lineWidth = 1.2
    for (const [x, y] of edge) {
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + Math.sign(w / 2 - x) * r() * 11, y + Math.sign(h / 2 - y) * r() * 11)
      c.stroke()
    }
    // Small holes where the paper came away with the grit under it, clear of the number.
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000'
    for (let i = 0; i < 3; i++) {
      const x = 20 + r() * (w - 40), y = h * (.05 + r() * .7), size = 3 + r() * 7
      c.beginPath()
      for (let a = 0; a < 6.28; a += .7) c.lineTo(x + Math.cos(a) * size * (.4 + r()), y + Math.sin(a) * size * (.4 + r()))
      c.fill()
    }
    c.restore()
  })

  const [across, up] = corner ?? [r() < .5 ? -1 : 1, r() < .6 ? -1 : 1]
  const phase = r() * 6
  const geometry = new T.PlaneGeometry(width, height, 18, 26), at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / width, v = at.getY(i) / height
    const curl = Math.max(0, u * across + v * up - .5) / .5
    at.setZ(i, .0012 + .00045 * (1 + Math.sin(u * 19 + v * 8 + phase)) + .00025 * (1 + Math.sin(v * 31 - u * 13 + phase))
      + curl * curl * .011)
  }
  geometry.computeVertexNormals()
  const sheet = new T.Mesh(geometry, new T.MeshStandardMaterial({ map, roughness: .84,
    bumpMap: cockle(Math.round(256 * height / width), seed), bumpScale: .9, alphaTest: .48, side: T.DoubleSide }))
  if (layered) contactShadow(sheet)
  else sheetShadow(sheet, width, height, .0002)
  pasteSmear(sheet, width, height, seed)
  return sheet
}
