import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { weathered } from '../../../../materials/painted'

// The ice chest's worn enamel, painted as one sheet so the wear sits where this chest takes it. The sheet
// holds the front, then the left (-X) side, then the right side, in metres; its height is the body's.
const front = .71, side = .43, foot = .06, tall = .75, wide = front + side * 2

let made: T.MeshStandardMaterial | undefined

export function chestEnamel() {
  if (made) return made
  const map = canvasMap(1024, 512, c => paint(c, false), true)
  const rough = canvasMap(1024, 512, c => paint(c, true))
  rough.colorSpace = T.NoColorSpace
  weathered(map, 'signpaint', .55)
  // Chips are rougher than the glaze and sit a little below it.
  made = new T.MeshStandardMaterial({ map, roughnessMap: rough, roughness: 1, bumpMap: rough, bumpScale: -.12,
    metalness: .08, envMapIntensity: .45 })
  return made
}

// Lay the sheet over a part of the body. `at` is the part's place in the chest.
export function chestUV(geometry: T.BufferGeometry, at: T.Vector3) {
  const p = geometry.attributes.position, n = geometry.attributes.normal, uv = geometry.attributes.uv
  const index = geometry.index, corners = index ? index.count : p.count
  // A whole triangle takes one face's strip, so none is smeared across two.
  for (let i = 0; i < corners; i += 3) {
    const three = [0, 1, 2].map(k => index ? index.getX(i + k) : i + k)
    const nx = three.reduce((sum, v) => sum + n.getX(v), 0), nz = three.reduce((sum, v) => sum + n.getZ(v), 0)
    for (const v of three) {
      const u = Math.abs(nx) > Math.abs(nz)
        ? front + (nx > 0 ? side : 0) + p.getZ(v) + at.z + side / 2
        : p.getX(v) + at.x + front / 2
      uv.setXY(v, u / wide, (p.getY(v) + at.y - foot) / tall)
    }
  }
}

