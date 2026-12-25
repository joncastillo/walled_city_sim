import { person } from '../../../../components/characters/people'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { box, rod, random, canvasMap, T, type Shop } from './kit'
import { idle } from '../../../../components/characters/people/holds'

// P61: a run of lit ground floor fronts at the south-west corner, seen across the road at night. The layout is read
// from the photograph; what stands inside each opening is inferred.
// Zoomed photo pixels (4 per source pixel) to metres: 130 to the metre, floor at pixel row 420.
const px = (x: number) => (x - 560) / 130
const py = (y: number) => (420 - y) / 130

function face(w: number, h: number, seed: number, paint: (c: CanvasRenderingContext2D, r: () => number) => void, self = 0) {
  const map = canvasMap(w, h, c => paint(c, random(seed)))
  map.anisotropy = 8
  const m = new T.MeshStandardMaterial({ map, roughness: .85 })
  if (self) { m.emissive.set('#ffffff'); m.emissiveMap = map; m.emissiveIntensity = self }
  return m
}

// Damp render: fine grain, soft blotches, runs from the top and splash and soot along the foot.
function render(seed: number, tone: string, self = 0) {
  return face(512, 512, seed, (c, s) => {
    c.fillStyle = tone; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 4200; i++) { c.fillStyle = i % 2 ? '#10181a20' : '#f4fffa18'; c.fillRect(s() * 512, s() * 512, 1 + s() * 3, 1 + s() * 3) }
    for (let i = 0; i < 70; i++) {
      const x = s() * 512, y = s() * 512, reach = 10 + s() ** 2 * 80, blot = c.createRadialGradient(x, y, 0, x, y, reach)
      blot.addColorStop(0, i % 4 ? 'rgba(24,40,40,.2)' : 'rgba(84,56,32,.22)'); blot.addColorStop(1, 'rgba(24,40,40,0)')
      c.fillStyle = blot; c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    for (let i = 0; i < 46; i++) {
      const x = s() * 512, long = 30 + s() * 230, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, 'rgba(20,30,30,.34)'); run.addColorStop(1, 'rgba(20,30,30,0)')
      c.fillStyle = run; c.fillRect(x, 0, 1 + s() * 7, long)
    }
    const splash = c.createLinearGradient(0, 400, 0, 512)
    splash.addColorStop(0, 'rgba(34,28,20,0)'); splash.addColorStop(1, 'rgba(34,28,20,.6)')
    c.fillStyle = splash; c.fillRect(0, 400, 512, 112)
    c.strokeStyle = 'rgba(16,24,24,.5)'; c.lineWidth = 1.5
    for (let i = 0; i < 4; i++) {
      let x = s() * 512, y = s() * 300
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 9; k++) c.lineTo(x += (s() - .5) * 30, y += 8 + s() * 18)
      c.stroke()
    }
  }, self)
}

const flat = (color: string, glow = 0, roughness = .8) => new T.MeshStandardMaterial({ color, roughness, emissive: color, emissiveIntensity: glow })

