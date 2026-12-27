// The two chest freezers across the front of the rice store: hollow enamel chests with sliding glass lids
// over frozen goods. P39 shows chests with glass tops here. Contents, maker's plate, price card, wear and
// flex are inferred.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, rod, wire, drum, place, random, glass, canvasMap } from './kit'
import { print, type Ware } from './wares'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'

// Outside size. The body stands on blocks, so it starts at FOOT.
const W = .52, D = .52, H = .5, WALL = .042, FOOT = .045, TOP = FOOT + H

const goods: Ware[] = [
  { name: '\u{96ea}\u{689d}', caption: 'ICE LOLLY', ground: '#d9e4e6', ink: '#b3261c' },
  { name: '\u{96ea}\u{7cd5}', caption: 'ICE CREAM', ground: '#e6d59c', ink: '#23508a' },
  { name: '\u{9903}\u{5b50}', caption: 'DUMPLINGS', ground: '#b9342a', ink: '#f4e6c0' },
  { name: '\u{9b5a}\u{86cb}', caption: 'FISH BALLS', ground: '#2f6a58', ink: '#efe8cc' },
]

function shell(g: T.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, material: T.Material, radius = .012) {
  return place(g, new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2.1, h / 2.1, d / 2.1)), material), x, y, z)
}

// Wear laid over one face of the chest: grime rising from the floor, rust at the foot, runs from the rim,
// scuffs from shins and crates, and chips through to brown primer.
function wear(seed: number) {
  const map = canvasMap(512, 512, c => {
    const r = random(seed * 97 + 13)
    c.clearRect(0, 0, 512, 512)
    const grime = c.createLinearGradient(0, 330, 0, 512)
    grime.addColorStop(0, 'rgba(70,54,30,0)')
    grime.addColorStop(1, 'rgba(48,34,18,.62)')
    c.fillStyle = grime
    c.fillRect(0, 330, 512, 182)
    for (let i = 0; i < 16; i++) {
      const x = r() * 512, long = 40 + r() ** 2 * 260, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, i % 4 ? 'rgba(92,70,36,.45)' : 'rgba(130,62,22,.7)')
      run.addColorStop(1, 'rgba(92,70,36,0)')
      c.fillStyle = run
      c.fillRect(x, 0, 2 + r() * 6, long)
    }
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = i % 3 ? 'rgba(52,46,36,.3)' : 'rgba(255,252,236,.45)'
      c.lineWidth = .6 + r() * 1.6
      const x = r() * 512, y = 230 + r() * 260
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 70, y + (r() - .5) * 14)
      c.stroke()
    }
    // Rust blooms: a pale stain round a ragged dark heart, thickest along the bottom and the two corners.
    for (let i = 0; i < 70; i++) {
      const corner = i % 3 === 0, x = corner ? (i % 2 ? 8 + r() * 30 : 474 + r() * 30) : r() * 512
      const y = corner ? 120 + r() * 390 : 512 - r() ** 3 * 100, size = 2 + r() ** 2 * 13
      c.fillStyle = 'rgba(150,86,34,.28)'
      c.beginPath()
      c.ellipse(x, y + size, size * 1.5, size * 2.2, 0, 0, Math.PI * 2)
      c.fill()
      for (let k = 0; k < 14; k++) {
        c.fillStyle = k % 3 ? '#6a3416' : '#2e1a0e'
        c.beginPath()
        c.arc(x + (r() - .5) * size * 1.6, y + (r() - .5) * size, .8 + r() * size * .34, 0, Math.PI * 2)
        c.fill()
      }
    }
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = 'rgba(46,36,22,' + (.12 + r() * .3) + ')'
      c.fillRect(r() * 512, 512 - r() ** 2 * 420, 1 + r() * 2, 1 + r() * 2)
    }
  })
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .7, polygonOffset: true, polygonOffsetFactor: -1 })
}

// A stuck-on card: maker's plate or the price list.
function card(w: number, h: number, ground: string, ink: string, lines: string[], seed: number) {
  const map = canvasMap(256, Math.round(256 * h / w), c => {
    const r = random(seed), tall = c.canvas.height, step = tall / (lines.length + .3)
    c.fillStyle = ground
    c.fillRect(0, 0, 256, tall)
    c.strokeStyle = c.fillStyle = ink
    c.lineWidth = 6
    c.strokeRect(5, 5, 246, tall - 10)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const [i, line] of lines.entries()) {
      c.font = 'bold ' + Math.round(step * .78) + 'px "KaiTi","Microsoft JhengHei",serif'
      c.fillText(line, 128, step * (i + .65), 228)
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = i % 3 ? '#4a30161c' : '#fff6da30'
      c.fillRect(r() * 256, r() * tall, 1 + r() * 8, 1 + r() * 3)
    }
  })
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 }))
}

