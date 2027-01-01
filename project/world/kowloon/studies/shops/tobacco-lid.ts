import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { glossy } from '../../../../materials/shop-reflection'
import { T, canvasMap, random, place } from './kit'

// Moisture collects by the seals, leaving a clearer patch where hands wipe the pane.
function coldGlass(seed: number) {
  const mist = canvasMap(768, 480, c => {
    const r = random(seed)
    c.fillStyle = '#383838'
    c.fillRect(0, 0, 768, 480)
    for (let edge = 0; edge < 4; edge++) {
      const span = edge % 2 ? 480 : 768
      const fade = c.createLinearGradient(0, 0, 0, 45 + r() * 55)
      fade.addColorStop(0, '#ffffffcc')
      fade.addColorStop(.32, '#e8e8e848')
      fade.addColorStop(1, '#ffffff00')
      c.fillStyle = fade
      c.fillRect(0, 0, span, 100)
      for (let i = 0; i < 540; i++) {
        const x = r() * span, y = r() ** 3 * 150, radius = .5 + r() ** 4 * 2.6
        c.fillStyle = i % 3 ? '#ffffff88' : '#16161670'
        c.beginPath()
        c.ellipse(x, y, radius, radius * (1 + .5 * r()), 0, 0, Math.PI * 2)
        c.fill()
      }
      c.translate(span, 0)
      c.rotate(Math.PI / 2)
    }
    c.lineCap = 'round'
    for (let i = 0; i < 75; i++) {
      c.strokeStyle = i % 3 ? '#18181822' : '#ffffff0a'
      c.lineWidth = 1 + r() * 6
      c.beginPath()
      c.arc(310, 780, 460 + r() * 175, 4.1 + r() * .25, 5 + r() * .4)
      c.stroke()
    }
  })
  mist.colorSpace = T.NoColorSpace
  return glossy({
    color: '#adcac5', transparent: true, depthWrite: false, opacity: .64,
    alphaMap: mist, bumpMap: mist, bumpScale: .16, shininess: 105,
  }, .35)
}

// Metres in the plane of the sloping rim. Two sliding panes pass at different heights.
export function slidingLid(width: number, depth: number, metal: T.Material, rubber: T.Material) {
  const lid = new T.Group()
  function strip(x: number, y: number, z: number, w: number, h: number, d: number, finish: T.Material, radius = .001) {
    const shape = new RoundedBoxGeometry(w, h, d, 2, radius)
    return place(lid, new T.Mesh(shape, finish), x, y, z)
  }

  const opening = width - .052, run = depth - .056
  for (const side of [-1, 1]) {
    const z = side * (depth / 2 - .014)
    strip(0, .009, z, width, .018, .028, metal, .003)
    strip(0, .0189, z, opening, .0016, .006, rubber)
    strip(side * (width / 2 - .013), .009, 0, .026, .018, run - .0004, metal, .003)
    // A narrow ledge supports the lower pane. The upper one runs on a second step.
    strip(0, .00115, side * (run / 2 - .004), opening - .001, .0023, .0076, rubber)
    strip(0, .011, side * (run / 2 - .005), opening - .001, .0026, .006, rubber)
    strip(0, .0095, side * (run / 2 - .001), opening - .001, .0126, .0016, metal)
  }

  const span = opening / 2 + .012
  for (const side of [-1, 1]) {
    const x = side * ((opening - span) / 2 - .0005), y = side < 0 ? .006 : .015
    const length = run - .0044
    const pane = strip(x, y, 0, span - .018, .005, length, coldGlass(81 + side))
    pane.renderOrder = side < 0 ? 1 : 2
    for (const end of [-1, 1]) {
      strip(x + end * (span / 2 - .0045), y, 0, .0086, .005, length, metal)
    }
    // Ribbed grip along the pull, placed near the outer end to clear the other pane.
    const pull = x + side * .128, front = length / 2 - .038
    strip(pull, y + .0067, front, .108, .008, .021, rubber, .003)
    for (const offset of [-.006, 0, .006]) {
      strip(pull, y + .0116, front + offset, .098, .0016, .0026, rubber)
    }
  }
  return lid
}