// A room behind an opening, from pixel column x0 to x1 and head row `head`: painted walls under a tube, shelves of
// jars, tins and boxes, and a counter or a table.
function room(g: T.Group, x0: number, x1: number, head: number, tone: string, fit: 'shelves' | 'table' | 'counter', seed: number) {
  const r = random(seed), left = px(x0), right = px(x1), wide = right - left, high = py(head), mid = (left + right) / 2, deep = .8
  const wall = render(seed, tone, .5), side = render(seed + 1, tone, .24)
  const sheet = (w: number, h: number, m: T.Material, x: number, y: number, z: number, rx = 0, ry = 0) => {
    const made = new T.Mesh(new T.PlaneGeometry(w, h), m)
    made.position.set(x, y, z); made.rotation.set(rx, ry, 0)
    g.add(made)
  }
  sheet(wide, high, wall, mid, high / 2, -deep)
  sheet(deep, high, side, left, high / 2, -deep / 2, 0, Math.PI / 2)
  sheet(deep, high, side, right, high / 2, -deep / 2, 0, -Math.PI / 2)
  sheet(wide, deep, side, mid, high, -deep / 2, Math.PI / 2)
  sheet(wide, deep, render(seed + 2, '#4c524e'), mid, .004, -deep / 2, -Math.PI / 2)
  // The tube and its two hangers.
  const tube = new T.MeshBasicMaterial({ color: '#f2fff8' })
  box(g, [mid, high - .1, -deep + .2], [wide * .66, .035, .035], tube)
  box(g, [mid, high - .07, -deep + .2], [wide * .7, .02, .07], '#5a6a66')
  const tones = ['#a8382a', '#c89a3a', '#2f6a56', '#d8d4c2', '#33506a', '#6a4028', '#8aa89a'].map(t => flat(t, .1, .45))
  const wood = flat('#4a3624', .05), glass = flat('#9ac0b0', .12, .15)
  const stock = (y: number, from: number, to: number) => {
    box(g, [(from + to) / 2, y, -deep + .09], [to - from, .022, .18], wood)
    for (let x = from + .05; x < to - .04; x += .075 + r() * .05) {
      const tall = .07 + r() * .13, z = -deep + .08 + r() * .05, kind = r()
      if (kind < .14) continue
      if (kind < .45) {
        rod(g, [x, y + .011, z], [x, y + .011 + tall, z], .032, glass, 10)
        rod(g, [x, y + .011 + tall, z], [x, y + .03 + tall, z], .024, tones[0], 10)
      } else if (kind < .72) {
        rod(g, [x, y + .011, z], [x, y + .011 + tall * .8, z], .03, tones[Math.floor(r() * tones.length)], 10)
        rod(g, [x, y + .011 + tall * .25, z], [x, y + .011 + tall * .55, z], .031, tones[3], 10)
      } else {
        const tone = tones[Math.floor(r() * tones.length)]
        box(g, [x, y + .011 + tall / 2, z], [.05 + r() * .045, tall, .09], tone).rotation.z = (r() - .5) * .12
        box(g, [x, y + .011 + tall / 2, z + .047], [.035, tall * .4, .002], tones[3])
      }
    }
  }
  if (fit === 'shelves') for (const y of [.62, 1.02, 1.42, 1.8]) stock(y, left + .04, right - .04)
  else {
    for (const y of [1.45, 1.82]) stock(y, left + .04, mid + wide * .2)
    // A wall calendar and a round clock.
    box(g, [right - wide * .18, 1.5, -deep + .012], [.22, .34, .012], tones[3])
    box(g, [right - wide * .18, 1.61, -deep + .02], [.2, .09, .004], tones[0])
    for (let i = 0; i < 20; i++) box(g, [right - wide * .18 - .07 + (i % 5) * .035, 1.52 - Math.floor(i / 5) * .045, -deep + .02], [.016, .018, .002], wood)
  }
  if (fit === 'counter') {
    box(g, [mid - wide * .1, .42, -.34], [wide * .7, .84, .3], wood)
    box(g, [mid - wide * .1, .855, -.34], [wide * .74, .035, .34], flat('#c8c2ae', .08, .3))
    for (let i = 0; i < 4; i++) rod(g, [left + .2 + i * .16, .87, -.32], [left + .2 + i * .16, 1.02, -.32], .05, glass, 12)
  }
  if (fit === 'table') {
    box(g, [mid, .7, -.42], [.56, .035, .36], wood)
    for (const s of [-1, 1]) for (const t of [-1, 1]) rod(g, [mid + s * .25, 0, -.42 + t * .15], [mid + s * .25, .7, -.42 + t * .15], .018, wood, 8)
    for (const x of [-.14, .12]) rod(g, [mid + x, .72, -.42], [mid + x, .79, -.42], .045, tones[3], 14)
    for (const x of [-.42, .42]) {
      rod(g, [mid + x, .42, -.4], [mid + x, .46, -.4], .13, wood, 16)
      for (let k = 0; k < 3; k++) rod(g, [mid + x + Math.cos(k * 2.1) * .12, 0, -.4 + Math.sin(k * 2.1) * .12], [mid + x + Math.cos(k * 2.1) * .07, .42, -.4 + Math.sin(k * 2.1) * .07], .014, wood, 6)
    }
  }
}

