import * as T from 'three'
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
// A pack or a lying carton: the printed face on -z (and on top when asked), plain paper of the brand elsewhere.
function pack(brand: number, w: number, h: number, d: number, long = false) {
  const g = new T.BoxGeometry(w, h, d), uv = g.getAttribute('uv')
  const col = brand % COLS, row = 1 - Math.floor(brand / COLS)
  for (let k = 0; k < uv.count; k++) {
    let u = uv.getX(k), v = uv.getY(k)
    if (Math.floor(k / 4) !== 5) { u = .05 + u * .06; v = .3 + v * .06 }
    else if (long) [u, v] = [v, 1 - u]
    uv.setXY(k, (col + u) / COLS, (row + v) / 2)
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
    for (let i = 0; i < 70; i++) { g.fillStyle = r() < .5 ? '#6a4c30' : '#8f7c5c'; g.beginPath(); g.ellipse(r() * 256, r() * 256, .5 + r() * r() * 5, .5 + r() * r() * 3, r() * 3, 0, 7); g.fill() }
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
function smear() {
  return texture(512, 512, g => {
    const r = random(1506)
    g.clearRect(0, 0, 512, 512)
    g.fillStyle = 'rgba(205,222,218,.05)'; g.fillRect(0, 0, 512, 512)
    // The lane reflected as two slanting bands, finger marks by the pulls and dust along the bottom track.
    for (const [x, w, a] of [[90, 60, .09], [180, 18, .07]]) { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - 120, 512); g.lineTo(x - 120, 512); g.fill() }
    blotch(g, r, 512, 512, 90, 16, '235,232,220', .09)
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(180,166,136,${r() * .35})`; g.fillRect(r() * 512, 512 - r() * r() * 70, 2, 2) }
  })
}

export function cigaretteCabinet({ stand = .2, seed = 9 }: { stand?: number, seed?: number } = {}) {
  const r = random(seed), group = new T.Group()
  const printed = (map: T.Texture, roughness = .45) => new T.MeshStandardMaterial({ map, roughness, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .07 })
  const paint = new T.MeshStandardMaterial({ map: enamel(), roughness: .42 })
  const inside = new T.MeshStandardMaterial({ color: '#2b2016', roughness: .8 })
  const metal = new T.MeshStandardMaterial({ color: '#a9a79c', roughness: .3, metalness: .85 })
  const add = (geometry: T.BufferGeometry, material: T.Material | T.Material[], x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new T.BoxGeometry(w, h, d).translate(x, y, z)
  // The stand: a plain board front, scribbled over, with a ledge the cabinet sits on.
  add(box(W - .02, stand - .02, D - .01, 0, (stand - .02) / 2, .005), paint)
  add(new T.PlaneGeometry(W - .024, stand - .025).rotateY(Math.PI), printed(scrawl(), .8), 0, (stand - .025) / 2, -D / 2 + .008)
  add(box(W + .025, .02, D + .02, 0, stand - .01, -.004), paint)
  const top = stand + H, frame: T.BufferGeometry[] = [
    box(.018, H + HEAD, D, -W / 2 + .009, stand + (H + HEAD) / 2, 0), box(.018, H + HEAD, D, W / 2 - .009, stand + (H + HEAD) / 2, 0),
    box(W - .036, .016, D, 0, stand + .008, 0), box(W - .036, .014, D, 0, top + .007, 0), box(W + .016, .018, D + .014, 0, top + HEAD + .009, -.004),
  ]
  add(mergeGeometries(frame)!, paint)
  add(box(W - .036, H + HEAD, .008, 0, stand + (H + HEAD) / 2, D / 2 - .004), inside)
  add(new T.PlaneGeometry(W - .04, HEAD - .016).rotateY(Math.PI), printed(header(), .5), 0, top + .014 + (HEAD - .016) / 2, -D / 2 + .004)
  // Glass shelves with their ground edges catching the light.
  const edge = new T.MeshStandardMaterial({ color: '#9fc4b4', roughness: .12, metalness: .2, emissive: '#2c4a40', emissiveIntensity: .25 })
  const shelves: T.BufferGeometry[] = [], packs: T.BufferGeometry[] = []
  const inner = W - .044, across = Math.floor(inner / (PACK.w + .0022))
  for (let row = 0; row < ROWS; row++) {
    const y = stand + .016 + row * PITCH
    if (row) shelves.push(box(W - .036, .0045, D - .026, 0, y - .0023, .004))
    let x = -inner / 2 + PACK.w / 2 + r() * .004, brand = Math.floor(r() * BRANDS.length), run = 0
    for (let i = 0; i < across; i++, x += inner / across) {
      // A brand keeps its place for two or three packs; sold ones leave gaps.
      if (run-- <= 0) { brand = (brand + 1 + Math.floor(r() * (BRANDS.length - 1))) % BRANDS.length; run = 1 + Math.floor(r() * 3) }
      if (r() < .06) continue
      const lean = r() < .09 ? (r() - .5) * .3 : (r() - .5) * .035, z = -.014 + r() * .007
      packs.push(pack(brand, PACK.w, PACK.h, PACK.d).rotateY((r() - .5) * .12).rotateZ(lean).translate(x, y + PACK.h / 2 + Math.abs(lean) * PACK.w / 2, z))
      packs.push(pack(brand, PACK.w, PACK.h, PACK.d).translate(x, y + PACK.h / 2, z + .024))
    }
    // Spare packs laid flat on top of a few of them.
    if (row % 2 === 0) {
      const at = -inner / 2 + .04 + r() * (inner - .14), spare = Math.floor(r() * BRANDS.length)
      for (let k = 0; k < 2; k++) packs.push(pack(spare, PACK.h, PACK.d, PACK.w, false).rotateY((r() - .5) * .2).translate(at + k * (PACK.h + .002), y + PACK.h + PACK.d / 2 + .0008, -.006))
    }
  }
  add(mergeGeometries(shelves)!, edge)
  add(mergeGeometries(packs)!, printed(atlas(), .34))
  // Two sliding panes in an aluminium track, one overlapping the other, with finger pulls and a small lock.
  const pane = new T.MeshStandardMaterial({ map: smear(), transparent: true, roughness: .06, depthWrite: false, emissive: '#ffffff', emissiveIntensity: .015 })
  const half = (W - .036) / 2 + .012
  const metals: T.BufferGeometry[] = [box(W - .036, .009, .016, 0, stand + .02, -D / 2 + .008), box(W - .036, .007, .016, 0, top - .003, -D / 2 + .008)]
  for (const s of [-1, 1]) {
    const x = s * ((W - .036) / 2 - half / 2), z = -D / 2 + (s < 0 ? .004 : .011)
    add(new T.PlaneGeometry(half, H - .03).rotateY(Math.PI), pane, x, stand + H / 2 + .006, z).castShadow = false
    metals.push(box(.0035, H - .03, .003, x - s * (half / 2), stand + H / 2 + .006, z))
    metals.push(new T.CylinderGeometry(.008, .008, .003, 16).rotateX(Math.PI / 2).translate(x - s * (half / 2 - .024), stand + H * .5, z - .002))
  }
  metals.push(new T.CylinderGeometry(.0065, .0065, .006, 12).rotateX(Math.PI / 2).translate(.018, stand + .045, -D / 2))
  add(mergeGeometries(metals.map(g => g.toNonIndexed()))!, metal)
  return group
}
