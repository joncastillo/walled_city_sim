// The Coca-Cola ice chest at the store front, after P28: red enamel over steel, a lift lid, a wall
// opener and the Chinese brand. P28 shows the red body and the lettering; the lid, opener, feet,
// cord and wear are inferred from chests of the period.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, place, random, canvasMap, wire } from './kit'
import { bottle, wares } from './wares'
import { artMaterial } from './art'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'

const red = '#9e1714'

// One painted face, width by height in metres. Chips and rust gather at the edges and the foot.
function enamel(width: number, height: number, seed: number, letters?: CanvasImageSource & { width: number, height: number }) {
  const W = Math.round(width * 1800), H = Math.round(height * 1800)
  const map = canvasMap(W, H, c => {
    const r = random(seed)
    c.fillStyle = red
    c.fillRect(0, 0, W, H)
    // Sun and rubbing have faded it unevenly.
    for (let i = 0; i < 40; i++) {
      const x = r() * W, y = r() * H, reach = 20 + r() * 120
      const fade = c.createRadialGradient(x, y, 0, x, y, reach)
      fade.addColorStop(0, i % 3 ? '#d8564030' : '#3a050440')
      fade.addColorStop(1, '#00000000')
      c.fillStyle = fade
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    // A white pinstripe frames the panel.
    c.strokeStyle = '#d9d2c0'
    c.lineWidth = 5
    c.strokeRect(20, 24, W - 40, H - 62)
    if (letters) {
      // The brush lettering sits in the top two fifths of the artwork; its dark ground drops out.
      c.globalCompositeOperation = 'lighten'
      c.drawImage(letters, 0, 0, letters.width, letters.height * .44, 24, H * .09, W - 48, (W - 48) * letters.height * .56 / letters.width)
      c.globalCompositeOperation = 'source-over'
    }
    // Scratches from crates and shoes.
    for (let i = 0; i < 90; i++) {
      const x = r() * W, y = H * (1 - r() ** 2), length = 4 + r() * 40
      c.strokeStyle = i % 3 ? '#e8b0a055' : '#2a070566'
      c.lineWidth = .6 + r()
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + length, y + (r() - .5) * 12)
      c.stroke()
    }
    // Chips: a rust edge round bare dark steel.
    for (let i = 0; i < 150; i++) {
      const side = r() < .5
      const x = side ? (r() < .5 ? r() * 8 : W - r() * 8) : r() * W
      const y = side ? H * (1 - r() ** 1.6) : H - r() ** 3 * H * .16
      const size = 2 + r() ** 3 * 16
      for (const [color, k] of [['#7a3a14', 1], ['#3a2418', .55]] as const) {
        c.fillStyle = color
        for (let j = 0; j < 5; j++) c.fillRect(x + (r() - .5) * size, y + (r() - .5) * size, size * k * (.4 + r()), size * k * (.3 + r()))
      }
      if (i % 9 === 0) {
        const run = c.createLinearGradient(0, y, 0, y + 90)
        run.addColorStop(0, '#5a2c0c99')
        run.addColorStop(1, '#5a2c0c00')
        c.fillStyle = run
        c.fillRect(x, y, 3, 90)
      }
    }
    const splash = c.createLinearGradient(0, H * .7, 0, H)
    splash.addColorStop(0, '#2a1c1000')
    splash.addColorStop(1, '#2a1c10c0')
    c.fillStyle = splash
    c.fillRect(0, H * .7, W, H * .3)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 4 ? '#1c120a55' : '#d8c8a030'
      c.fillRect(r() * W, H * (1 - r() ** 3 * .5), 1 + r() * 2, 1 + r() * 2)
    }
  })
  return glossy({ map }, .1)
}

