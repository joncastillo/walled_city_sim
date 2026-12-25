import * as T from 'three'
import { box, rod, wire, random } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'
import { wallShade } from '../opening-light'

// Old green paint on steel: chipped to grey primer, with rust bleeding from the chips.
function paintedSteel(seed: number) {
  const r = random(seed)
  const map = canvasMap(256, 256, c => {
    c.fillStyle = '#3a423a'; c.fillRect(0, 0, 256, 256)
    const bloom = (tone: string, count: number, most: number) => {
      for (let i = 0; i < count; i++) {
        const x = r() * 256, y = r() * 256, R = 3 + r() * most, g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, tone); g.addColorStop(1, 'rgba(90,80,50,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
    }
    bloom('rgba(34,40,28,.5)', 60, 34); bloom('rgba(120,132,108,.3)', 40, 24); bloom('rgba(128,62,22,.85)', 46, 17)
    for (let i = 0; i < 300; i++) {
      const x = r() * 256, y = r() * 256, R = .5 + r() ** 4 * 3.4
      c.fillStyle = i % 3 ? '#6a3517' : '#9a9c8e'; c.beginPath(); c.ellipse(x, y, R, R * (.5 + r()), r() * 3, 0, 7); c.fill()
    }
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(112,56,20,' + (.15 + r() * .3) + ')'; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 8 + r() * 40) }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const made = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .5, metalness: .2,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .045 })
  made.userData.grain = .45
  return made
}

// Pebbled obscure glass. The room behind is painted soft, then each pressed dome shows its own shifted piece of it.
export function pebbled(r: () => number, warm: number, lift: number) {
  const room = document.createElement('canvas'); room.width = room.height = 256
  const b = room.getContext('2d')!
  const sky = b.createLinearGradient(0, 0, 0, 256)
  sky.addColorStop(0, '#2c3a36'); sky.addColorStop(.55, '#54685f'); sky.addColorStop(1, '#27302a')
  b.fillStyle = sky; b.fillRect(0, 0, 256, 256)
  const soft = (x: number, y: number, R: number, tone: string) => {
    const g = b.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, tone); g.addColorStop(1, 'rgba(60,70,60,0)')
    b.fillStyle = g; b.fillRect(x - R, y - R, R * 2, R * 2)
  }
  // A lamp deep in the room, washing hung up to dry and the bars of a window behind it.
  soft(60 + r() * 140, 50 + r() * 100, 90 + r() * 60, 'rgba(236,196,120,' + warm + ')')
  for (let i = 0; i < 3; i++) { const x = r() * 230, y = 40 + r() * 80; b.fillStyle = ['rgba(150,160,170,.45)', 'rgba(122,60,46,.5)', 'rgba(190,184,160,.35)'][i]; b.filter = 'blur(5px)'; b.fillRect(x, y, 24 + r() * 40, 60 + r() * 110); b.filter = 'none' }
  b.filter = 'blur(3px)'; b.fillStyle = 'rgba(12,16,12,.6)'
  b.fillRect(40 + r() * 170, 0, 8, 256)
  b.fillRect(0, 70 + r() * 110, 256, 10); b.filter = 'none'
  const heights = document.createElement('canvas'); heights.width = heights.height = 256
  const h = heights.getContext('2d')!
  h.fillStyle = '#505050'; h.fillRect(0, 0, 256, 256)
  const map = canvasMap(256, 256, c => {
    c.drawImage(room, 0, 0)
    // Obscure glass turns the light behind it milky.
    c.fillStyle = 'rgba(178,190,186,.46)'; c.fillRect(0, 0, 256, 256)
    // Crinkled grain pressed into the glass: small ragged facets of uneven size, each bending its own bit of the room.
    for (let y = 0; y < 262; y += 6.4) for (let x = 0; x < 262; x += 6.4) {
      const cx = x + (r() - .5) * 6, cy = y + (r() - .5) * 6, R = 2.2 + r() * 2.8, turn = r() * 6.3
      c.beginPath()
      for (let k = 0; k < 6; k++) { const a = turn + k * 1.047, d = R * (.65 + r() * .6); c.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d) }
      c.closePath()
      const tone = r()
      c.fillStyle = tone < .3 ? 'rgba(30,40,36,.3)' : tone < .72 ? 'rgba(226,234,228,' + (.1 + r() * .3) + ')' : 'rgba(128,142,136,.22)'
      c.fill()
      if (r() < .4) { c.fillStyle = 'rgba(250,252,246,' + (.25 + r() * .45) + ')'; c.fillRect(cx - 1, cy - R * .6, 1 + r(), 1 + r()) }
      const d = h.createRadialGradient(cx, cy, 0, cx, cy, R * 1.3); d.addColorStop(0, 'rgba(244,244,244,' + (.5 + r() * .5) + ')'); d.addColorStop(1, 'rgba(80,80,80,0)'); h.fillStyle = d; h.fillRect(cx - R * 1.3, cy - R * 1.3, R * 2.6, R * 2.6)
    }
    // Soot settles along the bottom and in the corners; rain leaves pale runs.
    const low = c.createLinearGradient(0, 150, 0, 256); low.addColorStop(0, 'rgba(46,36,18,0)'); low.addColorStop(1, 'rgba(46,36,18,.78)'); c.fillStyle = low; c.fillRect(0, 150, 256, 106)
    for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256]]) { const g = c.createRadialGradient(x, y, 0, x, y, 110); g.addColorStop(0, 'rgba(26,22,12,.7)'); g.addColorStop(1, 'rgba(26,22,12,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256) }
    // Black flecks of fly dirt and soot sit in the hollows, and a film of dust greys the middle.
    for (let i = 0; i < 230; i++) { c.fillStyle = 'rgba(14,14,10,' + (.3 + r() * .6) + ')'; c.beginPath(); c.ellipse(r() * 256, r() * r() < .5 ? r() * 256 : 150 + r() * 106, .5 + r() ** 3 * 3, .5 + r() ** 3 * 2.4, r() * 3, 0, 7); c.fill() }
    for (let i = 0; i < 26; i++) { const x = r() * 256, y = r() * 160, len = 30 + r() * 110, g = c.createLinearGradient(0, y, 0, y + len); g.addColorStop(0, 'rgba(196,196,176,0)'); g.addColorStop(1, 'rgba(196,196,176,.24)'); c.fillStyle = g; c.fillRect(x, y, 1 + r() * 2.5, len) }
  })
  const relief = new T.CanvasTexture(heights)
  return new T.MeshStandardMaterial({ map, bumpMap: relief, bumpScale: 1.3, roughness: .2, metalness: .1,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lift })
}

