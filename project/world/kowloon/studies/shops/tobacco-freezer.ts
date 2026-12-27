import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, rod, wire, canvasMap, random, place, glass } from './kit'
import { glossy } from '../../../../materials/shop-reflection'
import { art } from './art'

// A sliding-lid ice cream freezer after P15's counter end. The Pepsi plate is from the photograph; the enamel,
// rust, grille and packets are inferred from freezers of the period. Origin on the floor under the middle,
// front towards +Z; the lid panes finish 0.845 up, which the child sitting on them relies on.
const W = .7, D = .6

// Yellowed stove enamel: scuffed, chipped to primer and rust, rust weeping from the rim and dirt kicked up the foot.
export function enamel(seed: number) {
  return canvasMap(512, 512, c => {
    const r = random(seed)
    c.fillStyle = '#b9b7a6'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 3 ? '#6a5a3a12' : '#e8e4d014'
      c.fillRect(r() * 512, r() * 512, 2 + r() * 12, 2 + r() * 8)
    }
    for (let i = 0; i < 15; i++) {
      const x = r() * 512, long = 20 + r() ** 3 * 230, run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, i % 3 ? '#5a2e105c' : '#3a2a1a48')
      run.addColorStop(1, '#5a2e1000')
      c.fillStyle = run
      c.fillRect(x, 0, 1.5 + r() * 5, long)
    }
    c.strokeStyle = '#4a443a70'
    for (let i = 0; i < 130; i++) {
      const x = r() * 512, y = 180 + r() * 330
      c.lineWidth = .6 + r() * 1.2
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 60, y + (r() - .5) * 14)
      c.stroke()
    }
    const chip = (x: number, y: number, size: number) => {
      for (const [k, colour] of [[1.7, '#8a5a2a66'], [1.15, '#6a3414'], [.6, '#2a1a10']] as const) {
        c.fillStyle = colour
        c.beginPath()
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * 6.283, d = size * k * (.55 + random(Math.floor(x * 7 + y) + i)() * .7)
          c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .7)
        }
        c.fill()
      }
    }
    for (let i = 0; i < 46; i++) chip(r() < .4 ? (r() < .5 ? r() * 30 : 482 + r() * 30) : r() * 512, 512 - r() ** 3 * 500, 2 + r() ** 3 * 13)
    const foot = c.createLinearGradient(0, 360, 0, 512)
    foot.addColorStop(0, '#2a1c0c00')
    foot.addColorStop(1, '#2a1c0cd8')
    c.fillStyle = foot
    c.fillRect(0, 360, 512, 152)
  })
}

