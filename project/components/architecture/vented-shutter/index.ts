import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A closed sheet-steel door with upright ribs, a band of punched vent slots, a head rail and two painted jambs.
// Stands on y = 0, centred on x, faces +z with its back 3 mm proud of the wall plane. Nothing passes z = .05.
// Where the wall has flaking plaster the door can `stand` off it: only its jambs then reach back to the wall plane.
const RIB = .105

function skin(w: number, h: number, seed: number) {
  const W = 512, H = 1024, r = random(seed)
  const map = canvasMap(W, H, c => {
    c.fillStyle = '#939a9a'; c.fillRect(0, 0, W, H)
    // Grime lies in every hollow and the crowns are rubbed pale.
    for (let x = 0; x < w; x += RIB) {
      // The hollows are centred three quarters of the way along each rib.
      c.fillStyle = 'rgba(26,28,28,.4)'; c.fillRect((x + RIB * .62) / w * W, 0, RIB * .26 / w * W, H)
      c.fillStyle = 'rgba(226,230,228,.2)'; c.fillRect((x + RIB * .17) / w * W, 0, RIB * .16 / w * W, H)
    }
    // Old paint in long upright streaks, rubbed pale at shoulder height, black with splash at the foot.
    for (let i = 0; i < 520; i++) {
      const x = r() * W, y = r() * H, long = 30 + r() * r() * 340
      const g = c.createLinearGradient(0, y, 0, y + long), tone = i % 3 ? '52,50,44' : '214,216,208'
      g.addColorStop(0, `rgba(${tone},0)`); g.addColorStop(.3, `rgba(${tone},${.08 + r() * .2})`); g.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = g; c.fillRect(x, y, 1 + r() * r() * 9, long)
    }
    for (let i = 0; i < 70; i++) {
      const x = r() * W, y = H * (.4 + r() * .25), R = 10 + r() * 40, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, 'rgba(222,224,216,.2)'); g.addColorStop(1, 'rgba(222,224,216,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    const foot = c.createLinearGradient(0, H * .7, 0, H)
    foot.addColorStop(0, 'rgba(28,24,18,0)'); foot.addColorStop(1, 'rgba(28,24,18,.82)')
    c.fillStyle = foot; c.fillRect(0, H * .7, W, H * .3)
    for (let i = 0; i < 2600; i++) {
      const y = H - r() * r() * H
      c.fillStyle = `rgba(${i % 5 ? '30,24,16' : '112,62,30'},${.2 + r() * .5})`
      c.beginPath(); c.ellipse(r() * W, y, .5 + r() * r() * 4, .5 + r() * r() * 6, 0, 0, 7); c.fill()
    }
  })
  // The slots are cut right through: columns of short upright ones in the upper quarter.
  const holes = canvasMap(W, H, c => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, W, H)
    const px = W / w, py = H / h
    c.fillStyle = '#000'
    for (let x = .06; x < w - .05; x += RIB / 2)
      for (let y = .1; y < .5; y += .052) {
        c.beginPath(); c.roundRect((x - .006) * px, y * py, .012 * px, .036 * py, .006 * px); c.fill()
      }
  })
  holes.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, alphaMap: holes, alphaTest: .5, roughness: .52, metalness: .35 })
}