// The base sits on the floor at y 0 and the front faces +Z. Call loadArt() first.
export function colaChest() {
  const g = new T.Group(), r = random(2803)
  const steel = glossy({ color: '#a7a9a2' }, .45), dark = glossy({ color: '#1a1512' }, .1), rust = aged('#5a3a26'), worn = aged('#8a8a82')
  const art = artMaterial('cola-chest').map!.image as HTMLImageElement
  const w = .216, d = .212, foot = .03, h = .555, top = foot + h
  for (const x of [-1, 1]) for (const z of [-1, 1]) rod(g, [x * (w / 2 - .022), 0, z * (d / 2 - .022)], [x * (w / 2 - .022), foot + .01, z * (d / 2 - .022)], .012, rust, 10)

  // Sides, then top and bottom, then front and back, as the box geometry orders them.
  const side = enamel(d, h, 41), end = enamel(w, h, 43), plain = glossy({ color: red }, .1)
  place(g, new T.Mesh(new RoundedBoxGeometry(w, h, d, 3, .012), [side, side, plain, plain, enamel(w, h, 47, art), end]), 0, foot + h / 2, 0)
  // Folded steel kick strip with louvres for the compressor.
  box(g, [0, foot + .045, d / 2 + .001], [w - .04, .058, .003], dark)
  for (let i = 0; i < 4; i++) box(g, [0, foot + .027 + i * .012, d / 2 + .0035], [w - .056, .004, .004], rust)

  // Rubber seal, then the lid with its rolled rim, proud of the body.
  box(g, [0, top + .004, 0], [w - .012, .008, d - .012], dark)
  place(g, new T.Mesh(new RoundedBoxGeometry(w + .012, .034, d + .012, 3, .012), plain), 0, top + .024, 0)
  place(g, new T.Mesh(new RoundedBoxGeometry(w - .026, .006, d - .026, 2, .002), worn), 0, top + .042, 0)
  for (const x of [-.06, .06]) rod(g, [x - .022, top + .012, -d / 2 - .008], [x + .022, top + .012, -d / 2 - .008], .007, steel, 10)
  for (const x of [-.05, .05]) rod(g, [x, top + .022, d / 2 + .004], [x, top + .022, d / 2 + .024], .005, steel, 8)
  rod(g, [-.064, top + .022, d / 2 + .024], [.064, top + .022, d / 2 + .024], .0065, steel, 12)

  // Opener screwed under the lettering, with a tin catcher holding crown caps.
  const oy = foot + .33, oz = d / 2
  box(g, [0, oy, oz + .003], [.034, .05, .006], steel)
  box(g, [0, oy - .006, oz + .013], [.026, .007, .02], steel)
  box(g, [0, oy + .004, oz + .019], [.026, .014, .005], steel)
  for (const y of [.017, -.018]) rod(g, [0, oy + y, oz + .006], [0, oy + y, oz + .009], .004, dark, 8)
  const cy = foot + .215
  box(g, [0, cy - .03, oz + .022], [.064, .004, .042], rust)
  box(g, [0, cy - .012, oz + .042], [.064, .036, .003], steel)
  for (const x of [-.0315, .0315]) box(g, [x, cy - .012, oz + .022], [.003, .036, .042], steel)
  const cap = [glossy({ color: '#b6271c' }, .35), glossy({ color: '#b8a164' }, .45)]
  const crown = (x: number, y: number, z: number, i: number) => {
    const made = place(g, new T.Mesh(new T.CylinderGeometry(.009, .0105, .005, 14), cap[i % 2]), x, y, z)
    made.rotation.set((r() - .5) * .9, r() * 3, (r() - .5) * .9)
  }
  for (let i = 0; i < 7; i++) crown(-.02 + r() * .04, cy - .022 + i * .0022, oz + .02 + r() * .012, i)
  // Caps that missed, trodden flat about the foot.
  for (let i = 0; i < 9; i++) {
    const x = (r() - .5) * .34, z = d / 2 + .02 + r() * .09
    place(g, new T.Mesh(new T.CylinderGeometry(.008, .009, .003, 12), cap[i % 3 ? 1 : 0]), x, .0135, z, r() * 3)
  }

  // Two bottles stood on the lid, beaded from the ice water.
  for (const [x, z, tone] of [[-.05, -.03, '#2b1006'], [.03, -.055, '#6f8a70']] as const) {
    const stood = place(g, new T.Group(), x, top + .045, z, r() * 6)
    stood.scale.setScalar(.76)
    bottle(stood, 0, 0, 0, .2, tone, wares.snack, '#b8a164')
  }
  // The flex runs from the back corner along the foot of the wall.
  wire(g, [[w / 2 - .03, .09, -d / 2], [w / 2 + .012, .02, -d / 2 - .03], [w / 2 + .03, .014, -d / 2 - .11]], .006, '#14120f')

  // Contact shade and the melt water that has run out underneath.
  const shade = canvasMap(128, 128, c => {
    c.filter = 'blur(10px)'
    c.fillStyle = '#000'
    c.fillRect(24, 24, 80, 80)
  })
  const mark = new T.Mesh(new T.PlaneGeometry(.34, .34), new T.MeshBasicMaterial({ color: '#000000', map: shade, transparent: true, opacity: .7, depthWrite: false }))
  place(g, mark, 0, .0135, .01).rotation.x = -Math.PI / 2
  mark.raycast = () => {}
  return g
}