export function iceFreezer() {
  const g = new T.Group(), r = random(3307)
  const map = enamel(91)
  const skin = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .38, metalness: .12 })
  const alu = new T.MeshStandardMaterial({ color: '#a9aba4', metalness: .75, roughness: .36 })
  const black = new T.MeshStandardMaterial({ color: '#191a18', roughness: .55 })
  const inner = new T.MeshStandardMaterial({ color: '#55605e', roughness: .5 })
  const frost = new T.MeshStandardMaterial({ color: '#b4c0c0', roughness: .7 })
  // The deck round the lids is bare steel gone nearly black with handling.
  const deck = new T.MeshStandardMaterial({ color: '#2e302c', metalness: .65, roughness: .3, map })
  const rounded = (size: [number, number, number], at: [number, number, number], material: T.Material, radius: number) =>
    place(g, new T.Mesh(new RoundedBoxGeometry(...size, 3, radius), material), ...at)

  // Body, and a well ringed by four walls so the stock shows through the lids.
  rounded([W, .7, D], [0, .39, 0], skin, .035)
  for (const s of [-1, 1]) {
    rounded([W, .09, .045], [0, .775, s * (D / 2 - .0225)], skin, .014)
    // A raised lip stands proud of the lids, worn bright along its crest.
    rounded([W + .018, .034, .03], [0, .828, s * (D / 2 + .002)], deck, .008)
    box(g, [0, .8455, s * (D / 2 + .004)], [W - .05, .001, .006], alu)
    rounded([.03, .034, D - .02], [s * (W / 2 + .002), .828, 0], deck, .008)
    rounded([.045, .09, D - .06], [s * (W / 2 - .0225), .775, 0], skin, .014)
  }
  box(g, [0, .742, 0], [W - .08, .004, D - .08], inner)
  for (const s of [-1, 1]) {
    box(g, [0, .778, s * (D / 2 - .047)], [W - .09, .072, .004], inner)
    box(g, [s * (W / 2 - .047), .778, 0], [.004, .072, D - .09], inner)
  }
  // Ice lollies and cups in their wrappers, heaped as hands left them.
  const wraps = ['#a86a62', '#c2ae78', '#6c8298', '#c4c6c0', '#7a9a86', '#b8929c', '#7a6454']
    .map(color => new T.MeshStandardMaterial({ color, roughness: .4 }))
  for (let i = 0; i < 54; i++) {
    const x = (r() - .5) * (W - .17), z = (r() - .5) * (D - .17), y = .752 + (i % 3) * .013 + r() * .006, wrap = wraps[i % 7]
    if (i % 5 === 4) rod(g, [x, y, z], [x, y + .034, z], .026, wrap, 12)
    else {
      const pack = rounded([.11, .016, .036], [x, y, z], wrap, .006)
      pack.rotation.set((r() - .5) * .25, r() * 3, (r() - .5) * .2)
      box(pack, [0, .0085, 0], [.045, .001, .028], wraps[3])
    }
  }
  // Cold breath and rime over the stock.
  const rime = canvasMap(256, 256, c => {
    const s = random(12)
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = i % 7 ? '#e4eef00c' : '#f4fafa30'
      c.fillRect(s() * 256, s() * 256, 1 + s() * 9, 1 + s() * 5)
    }
  })
  place(g, new T.Mesh(new T.PlaneGeometry(W - .09, D - .09).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: rime, transparent: true, depthWrite: false, roughness: .8 })), 0, .808, 0)
  // Frost crusted round the well.
  for (let i = 0; i < 130; i++) {
    const side = i % 4, t = r() - .5, s = side % 2 ? 1 : -1
    const at: [number, number, number] = side < 2 ? [t * (W - .1), .8 + r() * .012, s * (D / 2 - .05)] : [s * (W / 2 - .05), .8 + r() * .012, t * (D - .1)]
    place(g, new T.Mesh(new T.IcosahedronGeometry(.003 + r() * .006, 0), frost), ...at).scale.y = .6
  }
  // Black gasket, aluminium capping and two sliding lids on their tracks.
  for (const s of [-1, 1]) {
    box(g, [0, .822, s * (D / 2 - .024)], [W - .006, .006, .05], black)
    box(g, [s * (W / 2 - .024), .822, 0], [.05, .006, D - .09], black)
    rounded([W + .012, .014, .034], [0, .831, s * (D / 2 - .017)], deck, .006)
    rounded([.034, .014, D - .05], [s * (W / 2 - .017), .831, 0], deck, .006)
  }
  for (const [x, y] of [[-.155, .836], [.155, .842]] as const) {
    box(g, [x, y, 0], [.31, .004, D - .06], glass())
    for (const e of [-.152, .152]) box(g, [x + e, y + .001, 0], [.012, .007, D - .056], alu)
    for (const e of [-.262, .262]) box(g, [x, y + .001, e], [.31, .007, .012], alu)
    rounded([.1, .012, .016], [x, y + .008, D / 2 - .075], black, .005)
  }
  // The Pepsi plate, screwed on in an aluminium frame.
  place(g, art('pepsi', .19, .27), -.17, .56, D / 2 + .002)
  for (const [x, y, w, h] of [[-.17, .698, .2, .008], [-.17, .422, .2, .008], [-.269, .56, .008, .284], [-.071, .56, .008, .284]]) box(g, [x, y, D / 2 + .003], [w, h, .006], alu)
  for (const x of [-.262, -.078]) for (const y of [.43, .69]) rod(g, [x, y, D / 2], [x, y, D / 2 + .008], .005, alu, 8)
  // Motor grille: dark recess behind pressed slats, thick with fluff.
  box(g, [.17, .2, D / 2 + .001], [.25, .19, .002], black)
  for (let k = 0; k < 8; k++) box(g, [.17, .125 + k * .022, D / 2 + .006], [.235, .009, .006], alu).rotation.x = -.45
  for (const [x, y, w, h] of [[.17, .3, .26, .012], [.17, .1, .26, .012], [.045, .2, .012, .2], [.295, .2, .012, .2]]) box(g, [x, y, D / 2 + .005], [w, h, .01], skin)
  for (let i = 0; i < 46; i++) box(g, [.06 + r() * .22, .11 + r() ** 2 * .08, D / 2 + .011], [.004 + r() * .012, .002, .002], '#6a6252').rotation.z = r() * 3
  // Thermostat knob, red pilot lamp and the maker's plate, rubbed blank.
  rod(g, [.2, .56, D / 2], [.2, .56, D / 2 + .02], .022, black, 18)
  box(g, [.2, .572, D / 2 + .021], [.004, .016, .002], alu)
  rod(g, [.2, .625, D / 2], [.2, .625, D / 2 + .008], .007, new T.MeshStandardMaterial({ color: '#8a1a10', emissive: '#c02810', emissiveIntensity: .7 }), 10)
  box(g, [.17, .46, D / 2 + .002], [.13, .045, .003], alu)
  // Legs on rubber pads, and the flex running to the back.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    rod(g, [x * (W / 2 - .05), .012, z * (D / 2 - .05)], [x * (W / 2 - .05), .05, z * (D / 2 - .05)], .018, alu, 10)
    rod(g, [x * (W / 2 - .05), 0, z * (D / 2 - .05)], [x * (W / 2 - .05), .014, z * (D / 2 - .05)], .03, black, 12)
  }
  wire(g, [[-.26, .12, -D / 2], [-.4, .03, -D / 2 - .02], [-.36, .008, -D / 2 - .03], [-.3, .008, -D / 2 - .06]], .007, '#14130f')
  // A drain bung low on the left, with the rust trail under it.
  rod(g, [-W / 2 - .008, .12, .12], [-W / 2, .12, .12], .014, black, 10)
  return g
}