// The colour sheet, or with `gloss` its roughness: the same marks from the same draws.
function paint(c: CanvasRenderingContext2D, gloss: boolean) {
  const w = c.canvas.width, h = c.canvas.height, r = random(1907)
  const X = (u: number) => u / wide * w, Y = (y: number) => (1 - (y - foot) / tall) * h
  const px = w / wide
  c.fillStyle = gloss ? '#666666' : '#d9d5bd'
  c.fillRect(0, 0, w, h)
  const blot = (u: number, y: number, size: number, color: string) => {
    c.fillStyle = color
    c.beginPath()
    const points = 11
    for (let i = 0; i < points; i++) {
      const a = i / points * Math.PI * 2, far = size * px * (.45 + r() * .75)
      c[i ? 'lineTo' : 'moveTo'](X(u) + Math.cos(a) * far, Y(y) + Math.sin(a) * far * .8)
    }
    c.fill()
  }
  // Glaze gone yellow in patches.
  const yellow = gloss ? 'rgba(130,130,130,.12)' : 'rgba(150,122,66,.07)'
  for (let i = 0; i < 70; i++) blot(r() * wide, foot + r() * tall, .02 + r() * .06, yellow)
  // Soft contact shade beneath the projecting lid and pressed steel fittings.
  if (!gloss) {
    const lip = c.createLinearGradient(0, 0, 0, .048 * px)
    lip.addColorStop(0, 'rgba(43,35,22,.48)')
    lip.addColorStop(1, 'rgba(43,35,22,0)')
    c.fillStyle = lip
    c.fillRect(0, 0, w, .048 * px)
    for (const u of [front + side / 2, front + side * 1.5]) {
      for (const y of [.29, .37, .45]) {
        const shade = c.createLinearGradient(0, Y(y - .009), 0, Y(y - .023))
        shade.addColorStop(0, 'rgba(56,40,24,.32)')
        shade.addColorStop(1, 'rgba(56,40,24,0)')
        c.fillStyle = shade
        c.fillRect(X(u - .116), Y(y - .009), .232 * px, .014 * h / tall)
      }
    }
  }
  // Dirt collects at the edges of the plates. Keep the centre of the grip area rubbed smooth.
  const contact = (u: number, y: number, width: number, height: number) => {
    c.save()
    c.shadowColor = gloss ? 'rgba(225,225,225,.6)' : 'rgba(46,31,17,.8)'
    c.shadowOffsetY = 2
    c.shadowBlur = 6
    c.fillStyle = gloss ? '#999' : '#756249'
    c.fillRect(X(u - width / 2), Y(y + height / 2), width * px, height * h / tall)
    c.restore()
  }
  for (const y of [.277, .684]) {
    contact(.039, y, .014, .046)
    contact(.091, y, .052, .03)
  }
  contact(.285, .5, .429, .309)
  for (const y of [.39, .55]) {
    const ring = c.createRadialGradient(X(.565), Y(y), 11, X(.565), Y(y), 24)
    const dirt = gloss ? '185,185,185' : '60,39,17'
    ring.addColorStop(0, `rgba(${dirt},.8)`)
    ring.addColorStop(.42, `rgba(${dirt},.24)`)
    ring.addColorStop(1, `rgba(${dirt},0)`)
    c.fillStyle = ring
    c.fillRect(X(.565) - 24, Y(y) - 24, 48, 48)
  }
  // A run of rust or dirty water, fading as it falls.
  const run = (u: number, y: number, long: number, thick: number, strength: number) => {
    const fall = c.createLinearGradient(0, Y(y), 0, Y(y - long))
    const tone = gloss ? '170,170,170' : '118,62,24'
    fall.addColorStop(0, `rgba(${tone},${strength})`)
    fall.addColorStop(1, `rgba(${tone},0)`)
    c.fillStyle = fall
    c.fillRect(X(u), Y(y), thick * px, long * h / tall)
  }
  // Glaze knocked off: a rust stain, then the dark steel inside it.
  const chip = (u: number, y: number, size: number) => {
    blot(u, y, size * 1.7, gloss ? '#a0a0a0' : 'rgba(146,82,32,.6)')
    blot(u, y, size, gloss ? '#d8d8d8' : '#4a2a18')
    blot(u, y, size * .45, gloss ? '#c0c0c0' : '#231a14')
    if (r() < .4) run(u - .002, y - size * .5, .03 + r() * .12, .003 + r() * .005, .5)
  }
  const faces = [[0, front], [front, side], [front + side, side]]
  for (const [from, across] of faces) {
    // Down the corners, where crates and knees strike it.
    for (let i = 0; i < 26; i++) {
      const inset = .028 + r() ** 2 * .03
      chip(from + (i % 2 ? across - inset : inset), foot + r() ** 1.4 * tall, .002 + r() ** 3 * .007)
    }
    // Both passes must draw the same random numbers, even for the rust tint.
    for (let i = 0; i < 46; i++) {
      const tint = `rgba(${112 + r() * 40},${58 + r() * 24},24,${.3 + r() * .4})`
      blot(from + r() * across, foot + r() ** 2.5 * .09, .006 + r() * .016, gloss ? 'rgba(200,200,200,.6)' : tint)
    }
    for (let i = 0; i < 9; i++) chip(from + .03 + r() * (across - .06), foot + .015 + r() * .05, .004 + r() * .008)
    // Condensation beneath the lid seam.
    for (let i = 0; i < 9; i++) {
      run(from + .02 + r() * (across - .04), foot + tall - .004, .05 + r() ** 2 * .3, .002 + r() * .006, .18 + r() * .25)
    }
    if (from > 0) {
      for (const dz of [-.075, .075]) {
        const u = from + across / 2 + dz
        chip(u, .639, .0035)
        run(u - .002, .639, .045 + .04 * r(), .004, .38)
      }
    }
    // Stray knocks.
    for (let i = 0; i < 7; i++) chip(from + r() * across, foot + r() * tall, .0018 + r() * .004)
  }
  // Round the door's edges.
  for (let i = 0; i < 30; i++) {
    const s = r(), edge = i % 3
    const u = edge === 0 ? .065 + s * .58 : edge === 1 ? .065 : .645
    chip(u, edge === 0 ? .18 + (r() < .7 ? 0 : .555) : .19 + s * .54, .0018 + r() * .0045)
  }
  // Below the tap, the drips have left a brown tongue.
  for (let i = 0; i < 6; i++) run(.074 + r() * .02, .111, .051, .004 + r() * .006, .6)
  // Hands: grey grime by the door handle and under both side handles.
  for (const [u, y] of [[.565, .47], [front + side / 2, .6], [front + side * 1.5, .6]]) for (let i = 0; i < 30; i++)
    blot(u + (r() - .5) * .09, y + (r() - .5) * .14, .003 + r() * .014, gloss ? 'rgba(70,70,70,.1)' : 'rgba(74,62,44,.075)')
  const scuff = random(713)
  for (let i = 0; i < 110; i++) {
    const x = X(.565 + (scuff() - .5) * .07), y = Y(.47 + (scuff() - .5) * .115)
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + 3, y + 2, x + 5 + scuff() * 9, y + scuff() * 5 - 2)
    c.lineWidth = .35 + scuff() * .6
    c.strokeStyle = gloss ? 'rgba(50,50,50,.45)' : 'rgba(102,81,52,.26)'
    c.stroke()
  }
  // Splashed grit along the bottom.
  const splash = c.createLinearGradient(0, Y(foot + .16), 0, h)
  splash.addColorStop(0, gloss ? 'rgba(190,190,190,0)' : 'rgba(58,46,30,0)')
  splash.addColorStop(1, gloss ? 'rgba(190,190,190,.7)' : 'rgba(58,46,30,.55)')
  c.fillStyle = splash
  c.fillRect(0, Y(foot + .16), w, h - Y(foot + .16))
  for (let i = 0; i < 700; i++) {
    c.fillStyle = gloss ? '#b0b0b0' : 'rgba(52,40,26,.55)'
    c.fillRect(r() * w, Y(foot + r() ** 2 * .22), 1 + r() * 2, 1 + r() * 2)
  }
}