// Frost furred over the liner just below the rim.
let rime: T.Material | undefined
const frost = () => rime ??= new T.MeshStandardMaterial({ color: '#eef4f4', roughness: .55, emissive: '#394246' })

function contents(g: T.Object3D, seed: number) {
  const r = random(seed * 443 + 7), deep = TOP - .13
  box(g, [0, (FOOT + deep) / 2, 0], [W - WALL * 2, deep - FOOT, D - WALL * 2], '#b9c4c4')
  // Three rows of packets stood on edge and leaning, then paper cups in the last row.
  for (let row = 0; row < 3; row++) {
    const face = print(goods[(row + seed) % 4])
    for (let i = 0; i < 9; i++) {
      const pack = box(g, [-.19 + i * .046 + (r() - .5) * .008, deep + .038 + r() * .012, -.15 + row * .105], [.022 + r() * .01, .08, .085], face)
      pack.rotation.set((r() - .5) * .2, (r() - .5) * .25, (r() - .5) * .55)
    }
  }
  const side = print(goods[1], 2), lid = glossy({ color: '#e8e2cc' }, .3)
  for (let i = 0; i < 6; i++) drum(g, -.17 + i * .068, deep + r() * .02, .165, .031, .055, side, lid)
  for (let i = 0; i < 120; i++) {
    const along = i % 4, t = (r() - .5) * (W - WALL * 2), size = .004 + r() ** 2 * .012
    const lump = place(g, new T.Mesh(new T.IcosahedronGeometry(size, 0), frost()),
      along < 2 ? t : (along === 2 ? -1 : 1) * (W / 2 - WALL), TOP - .03 - r() * .035, along < 2 ? (along ? -1 : 1) * (D / 2 - WALL) : t)
    lump.scale.y = .6 + r()
  }
}

function lids(g: T.Object3D, slid: number) {
  const alloy = glossy({ color: '#a9aba4' }, .35), grip = glossy({ color: '#23231f' }, .4)
  // Two panes in their own frames, one riding over the other. The right one is drawn back a little.
  for (const [x, y] of [[-.11, TOP + .014], [.09 - slid, TOP + .03]]) {
    const pane = place(g, new T.Group(), x, y, 0), w = .235, d = D - .07
    for (const e of [-1, 1]) {
      shell(pane, e * (w / 2 - .008), 0, 0, .016, .013, d, alloy, .004)
      shell(pane, 0, 0, e * (d / 2 - .008), w - .03, .013, .016, alloy, .004)
    }
    box(pane, [0, 0, 0], [w - .03, .004, d - .03], glass())
    shell(pane, x < -.05 ? -w / 2 + .035 : w / 2 - .035, .012, 0, .022, .016, .13, grip, .006)
    // Fingermarked frost creeping in from the frame.
    const mist = canvasMap(128, 128, c => {
      const s = random(Math.round((x + 1) * 1000))
      for (let i = 0; i < 700; i++) {
        const t = s() * 128, inset = s() ** 3 * 34, k = i % 4
        c.fillStyle = 'rgba(236,244,244,' + (.06 + s() * .1) + ')'
        c.beginPath()
        c.arc(k < 2 ? t : k === 2 ? inset : 128 - inset, k > 1 ? t : k ? 128 - inset : inset, 1 + s() * 4, 0, Math.PI * 2)
        c.fill()
      }
    })
    place(pane, new T.Mesh(new T.PlaneGeometry(w - .03, d - .03), new T.MeshStandardMaterial({ map: mist, transparent: true, depthWrite: false, roughness: .3 })), 0, .003, 0).rotation.x = -Math.PI / 2
  }
}