export function ventedShutter({ width = 1, height = 1.92, seed = 5, stand = 0 } = {}) {
  const g = new T.Group(), r = random(seed + 2), jamb = .062, w = width - jamb * 2, h = height - .07
  const sheet = new T.PlaneGeometry(w, h, Math.round(w / RIB * 12), 6).translate(0, h / 2 + .012, 0)
  const p = sheet.attributes.position
  for (let i = 0; i < p.count; i++) {
    const wave = T.MathUtils.smoothstep(Math.sin((p.getX(i) + w / 2) * Math.PI * 2 / RIB), -.5, .5)
    // Kicked in near the foot.
    const dent = .006 * Math.exp(-((p.getX(i) - w * .18) ** 2 + (p.getY(i) - .34) ** 2) / .012)
    p.setZ(i, .012 + .019 * wave - dent)
  }
  sheet.computeVertexNormals()
  g.add(new T.Mesh(sheet, skin(w, h, seed)))
  // The dark room seen through the slots.
  const dark = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ color: '#070706', roughness: 1 }))
  dark.position.set(0, h / 2 + .012, .005)
  g.add(dark)
  for (const s of [-1, 1]) {
    box(g, [s * (width - jamb) / 2, (height - .002) / 2, .0245 - stand / 2], [jamb, height - .002, .043 + stand], '#6d6f6a')
    box(g, [s * (w / 2 - .008), h / 2 + .012, .036], [.012, h, .012], '#4a4b46')
    for (let i = 0; i < 6; i++) rod(g, [s * (width - jamb) / 2, .14 + i * (height - .3) / 5, .046], [s * (width - jamb) / 2, .14 + i * (height - .3) / 5, .051], .008, '#55483a', 8)
  }
  box(g, [0, height - .033, .027], [w - .004, .062, .048], '#5c5e58')
  box(g, [0, .022, .03], [w - .004, .018, .022], '#3d3a32')
  // The lock: a narrow dark slot in a plate, with its pull.
  box(g, [-.03, 1.02, .0305], [.042, .19, .006], '#8b8d86')
  box(g, [-.03, 1.02, .0345], [.012, .15, .003], '#0c0c0b')
  rod(g, [-.03, .985, .036], [-.03, .985, .047], .009, '#3a3934', 10)
  // Grit caught under the sill.
  for (let i = 0; i < 26; i++) box(g, [(r() - .5) * w, .006, .03 + r() * .014], [.008 + r() * .016, .008, .008], '#2a261e')
  return g
}

// A small red sticker with its white print worn to marks.
export function redSticker() {
  const map = canvasMap(64, 128, c => {
    const r = random(31)
    c.fillStyle = '#9e1d17'; c.fillRect(0, 0, 64, 128)
    c.fillStyle = 'rgba(236,228,214,.85)'
    for (let y = 16; y < 110; y += 22) for (let i = 0; i < 7; i++) c.fillRect(16 + r() * 28, y + r() * 12, 4 + r() * 14, 3)
    c.fillStyle = 'rgba(60,40,30,.35)'
    for (let i = 0; i < 60; i++) c.fillRect(r() * 64, r() * 128, 1 + r() * 5, 1 + r() * 3)
  })
  return new T.Mesh(new T.PlaneGeometry(.05, .098), new T.MeshStandardMaterial({ map, roughness: .5 }))
}

// What is left of a pasted red paper down a door post: ragged, faded, with black brush strokes.
export function redRemains(width = .046, height = .2) {
  const map = canvasMap(128, 512, c => {
    const r = random(47)
    c.beginPath(); c.moveTo(14, 4)
    for (let y = 4; y < 500; y += 22) c.lineTo(118 - r() * (y > 300 ? 62 : 20), y)
    for (let y = 488; y > 0; y -= 22) c.lineTo(8 + r() * (y > 360 ? 46 : 16), y)
    c.fillStyle = '#7d2219'; c.fill()
    c.globalCompositeOperation = 'source-atop'
    c.strokeStyle = 'rgba(18,12,10,.8)'; c.lineCap = 'round'
    for (let i = 0; i < 26; i++) {
      const x = 30 + r() * 70, y = 30 + r() * 440
      c.lineWidth = 4 + r() * 9; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 56, y + (r() - .5) * 40); c.stroke()
    }
    for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(150,140,120,${r() * .5})`; c.fillRect(r() * 128, r() * 512, 1 + r() * 10, 1 + r() * 6) }
  })
  return new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ map, alphaTest: .4, roughness: .85 }))
}
