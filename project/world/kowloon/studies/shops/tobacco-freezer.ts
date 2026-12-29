import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, rod, wire, canvasMap, random, place, glass } from './kit'
import { frozenStock } from './tobacco-ices'
import { cabinet } from './tobacco-shell'
import { art } from './art'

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

// A sliding-lid ice cream freezer after P15's counter end. The Pepsi plate is from the photograph; the enamel,
// rust, grille and packets are inferred from freezers of the period. Origin on the floor under the middle,
// front towards +Z; the lid panes finish 0.845 up, which the child sitting on them relies on.
export function iceFreezer() {
  const g = new T.Group()
  const alu = new T.MeshStandardMaterial({ color: '#a9aba4', metalness: .75, roughness: .36 })
  const black = new T.MeshStandardMaterial({ color: '#191a18', roughness: .55 })
  const deck = new T.MeshStandardMaterial({ color: '#494943', metalness: .65, roughness: .32 })
  const rounded = (size: [number, number, number], at: [number, number, number], material: T.Material, radius: number) =>
    place(g, new T.Mesh(new RoundedBoxGeometry(...size, 2, radius), material), ...at)

  g.add(cabinet())
  frozenStock(g)
  // Fine condensation along the cold edges leaves a clear view through the centre.
  const rime = canvasMap(256, 256, c => {
    const r = random(12)
    for (let i = 0; i < 2400; i++) {
      const x = r() * 256, y = r() * 256
      if (Math.min(x, y, 256 - x, 256 - y) > r() ** 3 * 80) continue
      c.fillStyle = i % 7 ? '#e4eef02a' : '#f4fafa75'
      c.beginPath()
      c.arc(x, y, .3 + r() ** 2 * 2, 0, 2 * Math.PI)
      c.fill()
    }
  })
  const mist = new T.MeshStandardMaterial({ map: rime, transparent: true, depthWrite: false, roughness: .8 })
  place(g, new T.Mesh(new T.PlaneGeometry(.596, .496).rotateX(-Math.PI / 2), mist), 0, .83, 0)

  // The telephone feet straddle the left glass and the front and side rails at 838 mm.
  for (const side of [-1, 1]) {
    rounded([.7, .006, .042], [0, .8213, side * .279], black, .002)
    rounded([.042, .006, .515], [side * .329, .8213, 0], black, .002)
    rounded([.722, .013, .068], [0, .8312, side * .294], deck, .004)
    rounded([.05, .013, .519], [side * .333, .8312, 0], deck, .004)
    box(g, [0, .831, side * .3284], [.698, .004, .0006], alu)
  }
  for (const [x, y] of [[-.154, .8357], [.145, .843]] as const) {
    box(g, [x, y, 0], [.287, .004, .498], glass())
    for (const sign of [-1, 1]) {
      const trackTop = y - .0031
      box(g, [x, (.8246 + trackTop) / 2, sign * .254], [.283, trackTop - .8246, .011], black)
      rounded([.009, .005, .517], [x + sign * .1485, y - .0004, 0], alu, .001)
      rounded([.287, .005, .009], [x, y - .0004, sign * .254], alu, .001)
    }
    // Keep the pulls clear of the telephone base.
    rounded([.071, .011, .014], [x < 0 ? -.066 : .166, y + .0078, .234], black, .004)
  }

  // P15 Pepsi plate. The frame meets at butt joints outside the printed area.
  place(g, art('pepsi', .19, .27), -.17, .56, .302)
  for (const sign of [-1, 1]) {
    rounded([.211, .01, .006], [-.17, .56 + sign * .1405, .3035], alu, .001)
    rounded([.01, .2704, .006], [-.17 + sign * .1005, .56, .3035], alu, .001)
    for (const x of [-.262, -.078]) {
      const y = .56 + sign * .1405
      rod(g, [x, y, .3067], [x, y, .308], .0035, deck, 12)
      box(g, [x, y, .3082], [.004, .0008, .0002], black).rotation.z = sign * .6
    }
  }

  // Pressed louvres shade the dark motor screen. Keep the tilted blades clear of the mesh.
  box(g, [.17, .2, .3015], [.247, .187, .002], black)
  for (let k = 0; k < 8; k++) {
    rounded([.243, .014, .004], [.17, .123 + k * .022, .309], alu, .0018).rotation.x = -.55
  }
  for (const sign of [-1, 1]) {
    rounded([.272, .012, .012], [.17, .2 + sign * .1, .3065], deck, .002)
    rounded([.012, .187, .012], [.17 + sign * .13, .2, .3065], deck, .002)
  }
  // Thermostat, pilot lamp and rubbed blank plate.
  rod(g, [.2, .56, .3004], [.2, .56, .32], .022, black, 18)
  box(g, [.2, .571, .3213], [.004, .016, .002], alu)
  const pilot = new T.MeshStandardMaterial({ color: '#8a1a10', emissive: '#c02810', emissiveIntensity: .7 })
  rod(g, [.2, .625, .3004], [.2, .625, .308], .007, pilot, 10)
  rounded([.13, .045, .003], [.17, .46, .302], alu, .001)

  for (const x of [-.29, .29]) for (const z of [-.24, .24]) {
    rod(g, [x, .0145, z], [x, .0398, z], .018, alu, 10)
    rod(g, [x, .0005, z], [x, .014, z], .03, black, 12)
  }
  wire(g, [
    [-.23, .12, -.308], [-.225, .052, -.326], [-.205, .016, -.34],
    [-.18, .0086, -.344], [-.105, .008, -.35],
  ], .007, '#14130f')
  rod(g, [-.358, .12, .12], [-.3504, .12, .12], .014, black, 12)
  return g
}
