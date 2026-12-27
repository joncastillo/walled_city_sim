import { tag } from '../../../../engine/tag'
import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { glow, random, rod } from '../../../../engine/objects'

// A stair doorway: bare concrete steps climbing into the dark between two shops or flats. Built in the frame of an
// opening: origin at the middle of its foot, +z into the building, +x along the wall. Metres. Nobody climbs it.
let finishes: { concrete: T.Material, nosing: T.Material, dark: T.Material } | undefined

// Cast concrete with grit, pits, a few damp stains and dirt trodden in. It repeats without seams.
function grain(base: string, seed: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed), size = 256
    c.fillStyle = base
    c.fillRect(0, 0, size, size)
    const wrapped = (x: number, y: number, draw: (x: number, y: number) => void) => {
      for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) draw(x + dx, y + dy)
    }
    for (let i = 0; i < 46; i++) {
      const x = r() * size, y = r() * size, wide = 8 + r() * 34, ink = r() < .7 ? '40,34,24' : '190,184,168', strength = .08 + r() * .16
      wrapped(x, y, (px, py) => {
        const fade = c.createRadialGradient(px, py, 0, px, py, wide)
        fade.addColorStop(0, `rgba(${ink},${strength})`)
        fade.addColorStop(1, `rgba(${ink},0)`)
        c.fillStyle = fade
        c.fillRect(px - wide, py - wide, wide * 2, wide * 2)
      })
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = r() < .6 ? `rgba(30,26,20,${.15 + r() * .4})` : `rgba(210,204,190,${.1 + r() * .25})`
      c.fillRect(r() * size, r() * size, 1 + r() * 2, 1 + r() * 2)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, roughness: .95 })
}

export function stairwell(room: T.Group, width: number, number: string) {
  finishes ??= { concrete: grain('#77736a', 411), nosing: grain('#a39e90', 412), dark: new T.MeshBasicMaterial({ color: '#050506' }) }
  const { concrete, nosing, dark } = finishes
  const put = (size: T.Vector3Tuple, at: T.Vector3Tuple, material: T.Material) => {
    const m = new T.Mesh(new T.BoxGeometry(...size), material)
    m.position.set(...at)
    room.add(material === nosing ? tag(m, 'stairs') : m)
    return m
  }
  const rise = .2, going = .24, clear = width - .08, r = random(413)
  for (let k = 0; k < 10; k++) {
    const z = .1 + k * going, top = (k + 1) * rise
    tag(put([clear, top, going], [0, top / 2, z + going / 2], concrete), 'stairs')
    // The edge of each tread is worn pale and uneven, most in the middle.
    put([clear * (.55 + r() * .3), .022, .045], [(r() - .5) * .08, top - .009, z + .019], nosing)
  }
  for (const side of [-1, 1]) put([.04, 3, 2.55], [side * (width / 2 - .02), 1.5, 1.275], concrete)
  put([clear, 3, .04], [0, 1.5, 2.54], dark)
  // A low lintel over the doorway, and jambs a hand proud of the wall.
  put([width + .1, .86, .16], [0, 2.53, .03], concrete)
  for (const side of [-1, 1]) put([.07, 2.1, .12], [side * (width / 2 + .005), 1.05, 0], concrete)
  // Grit and paper swept into the tread corners, and a surface conduit clipped up the wall to the bulb.
  const grit = new T.MeshStandardMaterial({ color: '#2e2a22', roughness: 1 }), scrap = new T.MeshStandardMaterial({ color: '#9b9582', roughness: .9 })
  for (let k = 0; k < 10; k++) {
    const y = k * rise + .006, z = .1 + k * going
    for (const s of [-1, 1]) put([.07 + r() * .08, .012 + r() * .014, .09 + r() * .07], [s * (clear / 2 - .06), y + rise, z + going - .07], grit)
    if (r() < .55) put([.07 + r() * .05, .004, .05 + r() * .03], [(r() - .5) * clear * .7, (k + 1) * rise + .003, z + .1 + r() * .08], scrap).rotation.y = r() * 3
  }
  const run = -width / 2 + .055
  rod(room, [run, 1.35, .09], [run, 2.3, 1.1], .012, '#8a887c', 6)
  rod(room, [run, 1.35, .09], [run, .05, .09], .012, '#8a887c', 6)
  put([.05, .13, .09], [run, 1.35, .09], new T.MeshStandardMaterial({ color: '#6d6b60', roughness: .7 }))
  const rail = width / 2 - .09
  rod(room, [rail, .95, .12], [rail, 2.85, 2.4], .018, '#4b443a')
  for (const k of [0, 4, 8]) rod(room, [rail, (k + 1) * rise, .1 + k * going + .05], [rail, .95 + k * going * rise / going + .02, .1 + k * going + .05], .012, '#4b443a')
  // One weak bulb well up the flight.
  put([.06, .08, .06], [-width / 2 + .08, 2.3, 1.1], glow('#ffb45e', 1.6))
  const bulb = new T.PointLight('#ffac55', 1.2, 3.2, 1.6)
  bulb.position.set(-width / 2 + .18, 2.25, 1.1)
  room.add(bulb)
  // Tin letter boxes screwed up beside the doorway, one column, each with its slot and a number card.
  const tin = [new T.MeshStandardMaterial({ color: '#4e6358', roughness: .6, metalness: .3 }), new T.MeshStandardMaterial({ color: '#7a756a', roughness: .6, metalness: .3 })]
  for (let i = 0; i < 4; i++) {
    const x = -width / 2 - .2 + (r() - .5) * .015, y = 1.02 + i * .2
    put([.2, .17, .07], [x, y, -.095], tin[i % 2])
    put([.13, .014, .004], [x, y + .04, -.132], dark)
    put([.07, .04, .004], [x, y - .035, -.132], scrap)
  }
  // The stair number in red brush paint over the door.
  const paint = new T.MeshStandardMaterial({ roughness: .9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, emissive: '#ffffff', emissiveIntensity: .45, map: canvasMap(128, 128, c => {
    // A patch of old whitewash behind the figures, so they read in the dim lane.
    c.fillStyle = 'rgba(206,196,168,.85)'
    c.fillRect(10, 22, 108, 92)
    c.fillStyle = '#a3271c'
    c.font = 'bold 82px serif'
    c.textAlign = 'center'
    c.fillText(number, 64, 92)
    c.globalAlpha = .7
    c.fillRect(46, 90, 4, 26)
  }) })
  paint.emissiveMap = paint.map
  const mark = new T.Mesh(new T.PlaneGeometry(.3, .3), paint)
  // The frame's +x runs to the left as seen from outside.
  mark.position.set(0, 2.32, -.058) // on the lintel: the wall beside the door hides it from up the lane
  mark.rotation.y = Math.PI
  room.add(mark)
}
