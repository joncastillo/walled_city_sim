import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'

// A glazed cigarette cabinet for a shop counter, after cutout goods-2 (P15): a painted frame, an advertising header
// over two sliding panes, six glass shelves of mixed packs, and the scribbled board it stands on. Brands are invented.
// Stands on y = 0, centred, facing -z.

const W = .46, H = .57, D = .095, HEAD = .115, ROWS = 6, PITCH = H / ROWS
const PACK = { w: .041, h: .066, d: .019 }

function texture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d')!)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8
  return map
}
const serif = '"PMingLiU", "Noto Serif TC", serif'
function write(g: CanvasRenderingContext2D, text: string, x: number, y: number, font: string, colour: string, wide?: number) {
  g.fillStyle = colour; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText(text, x, y, wide)
}
function blotch(g: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number, size: number, tone = '58,40,20', strength = .1) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${tone},${r() * strength})`
    g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * r() * size, 1 + r() * r() * size, r() * 3, 0, 7); g.fill()
  }
}

// [name, English, paper, ink, second colour, layout]
const BRANDS = [
  ['\u{91d1}\u{9f8d}', 'GOLD DRAGON', '#9a1f18', '#f0d488', '#d9ae4a', 0], ['\u{6d77}\u{7063}', 'HARBOUR', '#ece9de', '#1d3f70', '#1d3f70', 1],
  ['\u{677e}\u{9db4}', 'PINE CRANE', '#1f5f45', '#f1ead2', '#f1ead2', 2], ['\u{597d}\u{904b}', 'LUCKY', '#ece6d6', '#a01c14', '#a01c14', 3],
  ['\u{9280}\u{661f}', 'SILVER STAR', '#bfc2c4', '#1d2352', '#e9eaea', 4], ['\u{8c6a}\u{83ef}', 'GRAND', '#c29a45', '#3c2408', '#7c150e', 1],
  ['\u{85cd}\u{5929}', 'BLUE SKY', '#24518f', '#f4f2ea', '#e2e6ee', 3], ['\u{767d}\u{8cb4}', 'MENTHOL', '#eef0e8', '#1c6b50', '#2f8a66', 0],
] as const
const COLS = 4, TILE = 128, TALL = 208
let atlasMap: T.CanvasTexture | undefined
function atlas() {
  return atlasMap ??= texture(TILE * COLS, TALL * 2, g => {
    const r = random(1502)
    BRANDS.forEach(([name, english, paper, ink, second, layout], i) => {
      g.save(); g.translate(i % COLS * TILE, Math.floor(i / COLS) * TALL)
      g.beginPath(); g.rect(0, 0, TILE, TALL); g.clip()
      g.fillStyle = paper; g.fillRect(0, 0, TILE, TALL)
      g.fillStyle = second
      if (layout === 0) { g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 0); g.lineTo(128, 62); g.quadraticCurveTo(64, 96, 0, 62); g.fill(); write(g, name, 64, 34, `700 38px ${serif}`, paper) }
      if (layout === 1) { g.fillRect(0, 24, TILE, 8); g.fillRect(0, 150, TILE, 26); g.beginPath(); g.arc(64, 70, 24, 0, 7); g.fill(); write(g, name.slice(0, 1), 64, 71, `700 30px ${serif}`, paper) }
      if (layout === 2) { g.fillRect(12, 16, 104, 4); g.fillRect(12, 188, 104, 4); for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(64 + (k - 3) * 11, 56 - (k % 2) * 10, 16, 4, (k - 3) * .25, 0, 7); g.fill() } }
      if (layout === 3) { g.beginPath(); g.moveTo(0, 118); g.lineTo(64, 72); g.lineTo(128, 118); g.lineTo(128, 0); g.lineTo(0, 0); g.fill(); write(g, '\u{2605}', 64, 40, '40px serif', paper) }
      if (layout === 4) { for (let k = 0; k < 9; k++) g.fillRect(0, 8 + k * 9, TILE, 2 + k * .4); write(g, '\u{2726}', 64, 68, '54px serif', ink) }
      write(g, name, 64, layout === 0 ? 120 : 112, `700 40px ${serif}`, ink, 112)
      write(g, english, 64, 146, '700 15px Arial, sans-serif', layout === 1 ? ink : ink, 112)
      write(g, '20 FILTER CIGARETTES', 64, 165, '9px Arial, sans-serif', layout === 1 ? paper : ink, 108)
      // Cellophane: a pale crease down one side and the tear tape under the lid.
      g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(18, 0, 7, TALL); g.fillStyle = 'rgba(255,255,255,.09)'; g.fillRect(30, 0, 18, TALL)
      g.fillStyle = 'rgba(214,170,60,.8)'; g.fillRect(0, 44, TILE, 2)
      g.strokeStyle = 'rgba(40,28,14,.45)'; g.lineWidth = 3; g.strokeRect(1, 1, TILE - 2, TALL - 2)
      blotch(g, r, TILE, TALL, 40, 9, '96,66,26', .12)
      g.restore()
    })
  })
}
// Keep the lid tape running around the sides. Inset the print to limit atlas bleed.
function pack(brand: number) {
  const g = new T.BoxGeometry(PACK.w, PACK.h, PACK.d), uv = g.getAttribute('uv')
  const col = brand % COLS, row = 1 - Math.floor(brand / COLS)
  for (let k = 0; k < uv.count; k++) {
    const face = Math.floor(k / 4)
    let u = uv.getX(k), v = uv.getY(k)
    if (face < 2 || face === 4) u = .025 + u * .055
    if (face === 2 || face === 3) {
      u = .05 + u * .9
      v = (face === 2 ? .94 : .025) + v * .035
    }
    uv.setXY(k, (col + .015 + u * .97) / COLS, (row + .01 + v * .98) / 2)
  }
  return g
}
function header() {
  return texture(1024, 256, g => {
    const r = random(1503)
    g.fillStyle = '#e6e0cc'; g.fillRect(0, 0, 1024, 256)
    write(g, '\u{65b0}\u{4e0a}\u{5e02}', 150, 44, `700 44px ${serif}`, '#a3170f')
    write(g, '\u{6de1}\u{4e00}\u{9ede}\u{ff0c}\u{9806}\u{4e00}\u{9ede}', 150, 106, `700 36px ${serif}`, '#1d3050', 280)
    write(g, '\u{5404}\u{570b}\u{9999}\u{7159}\u{3000}\u{6279}\u{767c}\u{96f6}\u{552e}', 150, 172, `30px ${serif}`, '#2c241a', 280)
    // The picture panel: a junk under sail at dusk.
    const sky = g.createLinearGradient(0, 0, 0, 236)
    sky.addColorStop(0, '#3a6aa8'); sky.addColorStop(.6, '#e8b071'); sky.addColorStop(.7, '#35577c'); sky.addColorStop(1, '#182c46')
    g.fillStyle = sky; g.fillRect(312, 8, 440, 228)
    g.fillStyle = '#f7e3a0'; g.beginPath(); g.arc(670, 100, 30, 0, 7); g.fill()
    g.fillStyle = '#9c2416'
    for (const [x, top, wide] of [[470, 34, 70], [552, 62, 58], [414, 86, 42]]) {
      g.beginPath(); g.moveTo(x, top); g.quadraticCurveTo(x + wide, top + 34, x + wide * .7, 164); g.lineTo(x - 8, 164); g.closePath(); g.fill()
      g.strokeStyle = 'rgba(30,8,4,.6)'; g.lineWidth = 3
      for (let y = top + 24; y < 160; y += 22) { g.beginPath(); g.moveTo(x - 6, y + 4); g.lineTo(x + wide * .72, y - 6); g.stroke() }
    }
    g.fillStyle = '#1c130c'; g.beginPath(); g.moveTo(372, 166); g.lineTo(620, 162); g.lineTo(590, 196); g.lineTo(410, 196); g.closePath(); g.fill()
    g.fillStyle = 'rgba(240,210,160,.55)'
    for (let i = 0; i < 90; i++) g.fillRect(316 + r() * 420, 174 + r() * 56, 4 + r() * 22, 2)
    write(g, 'HARBOUR', 884, 92, '900 58px Arial, sans-serif', '#1d3f70', 236)
    write(g, 'L I G H T S', 884, 140, '24px Arial, sans-serif', '#1d3f70')
    write(g, '\u{6d77}\u{7063}', 884, 196, `700 52px ${serif}`, '#a3170f')
    g.fillStyle = '#8f1d17'; g.fillRect(0, 240, 1024, 16)
    // Sun fade from one side, foxing and the tape that holds a corner.
    const fade = g.createLinearGradient(0, 0, 1024, 0)
    fade.addColorStop(0, 'rgba(236,226,196,0)'); fade.addColorStop(1, 'rgba(236,222,180,.3)')
    g.fillStyle = fade; g.fillRect(0, 0, 1024, 256)
    blotch(g, r, 1024, 256, 420, 14, '104,70,26', .14)
    g.fillStyle = 'rgba(196,164,96,.6)'; g.save(); g.translate(8, 6); g.rotate(-.6); g.fillRect(-30, 0, 80, 22); g.restore()
  })
}
// Painted frame: cream enamel gone brown at the handled edges, chipped to the wood.
function enamel() {
  return texture(256, 256, g => {
    const r = random(1504)
    g.fillStyle = '#dcdbd2'; g.fillRect(0, 0, 256, 256)
    blotch(g, r, 256, 256, 500, 16, '92,76,50', .1)
    for (let i = 0; i < 50; i++) {
      const x = r() * 256, y = r() * 256
      g.fillStyle = r() < .5 ? '#755232ad' : '#917e6190'
      for (let k = 0; k < 5; k++) g.fillRect(x + r() * 3, y + r() * 1.5, r() * 2, r())
    }
  })
}
// The board under the cabinet, where the shop notes telephone numbers and debts.
function scrawl() {
  return texture(1024, 512, g => {
    const r = random(1505)
    g.fillStyle = '#b3a489'; g.fillRect(0, 0, 1024, 512)
    blotch(g, r, 1024, 512, 900, 30, '52,34,16', .16)
    const notes = ['3-827419', '\u{9673}\u{751f} 27.5', '\u{963f}\u{5a46} \u{6b20}12\u{5143}', '0-614302', '\u{706b}\u{6c34} 3-5528', '\u{6b63}\u{6b63}\u{6b63}', '\u{5f37}\u{8a18} 7-331', '$46.8', '\u{5165}\u{8ca8} \u{521d}\u{4e09}', '3-366508']
    for (let i = 0; i < 34; i++) {
      g.save(); g.translate(90 + (i % 5) * 205 + (r() - .5) * 90, 40 + Math.floor(i / 5) * 66 + (r() - .5) * 30); g.rotate((r() - .5) * .3)
      write(g, notes[i % notes.length], 0, 0, `${20 + r() * 18}px "Noto Sans TC", sans-serif`, r() < .75 ? `rgba(20,18,30,${.3 + r() * .45})` : 'rgba(130,24,18,.7)')
      g.restore()
    }
    g.fillStyle = 'rgba(40,24,10,.45)'; g.fillRect(0, 470, 1024, 42)
  })
}
function smear(seed: number, pullU: number) {
  return texture(256, 640, g => {
    const r = random(seed)
    const dust = g.createLinearGradient(0, 590, 0, 640)
    dust.addColorStop(0, 'rgba(199,219,211,.09)')
    dust.addColorStop(1, 'rgba(172,151,113,.23)')
    g.fillStyle = dust
    g.fillRect(0, 0, 256, 640)
    blotch(g, r, 256, 640, 60, 13, '235,232,220', .07)
    // Narrow streaks left by a cloth, fading out before the bottom rail.
    for (let i = 0; i < 70; i++) {
      const x = r() * 256
      g.strokeStyle = `rgba(223,230,218,${r() * .055})`
      g.lineWidth = .5 + r() ** 3 * 6
      g.beginPath()
      g.moveTo(x, r() * 260)
      g.quadraticCurveTo(x - 35, 360, x - 16, 420 + r() * 210)
      g.stroke()
    }
    // Short, broken wipe marks around the actual finger grip.
    for (let i = 0; i < 48; i++) {
      const start = r() * Math.PI * 2
      g.strokeStyle = `rgba(238,233,212,${r() * .12})`
      g.beginPath()
      g.arc(pullU * 256, 320, 12 + r() * 29, start, start + r() * 1.5)
      g.stroke()
    }
    for (let i = 0; i < 450; i++) {
      g.fillStyle = `rgba(126,107,76,${r() * .4})`
      g.fillRect(r() * 256, 640 - r() ** 3 * 37, 1 + r(), 1)
    }
  })
}

const opening = W - .036
const box = (w: number, h: number, d: number, x: number, y: number, z: number) =>
  new T.BoxGeometry(w, h, d).translate(x, y, z)

// Sample the enamel at a consistent scale across the rails and uprights.
function timber(w: number, h: number, d: number, x: number, y: number, z: number) {
  const g = new RoundedBoxGeometry(w, h, d, 1, .0015).translate(x, y, z)
  const { position, normal, uv } = g.attributes
  for (let i = 0; i < uv.count; i++) {
    const u = Math.abs(normal.getX(i)) > .7 ? position.getZ(i) + x : position.getX(i)
    const v = Math.abs(normal.getY(i)) > .7 ? position.getZ(i) + y : position.getY(i)
    uv.setXY(i, u / .29, v / .29)
  }
  return g
}

function stock(stand: number, r: () => number) {
  const packs: T.BufferGeometry[] = []
  const pitch = (opening - .008) / 9
  for (let row = 0; row < ROWS; row++) {
    const y = stand + .0163 + row * PITCH
    let brand = Math.floor(r() * BRANDS.length), run = 0
    const first = row % 2 === 0 ? Math.floor(r() * 7) : -4
    for (let i = 0; i < 9; i++) {
      if (run-- <= 0) {
        brand = (brand + 1 + Math.floor(r() * (BRANDS.length - 1))) % BRANDS.length
        run = 1 + Math.floor(r() * 3)
      }
      // Reserve three full columns under each pair of horizontal packs.
      const support = i >= first && i < first + 3
      if (!support && r() < .07) continue
      const x = (i - 4) * pitch + (r() - .5) * .0015
      for (const z of [-.014, .013]) {
        packs.push(pack(brand).rotateY((r() - .5) * .14).translate(x, y + PACK.h / 2, z + (r() - .5) * .004))
      }
    }
    if (first < 0) continue
    const spare = Math.floor(r() * BRANDS.length)
    for (const side of [-1, 1]) {
      const x = (first - 3) * pitch + side * (PACK.h + .002) / 2
      packs.push(pack(spare).rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(x, y + PACK.h + PACK.d / 2 + .0003, 0))
    }
  }
  return mergeGeometries(packs)!
}

export function cigaretteCabinet({ stand = .2, seed = 9 }: { stand?: number, seed?: number } = {}) {
  const r = random(seed), group = new T.Group()
  const printed = (map: T.Texture, roughness = .45) => new T.MeshStandardMaterial({ map, roughness, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 })
  const finish = enamel()
  finish.wrapS = finish.wrapT = T.RepeatWrapping
  const paint = new T.MeshStandardMaterial({ map: finish, bumpMap: finish, bumpScale: .0004, roughness: .42 })
  const inside = new T.MeshStandardMaterial({ color: '#2b2016', roughness: .8 })
  const metal = new T.MeshStandardMaterial({ color: '#a9a79c', roughness: .3, metalness: .85 })
  const add = (geometry: T.BufferGeometry, material: T.Material | T.Material[], x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  const top = stand + H
  const height = H + HEAD - .0006
  const centre = stand + (H + HEAD) / 2
  const frame = [
    timber(W - .02, stand - .021, D - .01, 0, (stand - .02) / 2, .005),
    timber(W + .025, .02, D + .02, 0, stand - .01, -.004),
    timber(opening - .0006, .0157, D, 0, stand + .00815, 0),
    timber(opening - .0006, .014, D, 0, top + .007, 0),
    timber(W + .016, .018, D + .014, 0, top + HEAD + .009, -.004),
  ]
  for (const side of [-1, 1]) frame.push(timber(.018, height, D, side * (W / 2 - .009), centre, 0))
  add(mergeGeometries(frame)!, paint)
  add(new T.PlaneGeometry(W - .028, stand - .028).rotateY(Math.PI), printed(scrawl(), .8), 0, (stand - .02) / 2, -.038)
  add(box(opening - .001, H - .017, .008, 0, stand + H / 2 + .008, D / 2 - .004), inside)
  const panel = new T.PlaneGeometry(opening - .002, HEAD - .016).rotateY(Math.PI)
  add(panel, printed(header(), .5), 0, top + (HEAD + .014) / 2, -.0435)

  const edge = new T.MeshStandardMaterial({ color: '#90b5a5', roughness: .19, metalness: .15 })
  const glass = new T.MeshStandardMaterial({ color: '#cee1d9', transparent: true, opacity: .16, roughness: .15, depthWrite: false })
  const shelves: T.BufferGeometry[] = [], edges: T.BufferGeometry[] = []
  for (let row = 1; row < ROWS; row++) {
    const y = stand + .016 + row * PITCH - .00225
    shelves.push(box(opening - .001, .0045, .065, 0, y, .0055))
    edges.push(box(opening - .001, .0045, .003, 0, y, -.0288))
  }
  add(mergeGeometries(shelves)!, glass).castShadow = false
  add(mergeGeometries(edges)!, edge)
  add(stock(stand, r), printed(atlas(), .34))

  // Two channels, each wide enough for the glass and its meeting stile.
  const width = opening - .001
  const bottom = stand + .025, upper = top - .008
  const mid = (bottom + upper) / 2
  const metals: T.BufferGeometry[] = []
  for (const [y, direction] of [[stand + .0164, 1], [top - .0004, -1]]) {
    metals.push(box(width, .003, .016, 0, y + direction * .0015, -.0395))
    for (const z of [-.0465, -.0395, -.0325]) {
      metals.push(box(width, .004, .0018, 0, y + direction * .0053, z))
    }
  }
  const half = width / 2 + .012
  for (const side of [-1, 1]) {
    const x = side * (width - half) / 2, z = -.0395 + side * .0035
    const pull = side * .042
    const pane = new T.MeshStandardMaterial({
      map: smear(seed + 1506 + side, .5 - (pull - x) / half), transparent: true, roughness: .13, depthWrite: false,
    })
    const sheet = new T.PlaneGeometry(half, upper - bottom).rotateY(Math.PI)
    add(sheet, pane, x, mid, z).castShadow = false
    metals.push(box(.003, upper - bottom, .0035, x - side * (half / 2 + .0018), mid, z))
    // Turned pull with a narrow neck and a rolled lip, clear of the other pane.
    const profile = [[0, 0], [.009, 0], [.01, .001], [.009, .002], [.005, .003],
      [.005, .006], [.008, .007], [.008, .009], [.007, .01], [0, .01]]
    const grip = new T.LatheGeometry(profile.map(([radius, depth]) => new T.Vector2(radius, depth)), 20)
    metals.push(grip.rotateX(-Math.PI / 2).translate(pull, mid, z - .0003))
  }
  const lock = new T.CylinderGeometry(.007, .007, .006, 20).rotateX(Math.PI / 2)
  metals.push(lock.translate(-.021, stand + .045, -.0464))
  add(box(.0015, .007, .0004, -.021, stand + .045, -.0499), inside)
  add(mergeGeometries(metals)!, metal)
  return group
}