// Pasted bills: ragged red and white papers, each with its column of brushed characters.
const bills = () => face(1024, 640, 627, (c, s) => {
  c.fillStyle = '#aebeb6'; c.fillRect(0, 0, 1024, 640)
  for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? '#2a3a3022' : '#f0f8f030'; c.fillRect(s() * 1024, s() * 640, 2 + s() * 8, 2 + s() * 8) }
  const words = ['招租', '吉屋出租', '通告', '清拆補償', '街坊福利會', '招請女工', '光明正大', '出入平安', '收買舊電器', '跌打醫館', '停水通知', '補習英數']
  c.textAlign = 'center'; c.textBaseline = 'middle'
  const paste = (x: number, y: number, w: number, h: number, paper: string, ink: string, text: string, across: boolean) => {
    c.save(); c.translate(x + w / 2, y + h / 2); c.rotate((s() - .5) * .08)
    c.fillStyle = 'rgba(20,30,26,.3)'; c.fillRect(-w / 2 + 4, -h / 2 + 5, w, h)
    c.fillStyle = paper
    c.beginPath(); c.moveTo(-w / 2, -h / 2)
    for (const [ax, ay, bx, by] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]])
      for (let k = 1; k <= 8; k++) c.lineTo((ax + (bx - ax) * k / 8) * w / 2 + (s() - .5) * 5, (ay + (by - ay) * k / 8) * h / 2 + (s() - .5) * 5)
    c.fill()
    const chars = [...text], step = (across ? w : h) * .88 / chars.length, size = Math.min(step, (across ? h : w) * .72)
    c.fillStyle = ink; c.font = 'bold ' + size + 'px "SignBrush", KaiTi, serif'
    for (const [i, ch] of chars.entries()) c.fillText(ch, across ? (i - (chars.length - 1) / 2) * step : 0, across ? 0 : (i - (chars.length - 1) / 2) * step)
    c.restore()
  }
  paste(300, 40, 390, 150, '#e4eae0', '#1c2420', '吉屋招租', true)
  for (let i = 0; i < 22; i++) {
    const red = i % 3 > 0, w = 62 + s() * 46, h = 150 + s() * 110
    paste(20 + (i % 11) * 90 + s() * 14, (i < 11 ? 190 : 380) + s() * 30, w, Math.min(h, 640 - 420), red ? ['#a8281c', '#b83428', '#8a1c18'][i % 3] : '#dce4da', red ? '#f0d8b0' : '#7a1c14', words[i % words.length], false)
  }
  for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(174,190,182,.85)'; c.beginPath(); c.ellipse(s() * 1024, s() * 640, 2 + s() * 16, 2 + s() * 9, s() * 3, 0, 7); c.fill() }
}, .22)

