import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { painted } from '../../../../materials/painted'
import { roomDepth } from '../../../../materials/room-depth'
import { shadeLift } from '../../../../components/architecture/self-light'

// The house wall inside the fan cage: windows with real reveals, frames, glass and curtains, a string course and
// lining boards at the foot. Given in the cage's photo pixels; `X` and `Y` turn them into metres. The wall is at
// z = 0 and nothing here stands further out than .2 m.
type Window = { x: number, y: number, w: number, h: number, lights: number, curtain?: [number, number, string], open?: boolean, boarded?: boolean, lamp?: boolean }

export const windows: Window[] = [
  { x: -200, y: 40, w: 200, h: 340, lights: 2, curtain: [.42, .96, '#8a9c94'] },
  { x: 20, y: 40, w: 300, h: 190, lights: 3, curtain: [0, .4, '#b8928a'], lamp: true },
  { x: 362, y: 40, w: 122, h: 345, lights: 1, open: true },
  { x: 500, y: 40, w: 250, h: 345, lights: 2, curtain: [.02, .5, '#c4bba0'], lamp: true },
  { x: 770, y: 40, w: 170, h: 230, lights: 2, curtain: [.45, .97, '#7890a0'] },
  { x: 1000, y: 60, w: 176, h: 320, lights: 2, boarded: true },
]

// A dim room seen through the glass: a lit doorway or lamp, a shelf of jars and tins, clothes on a line.
function room(seed: number, lamp: boolean) {
  return canvasMap(256, 384, c => {
    const r = random(seed)
    c.fillStyle = '#121a18'; c.fillRect(0, 0, 256, 384)
    if (lamp) { const x = 60 + r() * 130, g = c.createRadialGradient(x, 90, 4, x, 90, 190); g.addColorStop(0, 'rgba(255,205,130,.75)'); g.addColorStop(.25, 'rgba(160,108,60,.4)'); g.addColorStop(1, 'rgba(60,40,24,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 384) }
    for (const y of [150 + r() * 30, 270 + r() * 30]) {
      c.fillStyle = '#4a3624'; c.fillRect(0, y, 256, 7); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(0, y + 7, 256, 14)
      for (let x = 6; x < 240; x += 18 + r() * 26) { const w = 12 + r() * 18, h = 14 + r() * 42; c.fillStyle = ['#59483a', '#3e5650', '#6a3a2c', '#7a6c52', '#2e3a48'][Math.floor(r() * 5)]; c.fillRect(x, y - h, w, h); c.fillStyle = 'rgba(255,230,190,.22)'; c.fillRect(x + 2, y - h + 2, 2, h - 4) }
    }
    for (let k = 0; k < 4; k++) { const x = r() * 220, y = 10 + r() * 40; c.fillStyle = ['rgba(150,150,138,.5)', 'rgba(84,96,120,.55)', 'rgba(130,80,70,.5)'][k % 3]; c.beginPath(); c.moveTo(x + 10, y); c.lineTo(x + 30, y); c.lineTo(x + 44, y + 60 + r() * 60); c.lineTo(x - 4, y + 60 + r() * 60); c.fill() }
  })
}

// An old painted lining board: grain showing through, paint split along it, a damp rotted foot.
function board(tone: string, seed: number) {
  const map = canvasMap(64, 512, c => {
    const r = random(seed)
    c.fillStyle = tone; c.fillRect(0, 0, 64, 512)
    for (let i = 0; i < 90; i++) { c.strokeStyle = i % 3 ? 'rgba(62,52,36,.28)' : 'rgba(240,242,224,.25)'; c.lineWidth = .5 + r() * 1.4; const x = r() * 64, y = r() * 512, len = 30 + r() * 220; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + r() * 6 - 3, y + len * .3, x + r() * 6 - 3, y + len * .7, x + r() * 8 - 4, y + len); c.stroke() }
    // Bare weathered timber where the paint has split off, mostly low down.
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? '#6c5940' : '#85745a'; const x = r() * 64, y = 512 - r() * r() * 500; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 2 + r() * 8, y + 4 + r() * 16); c.lineTo(x + r() * 4, y + 14 + r() * 50); c.lineTo(x - 1 - r() * 5, y + 8 + r() * 20); c.fill() }
    const g = c.createLinearGradient(0, 360, 0, 512); g.addColorStop(0, 'rgba(36,34,20,0)'); g.addColorStop(1, 'rgba(36,34,20,.8)'); c.fillStyle = g; c.fillRect(0, 360, 64, 152)
    for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(30,44,28,.35)'; c.beginPath(); c.arc(r() * 64, 512 - r() * r() * 130, 1 + r() * 5, 0, 7); c.fill() }
    c.fillStyle = 'rgba(20,18,12,.45)'; c.fillRect(0, 0, 2, 512); c.fillRect(62, 0, 2, 512)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: .92 })
}

