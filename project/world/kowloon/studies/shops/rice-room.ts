// The shell of the rice store, after P39: worn floor, limewashed walls, ceiling and the back wall with
// the passage mouth left open. The wear and fittings are inferred from shops of the period.
import { T, box, rod, plaster, place, random, canvasMap, wire } from './kit'
import { concreteFloor } from '../../../../materials/concrete'
import { glossy } from '../../../../materials/shop-reflection'

// Limewash over render, width by height in metres: damp climbing from the floor, hand grime, flakes lifted off the
// worst patches and cracks. The height map gives the flakes and cracks their relief.
// flake sets the lifted edge of a flaked patch (its colour and relief) and the render bared inside it.
const paleFlake = { lip: '#e8e2d0b0', rise: '#d8d8d8', core: '#6e685a' }
export function limewash(width: number, tone: string, seed: number, height = 2.6, flake = paleFlake) {
  const S = 384, W = Math.round(width * S), H = Math.round(height * S)
  const paint = (relief: boolean) => canvasMap(W, H, c => {
    const r = random(seed)
    c.fillStyle = relief ? '#9a9a9a' : tone
    c.fillRect(0, 0, W, H)
    const soft = (color: string, x: number, y: number, reach: number) => {
      const fade = c.createRadialGradient(x, y, 0, x, y, reach)
      fade.addColorStop(0, color)
      fade.addColorStop(1, color.slice(0, 7) + '00')
      c.fillStyle = fade
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    // Brush mottling in the wash.
    for (let i = 0; i < 260; i++) {
      const color = i % 2 ? (relief ? '#b0b0b018' : '#f0ead81c') : (relief ? '#80808018' : '#5a50401c')
      soft(color, r() * W, r() * H, 20 + r() * 90)
    }
    // Runs from the floor above.
    for (let i = 0; i < 26; i++) {
      const x = r() * W, long = H * (.15 + r() * .55), wide = 3 + r() * 16
      const run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, '#4a32184c')
      run.addColorStop(1, '#4a321800')
      if (!relief) { c.fillStyle = run; c.fillRect(x, 0, wide, long) }
    }
    // Rising damp: a brown tide line, darker and mouldy below it.
    for (let x = 0; x < W; x += 9) {
      const top = H - S * (.34 + .09 * Math.sin(x / 83 + seed) + .05 * Math.sin(x / 31) + r() * .04)
      if (!relief) {
        const damp = c.createLinearGradient(0, top, 0, H)
        damp.addColorStop(0, '#5a432880')
        damp.addColorStop(.08, '#3c32222c')
        damp.addColorStop(1, '#14100ac8')
        c.fillStyle = damp
        c.fillRect(x, top, 9, H - top)
      }
    }
    for (let i = 0; i < 700; i++) if (!relief) soft('#10120a58', r() * W, H - r() ** 3 * S * .55, 2 + r() * 9)
    // Shoulders and hands have darkened a band at counter height.
    if (!relief) for (let i = 0; i < 90; i++) soft('#3a2a1822', r() * W, H - S * (.75 + r() * .5), 14 + r() * 44)
    // Flaked patches, thickest low down: grey render inside a pale lifted edge.
    for (let i = 0; i < 16; i++) {
      const cx = r() * W, cy = i < 10 ? H - r() * S * .8 : r() * H, size = 8 + r() ** 2 * 62
      const points: [number, number][] = []
      let reach = 1
      for (let j = 0; j < 46; j++) {
        // The edge wanders, with small bites out of it.
        reach = Math.max(.5, Math.min(1.15, reach + (r() - .5) * .32))
        const a = j / 46 * Math.PI * 2, d = size * reach * (.9 + r() * .2)
        points.push([cx + Math.cos(a) * d * 1.3, cy + Math.sin(a) * d * .75])
      }
      const trace = (dy: number) => {
        c.beginPath()
        points.forEach(([x, y], j) => j ? c.lineTo(x, y + dy) : c.moveTo(x, y + dy))
        c.closePath()
      }
      trace(2.5)
      c.fillStyle = relief ? flake.rise : flake.lip
      c.fill()
      trace(0)
      c.fillStyle = relief ? '#404040' : flake.core
      c.fill()
      c.save()
      c.clip()
      for (let j = 0; j < size * 5; j++) {
        c.fillStyle = j % 2 ? (relief ? '#202020' : '#3a342866') : (relief ? '#707070' : '#a29a8666')
        c.fillRect(cx + (r() - .5) * size * 2.6, cy + (r() - .5) * size * 1.6, 1 + r() * 3, 1 + r() * 3)
      }
      c.restore()
    }
    // Cracks wander down from the ceiling and out of the patches.
    for (let i = 0; i < 9; i++) {
      let x = r() * W, y = i % 2 ? 0 : r() * H
      c.strokeStyle = relief ? '#202020' : '#2a241a90'
      c.lineWidth = .7 + r() * 1.3
      c.beginPath()
      c.moveTo(x, y)
      for (let j = 0; j < 14; j++) c.lineTo(x += (r() - .5) * 34, y += r() * 24)
      c.stroke()
    }
    for (let i = 0; i < W * H / 90; i++) {
      c.fillStyle = i % 2 ? (relief ? '#c0c0c030' : '#fff8e41c') : (relief ? '#60606030' : '#1c140c24')
      c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2)
    }
  })
  const bumpMap = paint(true)
  bumpMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map: paint(false), bumpMap, bumpScale: 1.4, roughness: .94 })
}