function chest(g: T.Object3D, seed: number) {
  const enamel = glossy({ color: seed % 2 ? '#d3d0bd' : '#c9cdc2' }, .35), alloy = glossy({ color: '#b4b6ae' }, .4)
  const liner = glossy({ color: '#dfe6e4' }, .25), seal = glossy({ color: '#3a3a34' }, .1)
  // Four insulated walls round an open well, lined white, under a gasket and an alloy rim.
  for (const e of [-1, 1]) {
    shell(g, 0, FOOT + H / 2, e * (D / 2 - WALL / 2), W, H - .02, WALL, enamel, .018)
    shell(g, e * (W / 2 - WALL / 2), FOOT + H / 2, 0, WALL, H - .021, D - .012, enamel, .018)
    box(g, [0, TOP - .11, e * (D / 2 - WALL - .002)], [W - WALL * 2, .2, .004], liner)
    box(g, [e * (W / 2 - WALL - .002), TOP - .11, 0], [.004, .2, D - WALL * 2 - .008], liner)
    box(g, [0, TOP - .009, e * (D / 2 - WALL / 2)], [W - .008, .008, WALL], seal)
    box(g, [e * (W / 2 - WALL / 2), TOP - .0092, 0], [WALL, .008, D - WALL * 2], seal)
    shell(g, 0, TOP + .001, e * (D / 2 - .02), W + .012, .018, .046, alloy, .006)
    shell(g, e * (W / 2 - .02), TOP, 0, .046, .018, D - .074, alloy, .006)
  }
  contents(g, seed)
  lids(g, seed % 2 ? .012 : .04)

  // A dented kick strip, the compressor louvres behind a pressed panel, thermostat dial and pilot lamp.
  shell(g, 0, FOOT + .014, D / 2 + .001, W - .03, .028, .006, alloy, .002)
  box(g, [-.12, FOOT + .11, D / 2 + .001], [.21, .13, .004], '#6a6a5e')
  for (let k = 0; k < 7; k++) box(g, [-.12, FOOT + .06 + k * .017, D / 2 + .005], [.185, .007, .006], '#22231d').rotation.x = .5
  for (const e of [-1, 1]) for (const up of [-1, 1]) rod(g, [-.12 + e * .097, FOOT + .11 + up * .057, D / 2], [-.12 + e * .097, FOOT + .11 + up * .057, D / 2 + .006], .004, aged('#7a5030'), 6)
  rod(g, [.17, FOOT + .11, D / 2], [.17, FOOT + .11, D / 2 + .018], .022, glossy({ color: '#2c2b27' }, .3), 16)
  box(g, [.17, FOOT + .122, D / 2 + .019], [.004, .018, .002], '#d8d4c0')
  rod(g, [.11, FOOT + .11, D / 2], [.11, FOOT + .11, D / 2 + .008], .008, new T.MeshStandardMaterial({ color: '#c0301c', emissive: '#7a1408', roughness: .3 }), 12)

  const over = wear(seed)
  place(g, new T.Mesh(new T.PlaneGeometry(W - .036, H - .056), over), 0, FOOT + H / 2 - .002, D / 2 + .0006)
  for (const e of [-1, 1]) place(g, new T.Mesh(new T.PlaneGeometry(D - .036, H - .056), wear(seed + e + 4)), e * (W / 2 + .0006), FOOT + H / 2 - .002, 0, e * Math.PI / 2)
  place(g, card(.16, .045, '#23456e', '#e8e2c8', ['\u{96ea}\u{5c71}\u{724c}\u{51b7}\u{6ac3}'], 41 + seed), -.11, FOOT + .41, D / 2 + .0014)
  if (seed % 2) place(g, card(.15, .19, '#e6dcb8', '#9a241a', ['\u{51b7}\u{98f2}', '\u{96ea}\u{689d} \u{4e00}\u{5143}', '\u{96ea}\u{7cd5}\u{676f} \u{5169}\u{5143}', '\u{6c7d}\u{6c34} \u{5169}\u{5143}'], 77), .13, FOOT + .29, D / 2 + .0016).rotation.z = -.035

  // It stands on offcuts of timber, clear of the wet floor.
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, [x * (W / 2 - .06), FOOT / 2, z * (D / 2 - .06)], [.07, FOOT, .07], '#4a3826').rotation.y = x * z * .12
  wire(g, [[.2, FOOT + .07, -D / 2], [.22, .05, -D / 2 - .04], [.14, .008, -D / 2 - .1], [-.02, .007, -D / 2 - .14]], .006, '#17150f')
}

export function riceFreezers(g: T.Object3D) {
  for (const [i, [x, z, yaw]] of [[.82, -.12, .04], [1.365, -.3, -.1]].entries()) chest(place(g, new T.Group(), x, 0, z, yaw), i + 1)
}