// Cloth gathered into folds that deepen toward its hem.
export function drape(width: number, drop: number, depth: number, material: T.Material, seed: number) {
  const r = random(seed), g = new T.PlaneGeometry(width, drop, 28, 12), at = g.attributes.position
  const folds = Math.max(2, Math.round(width / .055)), phase = r() * 6, skew = r() * 6
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / width + .5, v = .5 - at.getY(i) / drop
    at.setZ(i, Math.sin(u * folds * Math.PI * 2 + phase + Math.sin(v * 3 + skew) * .7) * depth * (.45 + .55 * v))
    at.setX(i, at.getX(i) * (.86 + .14 * v))
    at.setY(i, at.getY(i) - v * (Math.sin(u * 9 + skew) * .5 + Math.sin(u * 23 + phase) * .25) * drop * .07)
  }
  g.computeVertexNormals()
  return new T.Mesh(g, material)
}

export function cloth(tone: string, seed: number) {
  const map = canvasMap(128, 256, c => {
    const r = random(seed)
    c.fillStyle = tone; c.fillRect(0, 0, 128, 256)
    for (let y = 8; y < 256; y += 22) for (let x = 8 + (y % 44 ? 11 : 0); x < 128; x += 22) { c.fillStyle = 'rgba(96,44,40,.35)'; for (let p = 0; p < 4; p++) { c.beginPath(); c.arc(x + Math.cos(p * 1.57) * 3, y + Math.sin(p * 1.57) * 3, 2, 0, 7); c.fill() } }
    for (let i = 0; i < 1800; i++) { c.fillStyle = i % 2 ? 'rgba(40,30,20,.18)' : 'rgba(255,250,235,.14)'; c.fillRect(r() * 128, r() * 256, 1, 1 + r() * 6) }
    const g = c.createLinearGradient(0, 150, 0, 256); g.addColorStop(0, 'rgba(70,52,32,0)'); g.addColorStop(1, 'rgba(70,52,32,.5)'); c.fillStyle = g; c.fillRect(0, 150, 128, 106)
  })
  return new T.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .14, roughness: 1, side: T.DoubleSide })
}