// A steel casement with pebbled glass: one fixed light of four panes and one leaf swung out to its left.
// The fixed light is centred on x = 0; the bottom of the frame sits on y = 0.
export function frostedCasement(o: T.Object3D, { height = 1.42, open = .62, seed = 9 } = {}) {
  const r = random(seed)
  const steel = paintedSteel(seed + 1)
  const putty = new T.MeshStandardMaterial({ color: '#77725c', roughness: .92, emissive: '#77725c', emissiveIntensity: .03 })
  // Iron fittings gone brown, bright only where hands have rubbed them.
  const brassWorn = new T.MeshStandardMaterial({ map: paintedSteel(seed + 2).map, color: '#c29a68', roughness: .36, metalness: .6, emissive: '#2a1c0c', emissiveIntensity: .25 })
  const cement = new T.MeshStandardMaterial({ color: '#6d6a60', roughness: .95, emissive: '#6d6a60', emissiveIntensity: .025 })
  const glass = (warm: number, lift: number) => pebbled(r, warm, lift)
  // A pane set in its bead of old putty.
  const pane = (p: T.Object3D, x: number, y: number, w: number, h: number, mat: T.Material) => {
    box(p, [x, y, -.01], [w, h, .008], mat)
    for (const s of [-1, 1]) {
      rod(p, [x + s * (w / 2 - .004), y - h / 2 + .004, -.004], [x + s * (w / 2 - .004), y + h / 2 - .004, -.004], .0055, putty, 6)
      rod(p, [x - w / 2 + .004, y + s * (h / 2 - .004), -.004], [x + w / 2 - .004, y + s * (h / 2 - .004), -.004], .0055, putty, 6)
    }
  }
  const light = (p: T.Object3D, left: number, w: number, rows: number[], mat: () => T.Material) => {
    for (const x of [left, left + w]) box(p, [x, height / 2, 0], [.03, height + .03, .035], steel)
    for (const y of [0, ...rows, height]) box(p, [left + w / 2, y, .004], [w, .03, .035], steel)
    let low = 0
    for (const top of [...rows, height]) { pane(p, left + w / 2, (low + top) / 2, w - .02, top - low - .02, mat()); low = top }
  }
  const upper = new T.Group(); upper.position.y = .425; o.add(upper)
  for (const x of [-.15, .15]) box(upper, [x, (height - .425) / 2, 0], [.03, height - .395, .035], steel)
  for (const y of [.275, .615, height - .425]) box(upper, [0, y, .004], [.3, .03, .035], steel)
  for (const [low, top] of [[0, .275], [.275, .615], [.615, height - .425]]) pane(upper, 0, (low + top) / 2, .27, top - low - .03, glass(.75, .2))
  // The lowest light is wider than the column above it.
  const foot = new T.Group(); o.add(foot)
  pane(foot, -.09, .245, .47, .35, glass(.4, .17))
  for (const y of [.065, .425]) box(foot, [-.09, y, .006], [.5, .036, .035], steel)
  box(o, [.205, .9, -.08], [.022, .34, .01], new T.MeshBasicMaterial({ color: '#c6ccd0' }))
  box(o, [.21, .12, -.08], [.03, .16, .01], new T.MeshBasicMaterial({ color: '#8c8680' }))
  for (const x of [-.335, .155]) box(foot, [x, .22, .004], [.032, .4, .035], steel)
  box(o, [.15, .04, 0], [.03, .1, .035], steel)
  const leaf = new T.Group(); leaf.position.set(-.175, .46, .01); leaf.rotation.y = open; o.add(leaf)
  const inner = new T.Group(); inner.position.y = -.46; leaf.add(inner)
  for (const x of [-.34, 0]) box(inner, [x, (height + .46) / 2, 0], [.035, height - .46 + .04, .035], steel)
  for (const [low, top] of [[.46, .76], [.76, 1.08], [1.08, height]]) {
    box(inner, [-.17, low, .004], [.35, .032, .035], steel).rotation.z = -.16
    pane(inner, -.17, (low + top) / 2, .3, top - low - .03, glass(.2, .11))
  }
  box(inner, [-.17, height, .004], [.34, .032, .035], steel)
  box(inner, [-.012, (height + .46) / 2, .016], [.012, height - .46, .02], new T.MeshStandardMaterial({ color: '#6c6c4a', roughness: .8 }))
  // Butt hinges on the hung side, a cockspur handle and the peg stay that holds the leaf open.
  for (const y of [.58, height - .14]) {
    rod(o, [-.175, y - .045, .026], [-.175, y + .045, .026], .01, steel, 10)
    for (const e of [-.048, .048]) rod(o, [-.175, y + e - .004, .026], [-.175, y + e + .004, .026], .0125, steel, 10)
  }
  rod(inner, [-.325, .9, .01], [-.325, .9, .045], .012, brassWorn, 10)
  wire(inner, [[-.325, .9, .042], [-.322, .87, .052], [-.3, .825, .05]], .007, brassWorn)
  rod(inner, [-.29, .492, .02], [-.02, .475, .075], .005, steel, 8)
  for (const x of [-.24, -.18, -.12]) rod(inner, [x, .489 + (x + .29) * -.06, .03 + (x + .29) * .2], [x, .51 + (x + .29) * -.06, .03 + (x + .29) * .2], .0042, brassWorn, 8)
  // The long stay rod from the open leaf down across the fixed light, hooked into an eye on the frame.
  const hook = new T.Vector3(-.3, .9, .05).applyAxisAngle(new T.Vector3(0, 1, 0), open).add(new T.Vector3(-.175, 0, .01))
  wire(o, [[hook.x, hook.y, hook.z], [(hook.x + .13) / 2, .66, .13], [.13, .44, .035]], .0048, brassWorn)
  rod(o, [.13, .44, .015], [.13, .44, .04], .009, steel, 8)
  // Shade where the frame stands off the wall.
  wallShade(o, .62, height, { x: -.06, y: height / 2 + .02, z: -.018, strength: .55 })
  // The dark opening behind the leaf, with the two security bars across it.
  box(o, [-.34, height / 2 - .02, -.14], [.38, height, .02], new T.MeshStandardMaterial({ color: '#060606', roughness: 1 }))
  for (const x of [-.42, -.28]) rod(o, [x, .46, -.1], [x, height, -.1], .007, steel, 8)
  // A pane cracked and held with brown tape.
  const tape = new T.MeshStandardMaterial({ color: '#6e5830', roughness: .35, transparent: true, opacity: .5, depthWrite: false, emissive: '#140e06' })
  for (const [x, y, turn, len] of [[.03, .93, .68, .17], [-.02, .965, -.5, .08]] as const) box(upper, [x, y - .425, -.0045], [len, .034, .001], tape).rotation.z = turn
  // A cement sill with a drip lip, and the drain hole's rust run below it.
  box(o, [-.1, -.045, .012], [.62, .045, .08], cement)
  box(o, [-.1, -.074, .046], [.62, .016, .014], cement)
  box(o, [-.1, height + .05, .004], [.62, .06, .05], cement)
  // A slack telephone lead clipped down the right jamb.
  const lead = new T.MeshStandardMaterial({ color: '#4c4a42', roughness: .5, emissive: '#100f0c' })
  wire(o, [[-.2, height + .09, .03], [.02, height + .045, .045], [.175, 1.3, .03], [.19, .98, .032], [.172, .7, .03], [.188, .36, .034], [.175, .02, .04], [.2, -.12, .02]], .0055, lead)
  for (const y of [1.14, .84, .52, .18]) box(o, [.18, y, .032], [.028, .012, .012], steel)
}