// Grime gathered where a surface meets another: dark along the lower edge of the strip, fading out.
function crease(length: number) {
  const map = canvasMap(256, 32, c => {
    const r = random(Math.round(length * 100))
    const fade = c.createLinearGradient(0, 0, 0, 32)
    fade.addColorStop(0, '#0c090500')
    fade.addColorStop(1, '#0c0905e0')
    c.fillStyle = fade
    c.fillRect(0, 0, 256, 32)
    for (let i = 0; i < 240; i++) {
      c.fillStyle = i % 5 ? '#14100a90' : '#8a7c5a80'
      c.fillRect(r() * 256, 32 - r() ** 3 * 14, 1 + r() * 3, 1 + r() * 2)
    }
  })
  const strip = new T.Mesh(new T.PlaneGeometry(length, .09), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  strip.raycast = () => {}
  return strip
}

export function room(g: T.Group, back: number) {
  const floor = concreteFloor()
  floor.color.set('#857c6c')
  floor.roughness = .55
  box(g, [0, -.04, back / 2], [3.3, .08, -back], floor)
  // The left wall is limewash, much paler than the rest.
  const depth = -back
  box(g, [-1.71, 1.3, back / 2], [.12, 2.6, depth], limewash(depth, '#b2ad9d', 7))
  box(g, [1.71, 1.3, back / 2], [.12, 2.6, depth], limewash(depth, '#6e695c', 8))
  box(g, [-1.36, 1.3, back - .06], [.82, 2.6, .12], limewash(.82, '#a9a494', 9))
  box(g, [.86, 1.3, back - .06], [1.82, 2.6, .12], limewash(1.82, '#69655a', 11))
  box(g, [-.5, 2.35, back - .06], [.9, .5, .12], limewash(.9, '#605c52', 13))
  box(g, [0, 2.66, (back - .12) / 2], [3.54, .12, -back + .12], plaster('#4a4338', 9))

  // Grime in the angles of floor and wall.
  for (const [length, x, z, yaw] of [[depth, -1.648, back / 2, Math.PI / 2], [depth, 1.648, back / 2, -Math.PI / 2],
    [.7, -1.3, back + .002, 0], [1.6, .86, back + .002, 0]]) {
    place(g, crease(length), x, .045, z, yaw)
    const flat = place(g, new T.Group(), x, .0035, z, yaw)
    const laid = crease(length)
    laid.rotation.x = -Math.PI / 2
    laid.position.z = .045
    flat.add(laid)
  }
  // A cement skirting, broken away in places.
  const cement = plaster('#5c574b', 14, 2.4), r = random(391)
  for (const x of [-1.642, 1.642]) for (let z = -.02; z > back + .1;) {
    const run = .14 + r() * .3, h = .075 + r() * .025
    box(g, [x, h / 2, z - run / 2], [.018, h, Math.min(run, z - back) - .008], cement)
    z -= run
  }

  // Trodden scraps, grit and rice spilt across the floor, and the dark stains by the passage mouth.
  const q = random(777), at = new T.Object3D(), tone = new T.Color()
  const bits = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ roughness: .9 }), 520)
  for (let i = 0; i < 520; i++) {
    const rice = i < 340, scrap = i >= 480
    at.position.set(rice ? .05 - q() ** 2 * 1.2 : -1.6 + q() * 1.7, .0015, rice ? -.75 - q() ** 2 * .8 : -.05 - q() * depth * .95)
    if (rice) at.scale.set(.008, .003, .0035)
    else if (scrap) at.scale.set(.012 + q() * .035, .0015, .01 + q() * .025)
    else at.scale.set(.004 + q() * .012, .003, .004 + q() * .01)
    at.rotation.y = q() * 6.3
    at.updateMatrix()
    bits.setMatrixAt(i, at.matrix)
    bits.setColorAt(i, tone.set(rice ? '#cfc8ae' : scrap ? ['#b9b19a', '#8a4a30', '#7a6a48'][i % 3] : ['#2a261e', '#6a604c', '#17140f'][i % 3]))
  }
  bits.raycast = () => {}
  g.add(bits)
  const stain = canvasMap(256, 256, c => {
    const s = random(778)
    for (let i = 0; i < 70; i++) {
      const x = 40 + s() * 176, y = 40 + s() * 176, reach = 6 + s() ** 2 * 34
      const spot = c.createRadialGradient(x, y, 0, x, y, reach)
      spot.addColorStop(0, '#0a080488')
      spot.addColorStop(.7, '#0a080430')
      spot.addColorStop(1, '#0a080400')
      c.fillStyle = spot
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
  })
  const marks = new T.MeshStandardMaterial({ map: stain, transparent: true, depthWrite: false, roughness: .35 })
  for (const [x, z, size] of [[-.55, -1.75, 1], [-.75, -.55, .8], [-.25, -1, .65]]) {
    const mark = place(g, new T.Mesh(new T.PlaneGeometry(size, size), marks), x, .002, z, x * 7)
    mark.rotation.set(-Math.PI / 2, 0, x * 7)
  }

  // Old electrics on the pale wall: a porcelain switch, its conduit and saddles, and sagging flex.
  const brown = glossy({ color: '#2c1c12' }, .25), pipe = glossy({ color: '#5c594c' }, .25)
  box(g, [-1.642, 1.32, -.16], [.016, .13, .09], '#4a3020')
  rod(g, [-1.64, 1.32, -.16], [-1.61, 1.32, -.16], .026, brown, 16)
  rod(g, [-1.61, 1.32, -.16], [-1.59, 1.335, -.16], .006, brown, 8)
  rod(g, [-1.638, 1.385, -.16], [-1.638, 2.48, -.16], .009, pipe, 10)
  rod(g, [-1.638, 2.48, -.16], [-1.638, 2.5, back + .05], .009, pipe, 10)
  for (const y of [1.5, 1.95, 2.4]) box(g, [-1.64, y, -.16], [.01, .012, .036], '#7a7668')
  wire(g, [[-1.638, 2.48, -.16], [-1.6, 2.2, -.42], [-1.63, 2.36, -.8], [-1.6, 2.3, -1.1], [-1.64, 2.5, -1.45]], .0045, '#15120e')
}