export function cageBack(cage: T.Group, S: number, X: (px: number) => number, Y: (py: number) => number, rusty: T.Material) {
  const r = random(4203), o = new T.Group()
  cage.add(o)
  const frame = painted('teal', '#5c9c90', .7)
  const reveal = painted('grimycream', '#7fb4a8', .8)
  const sillFinish = painted('barecement', '#9a9484', .8)
  const glass = new T.MeshStandardMaterial({ color: '#8fb0b4', transparent: true, opacity: .16, roughness: .08, metalness: .6, depthWrite: false })
  const timber = ['#6e5c46', '#857258', '#5a4a38'].map(tone => painted('grimycream', tone, .6))

  windows.forEach((win, n) => {
    const x0 = X(win.x), x1 = X(win.x + win.w), top = Y(win.y), foot = Y(win.y + win.h)
    const w = x1 - x0, h = top - foot, cx = (x0 + x1) / 2, cy = (top + foot) / 2
    const map = room(4300 + n, !!win.lamp)
    const skin = new T.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: win.lamp ? .55 : .2, roughness: 1 })
    const inside = new T.Mesh(new T.PlaneGeometry(w - .004, h - .004), roomDepth(skin, .9))
    inside.position.set(cx, cy, .016); o.add(inside)
    // Reveal: jambs, head and a sill that sheds water. All stay within the opening's width.
    const J = .03
    for (const x of [x0 + J / 2, x1 - J / 2]) box(o, [x, cy, .053], [J, h - .002, .07], reveal)
    box(o, [cx, top + .019, .058], [w, .036, .08], reveal)
    box(o, [cx, foot - .021, .072], [w, .04, .108], sillFinish)
    box(o, [cx, foot - .047, .12], [w - .02, .009, .008], rusty)

    if (win.boarded) {
      // Planks nailed across, no two alike.
      for (let i = 0; i < 6; i++) {
        const tall = h / 6 - .012, plank = box(o, [cx + (r() - .5) * .016, foot + (i + .5) * h / 6, .097 + r() * .003], [w - .03, tall, .016], timber[i % 3])
        plank.rotation.z = (r() - .5) * .035
        for (const s of [-1, 1]) box(o, [cx + s * (w / 2 - .045), plank.position.y, .111], [.009, .009, .004], rusty)
      }
      return
    }
    const clear = w - J * 2, bay = clear / win.lights
    // One light: a frame of stiles and rails with a transom, hung about its left edge when it stands open.
    for (let k = 0; k < win.lights; k++) {
      const sash = new T.Group()
      sash.position.set(x0 + J + k * bay, foot, win.open ? .106 : .066); o.add(sash)
      if (win.open) sash.rotation.y = -.42
      const lw = bay - .004, S2 = .022
      for (const x of [S2 / 2, lw - S2 / 2]) box(sash, [x, h / 2, 0], [S2, h - .006, .022], frame)
      for (const [y, t] of [[.014, .022], [h - .014, .022], [h * .7, .016], [h * .36, .012]]) box(sash, [lw / 2, y, 0], [lw - S2 * 2 - .002, t, .017], frame)
      const pane = new T.Mesh(new T.PlaneGeometry(lw - S2 * 2, h - .05), glass)
      pane.position.set(lw / 2, h / 2, -.004); sash.add(pane)
    }
    if (win.open) {
      // The stay that holds the casement.
      rod(o, [x0 + J + .01, foot + .012, .095], [x0 + J + clear * .55, foot + .012, .09 + clear * .22], .004, rusty, 6)
      return
    }
    if (win.curtain) {
      const [a, b, tone] = win.curtain, width = (b - a) * clear, drop = h * (.72 + r() * .22)
      const hung = drape(width, drop, .012, cloth(tone, 4400 + n), 4500 + n)
      hung.position.set(x0 + J + a * clear + width / 2, top - .03 - drop / 2, .038); o.add(hung)
      rod(o, [x0 + J, top - .025, .038], [x1 - J, top - .025, .038], .004, rusty, 6)
    }
  })

  // The string course under the sills, and a conduit clipped below it.
  box(o, [X(490), Y(412), .03], [1160 * S, .03, .03], reveal)
  wire(o, [-205, 40, 250, 420, 640, 880, 1170].map((x, i) => [X(x), Y(432 + (i % 2) * 7), .034]), .007, '#24221e')
  for (const x of [-120, 140, 330, 540, 760, 1040]) box(o, [X(x), Y(436), .03], [.014, .05, .026], rusty)

  // Lining boards along the foot, each its own width and lean, on a nailing rail.
  const pale = ['#aab8a8', '#93a89a', '#b0ae94', '#7f968a'].map((tone, i) => board(tone, 4900 + i))
  for (const [from, to, head] of [[-205, -40, 500], [215, 715, 466], [1000, 1175, 480]]) {
    for (let x = from, i = 0; x < to - 14; i++) {
      const wide = Math.min(30 + r() * 20, to - x), tall = Y(head) - r() * .035
      const plank = box(o, [X(x + wide / 2), tall / 2 + .006, .022 + (i % 2) * .005], [wide * S - .008, tall, .014], pale[Math.floor(r() * 4)])
      plank.rotation.z = (r() - .5) * .01
      // Two rusted nail heads where it is fixed to the rail.
      for (const dx of [-.22, .22]) box(o, [plank.position.x + dx * wide * S, Y(head) * .55 + (r() - .5) * .008, .046], [.007, .007, .003], rusty)
      x += wide
    }
    box(o, [X((from + to) / 2), Y(head) * .55, .04], [(to - from) * S, .022, .008], timber[1])
  }
  shadeLift(o, .14, true)
}