export function nightFrontStudy(): Shop {
  const g = new T.Group(), r = random(61)
  const block = (x0: number, x1: number, y0: number, y1: number, z: number, m: T.Material) => {
    const made = new T.Mesh(new T.PlaneGeometry((x1 - x0) / 130, (y1 - y0) / 130), m)
    made.position.set(px((x0 + x1) / 2), py((y0 + y1) / 2), z)
    g.add(made)
    return made
  }
  // The masonry round the openings.
  block(-60, 1180, -10, 70, -.02, render(612, '#687072'))
  block(0, 390, 60, 425, 0, render(611, '#8e948e'))
  block(390, 462, 70, 425, .01, render(613, '#96cfca', .3))
  block(462, 560, 70, 90, .01, render(613, '#96cfca', .3))
  for (const [x0, x1, y] of [[606, 796, 72], [880, 1008, 95]]) block(x0, x1, 62, y, .06, render(614 + x0, '#8fb0aa', .15))
  block(880, 1040, 362, 425, .01, render(621, '#8a847a'))
  block(1036, 1048, 60, 425, 0, render(619, '#6a6a68'))
  block(1090, 1180, 60, 425, 0, render(619, '#6a6a68'))
  block(1048, 1090, 60, 110, 0, render(619, '#6a6a68'))
  block(1048, 1090, 260, 425, 0, render(619, '#6a6a68'))
  room(g, 462, 556, 90, '#a8ded4', 'table', 614)
  room(g, 606, 796, 72, '#86c6b8', 'shelves', 616)
  room(g, 880, 1008, 95, '#cdeee2', 'counter', 617)
  room(g, 1048, 1090, 110, '#8ab8b0', 'shelves', 620)
  // Columns between the openings, each with its darker arris, and painted timber door frames.
  const pier = render(615, '#8fb0aa', .18)
  for (const [x0, x1] of [[556, 606], [796, 882], [1006, 1040]]) {
    box(g, [px((x0 + x1) / 2), py(243), .04], [(x1 - x0) / 130, 363 / 130, .09], pier)
    box(g, [px(x0 + 6), py(243), .095], [12 / 130, 363 / 130, .02], render(640 + x0, '#5a5048'))
  }
  for (const [x0, x1, y0] of [[462, 556, 90], [606, 796, 72], [880, 1008, 95]]) {
    const frame = flat('#2c4a44', .1)
    for (const x of [x0 + 3, x1 - 3]) box(g, [px(x), py((y0 + 420) / 2), .03], [.05, (420 - y0) / 130, .09], frame)
    box(g, [px((x0 + x1) / 2), py(y0 + 3), .04], [(x1 - x0) / 130, .055, .1], '#c8c8b8')
    box(g, [px((x0 + x1) / 2), .025, .05], [(x1 - x0) / 130, .05, .14], '#6a665c')
  }
  // Doorway with its half drawn grille, the middle opening's folding gate pushed to one side.
  const bar = flat('#47534e', .06, .5)
  for (let x = 468; x < 520; x += 11) rod(g, [px(x), py(160), .05], [px(x), py(416), .05], .008, bar, 6)
  for (const y of [165, 260, 410]) rod(g, [px(464), py(y), .058], [px(520), py(y), .058], .01, bar, 6)
  for (let i = 0; i < 7; i++) {
    const x = 610 + i * 7
    rod(g, [px(x), py(80), .05], [px(x), py(416), .05], .007, bar, 5)
    for (let y = 100; y < 400; y += 60) rod(g, [px(x), py(y), .052], [px(x + 7), py(y + 30), .052], .004, bar, 4)
  }
  // Three small lit panes over the bills, the teal gate and its awning rail.
  for (const x of [158, 207, 256]) {
    block(x, x + 44, 128, 202, .02, face(128, 192, 622 + x, (c, s) => {
      c.fillStyle = '#dff4ea'; c.fillRect(0, 0, 128, 192)
      c.fillStyle = 'rgba(40,80,70,.45)'
      for (let i = 0; i < 4; i++) c.fillRect(8 + s() * 90, 90 + s() * 60, 10 + s() * 30, 20 + s() * 60)
      for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(30,60,50,.14)'; c.fillRect(s() * 128, s() * 192, 2 + s() * 7, 2 + s() * 7) }
    }, .6))
    for (const [dx, w, dy, h] of [[0, 3, 0, 74], [22, 2, 0, 74], [44, 3, 0, 74], [22, 46, 0, 3], [22, 46, 37, 2], [22, 46, 74, 3]])
      box(g, [px(x + dx), py(128 + dy + (h > 3 ? h / 2 : 0)), .045], [w / 130, h / 130, .03], '#4a605a')
  }
  block(18, 100, 212, 415, .02, render(626, '#1c4a50'))
  for (let x = 24; x < 100; x += 13) rod(g, [px(x), py(214), .05], [px(x), py(413), .05], .009, '#0e2a30', 8)
  for (const y of [240, 360]) box(g, [px(59), py(y), .06], [.62, .035, .02], '#0e2a30')
  rod(g, [px(100), py(212), .06], [px(170), py(212), .06], .012, '#3a3430', 6)
  rod(g, [px(168), py(212), .06], [px(168), py(415), .06], .014, '#3a3430', 6)
  box(g, [px(268), py(293), .02], [1.6, 1.22, .02], '#3c4a44')
  block(166, 370, 216, 370, .032, bills())
  block(96, 162, 240, 330, .015, render(628, '#b08a74'))
  block(120, 158, 265, 310, .025, render(629, '#a8382a'))
  // The lamp slung under the slab: an enamel hood, the lit diffuser and the cold pool it throws on the wall.
  const hood = new T.Mesh(new T.CylinderGeometry(.34, .72, .16, 24, 1, true), new T.MeshStandardMaterial({ color: '#7c8c86', roughness: .4, metalness: .4, side: T.DoubleSide }))
  hood.position.set(px(400), py(62), .16); hood.scale.z = .3
  const lens = new T.Mesh(new T.CylinderGeometry(.66, .66, .025, 24), new T.MeshBasicMaterial({ color: '#f4fff8' }))
  lens.position.set(px(400), py(73), .16); lens.scale.z = .28
  g.add(hood, lens)
  box(g, [px(400), py(46), .14], [.5, .07, .12], '#5a6660')
  for (const x of [372, 428]) rod(g, [px(x), py(20), .12], [px(x), py(55), .14], .008, '#3a4440', 5)
  const fade = canvasMap(256, 256, c => {
    const glow = c.createRadialGradient(128, 128, 8, 128, 128, 128)
    glow.addColorStop(0, '#d8fff8a0'); glow.addColorStop(.5, '#d8fff830'); glow.addColorStop(1, '#d8fff800')
    c.fillStyle = glow; c.fillRect(0, 0, 256, 256)
  })
  const spill = new T.MeshBasicMaterial({ map: fade, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .34 })
  for (const [x, y, w, h] of [[400, 150, 2.6, 2], [700, 150, 2, 1.6]]) {
    const pool = new T.Mesh(new T.PlaneGeometry(w, h), spill)
    pool.position.set(px(x), py(y), .1)
    g.add(pool)
  }
  // Stepped cornice, the small dark opening over the right hand front, drain pipes with their clips.
  for (const [x0, x1, y, t] of [[856, 1070, 50, 10], [868, 1060, 76, 7]]) box(g, [px((x0 + x1) / 2), py(y), .12], [(x1 - x0) / 130, t / 130, .12], render(650 + y, '#b8ac9c'))
  block(866, 1062, -10, 46, .02, render(650, '#b0a08c', .06))
  block(912, 950, -4, 22, .03, flat('#14100e'))
  for (const x of [20, 852, 1066]) {
    rod(g, [px(x), py(-10), .14], [px(x), py(415), .14], .035, '#4a3c34', 12)
    for (const y of [60, 200, 340]) rod(g, [px(x), py(y), .14], [px(x), py(y + 8), .14], .045, '#6a4a34', 12)
  }
  box(g, [px(560), py(64), .05], [9.6, .05, .1], '#59605c')
  // A passer-by crossing the lit doorway.
  const passer = person('barber', { top: '#27403e', bottom: '#1c2222' })
  const { model, bones } = passer
  for (const side of ['L', 'R'] as const) idle(passer, side, 14)
  bones.head.rotation.x = .12
  model.position.set(px(440), 0, .42)
  model.rotation.y = Math.PI / 2 - .3
  const under = contactShadow(.6, .4, .012)
  under.position.set(px(440), .012, .42)
  g.add(model, under)
  // Dark green creeper and junk at the right end.
  const leaf = new T.CircleGeometry(1, 7)
  const greens = ['#2c4a44', '#1c2c2a', '#3f6a50', '#5a7a66'].map(t => new T.MeshStandardMaterial({ color: t, roughness: .8, side: T.DoubleSide }))
  for (let i = 0; i < 420; i++) {
    const made = new T.Mesh(leaf, greens[i % 4]), y = r() * r() * 1.45
    made.position.set(px(1090) + (r() - .5) * (.7 - y * .25), y + .03, .18 + r() * .16)
    made.rotation.set((r() - .5) * 1.2, (r() - .5) * 1.4, r() * 6)
    made.scale.set(.016 + r() * .026, .03 + r() * .04, 1)
    g.add(made)
  }
  // Conduits, a meter box, rubble and the fence: rough timber posts footed in the rubble with two slack wires.
  rod(g, [px(20), py(120), .08], [px(300), py(92), .08], .012, '#3a3430', 6)
  rod(g, [px(20), py(120), .08], [px(20), py(420), .08], .02, '#3a3430', 8)
  box(g, [px(326), py(108), .08], [.3, .24, .1], render(660, '#6a6e62'))
  const timber = render(661, '#4a4038')
  const posts: [number, number, number][] = [[258, .02, 290], [392, -.06, 250], [497, -.1, 262], [520, .1, 250], [700, .0, 190], [936, .02, 165]]
  const heads = posts.map(([x, lean, top]) => {
    const head: [number, number, number] = [px(x) + lean, py(top), .62]
    rod(g, [px(x), 0, .62], head, .028, timber, 9)
    return head
  })
  const wire = flat('#4a4e4c')
  for (const t of [.55, .9]) for (let i = 0; i < heads.length - 1; i++) {
    const at = (k: number): [number, number, number] => [px(posts[k][0]) + posts[k][1] * t, heads[k][1] * t, .62]
    const a = at(i), b = at(i + 1), mid: [number, number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .06, .62]
    rod(g, a, mid, .004, wire, 4); rod(g, mid, b, .004, wire, 4)
  }
  box(g, [0, -.1, .3], [9.6, .2, .9], render(630, '#5a4a40'))
  const stones = ['#8a7a6a', '#4a3c34', '#9a948a', '#6a3a2c'].map(t => flat(t))
  const stone = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < 420; i++) {
    const made = new T.Mesh(stone, stones[i % 4]), big = r() * r()
    made.position.set(-4.3 + r() * 8.6, .01, .46 + r() * r() * .28)
    made.scale.set(.02 + big * .08, .012 + big * .05, .018 + big * .05)
    made.rotation.set(r() * 3, r() * 3, r() * 3)
    g.add(made)
  }
  return { group: g, footprint: { width: 9.4, depth: 1.6 }, solids: [] }
}
