// What has gathered on the far block since it went up: floor lips, rain stains, air conditioners, drain branches,
// slack cables, rooms with the light on, window surrounds, roof parapets and pipe fixings. Placement and colours
// are inferred from the street photographs.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { windowAircons } from '../../../../../components/household/window-aircon'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'

// One flat of the block: its centre, the floor it stands on, the face of its wall, and whether it is a plain repair.
export type Flat = { x: number, y: number, z: number, patched: boolean,
  window?: { dx: number, width: number, finish: T.Material } }
// One column's roof: its centre, the top of its roof slab, the face of its wall, and its paint.
export type Roof = { x: number, y: number, z: number, finish: T.Material }

// Jambs and head standing proud of the glass, so the window sits back in the wall, and the thin painted frame.
function windowSurround(g: T.Group, x: number, y: number, z: number, width: number, finish: T.Material) {
  for (const side of [-1, 1]) box(g, [x + side * (width / 2 + .035), y + 1.625, z + .065], [.07, 1.34, .13], finish)
  box(g, [x, y + 2.34, z + .075], [width + .2, .09, .15], finish)
  for (const side of [-1, 1]) box(g, [x + side * width / 6, y + 1.61, z + .11], [.035, 1.33, .03], '#777766')
  box(g, [x, y + .975, z + .11], [width, .045, .03], '#777766')
}

// The thin concrete hood over a window, tipped to throw the rain clear.
function windowHood(g: T.Group, x: number, y: number, z: number, width: number, concrete: T.Material) {
  box(g, [x, y + 2.415, z + .17], [width + .34, .05, .36], concrete).rotation.x = .12
}

// The parapet round the front of a roof, its coping, and the deck's overflow spout.
function parapet(g: T.Group, { x, y, z, finish }: Roof, concrete: T.Material) {
  const front = z + 1.15, back = z - 2.6
  box(g, [x, y + .37, front], [3.36, .74, .11], finish)
  box(g, [x, y + .765, front], [3.38, .06, .18], concrete)
  for (const side of [-1, 1]) {
    const at = x + side * 1.625, length = front - .055 - back
    box(g, [at, y + .37, back + length / 2], [.11, .74, length], finish)
    box(g, [at, y + .765, back + (length - .035) / 2], [.14, .06, length - .035], concrete)
  }
  rod(g, [x + 1.34, y + .06, front - .02], [x + 1.34, y + .025, front + .2], .035, '#4d5450', 6)
}

// The welded window cage a family bolts out from a bare wall, with its tin lid and whatever is stood in it.
function windowCage(g: T.Group, r: () => number, x: number, y: number, z: number, width: number) {
  const iron = ['#4b3a2e', '#39413b', '#57473a'][Math.floor(r() * 3)], reach = .28 + r() * .22
  const low = y + .86, high = y + 2.36, left = x - width / 2 - .05, right = x + width / 2 + .05
  for (const at of [low, low + .5, high]) {
    rod(g, [left, at, z + reach], [right, at, z + reach], .016, iron, 4)
    for (const side of [left, right]) rod(g, [side, at, z], [side, at, z + reach], .016, iron, 4)
  }
  const bars = Math.round(width / .14)
  for (let k = 0; k <= bars; k++) {
    const at = left + (right - left) * k / bars
    rod(g, [at, low, z + reach], [at, high, z + reach], .009, iron, 4)
  }
  box(g, [x, low - .01, z + reach / 2], [right - left, .03, reach], '#4c4438')
  const lid = box(g, [x, high + .08, z + reach / 2], [right - left + .12, .025, reach + .16], '#6f7168')
  lid.rotation.x = .24
  for (let k = 0; k < 3; k++) {
    if (r() < .45) continue
    const at = left + .18 + r() * (right - left - .36), tall = .13 + r() * .2
    box(g, [at, low + tall / 2, z + reach - .13], [.14 + r() * .2, tall, .18], ['#8a4a2c', '#a39a84', '#2f4d66', '#46603a'][Math.floor(r() * 4)])
  }
}

// Four strips side by side: black rain runs, rust, green damp and pale lime weeping.
function stainMap() {
  return canvasMap(512, 256, c => {
    const r = random(4471)
    ;['22,22,18', '104,52,24', '44,58,36', '214,208,190'].forEach((ink, strip) => {
      const left = strip * 128
      for (let i = 0; i < 70; i++) {
        const x = left + 12 + r() * 104, width = 1 + r() * r() * 9, reach = 30 + r() * r() * 220
        const run = c.createLinearGradient(0, 0, 0, reach)
        run.addColorStop(0, `rgba(${ink},${.18 + r() * .42})`)
        run.addColorStop(1, `rgba(${ink},0)`)
        c.fillStyle = run
        c.fillRect(x - width / 2, 0, width, reach)
      }
      // The water gathers along the edge it falls from.
      for (let i = 0; i < 160; i++) {
        c.fillStyle = `rgba(${ink},${.1 + r() * .25})`
        c.beginPath(); c.arc(left + 14 + r() * 100, r() * r() * 26, 1 + r() * 6, 0, 7); c.fill()
      }
    })
  })
}

// Four rooms seen through a window: a tube over a curtain, a bare bulb, a shelf of things and a hung wash.
function roomMap() {
  return canvasMap(512, 256, c => {
    const r = random(5209)
    ;['#b9c4a8', '#d79b52', '#c7a96d', '#9fb4ad'].forEach((wall, room) => {
      const left = room * 128
      const shade = c.createLinearGradient(0, 0, 0, 256)
      shade.addColorStop(0, wall); shade.addColorStop(1, '#2b2720')
      c.fillStyle = shade; c.fillRect(left, 0, 128, 256)
      c.fillStyle = room === 1 ? '#ffe2ae' : '#f2fbe9'
      if (room === 1) { c.beginPath(); c.arc(left + 70, 58, 9, 0, 7); c.fill() } else c.fillRect(left + 22, 30, 84, 7)
      c.fillStyle = room % 2 ? '#6d3b2a99' : '#3d5a5299'
      const fold = room % 2 ? 74 : 6
      for (let k = 0; k < 5; k++) c.fillRect(left + fold + k * 10, 14, 6 + r() * 3, 170 + r() * 50)
      for (let k = 0; k < 14; k++) {
        c.fillStyle = `rgba(${30 + r() * 80},${24 + r() * 50},${18 + r() * 40},.85)`
        const w = 8 + r() * 20, h = 10 + r() * 30
        c.fillRect(left + 6 + r() * 92, (room === 2 ? 110 + (k % 2) * 62 : 190 + r() * 30) - h / 2, w, h)
      }
      c.fillStyle = '#241f19'
      c.fillRect(left + 62, 0, 4, 256)
    })
  })
}

// A plane showing one quarter of an atlas, placed in the block.
function quarter(width: number, height: number, strip: number, x: number, y: number, z: number) {
  const plane = new T.PlaneGeometry(width, height)
  const uv = plane.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setX(i, (strip + uv.getX(i)) / 4)
  return plane.translate(x, y, z)
}

export function dressBlock(g: T.Group, flats: Flat[], roofs: Roof[], concrete: T.Material) {
  const r = random(8123), hood = random(6121), runs = random(2939)
  const stains: T.BufferGeometry[] = [], rooms: T.BufferGeometry[] = []
  const aircon = windowAircons(true)
  const pipe = '#4d5450', rust = '#6a4330', cable = '#161713'
  for (const roof of roofs) {
    parapet(g, roof, concrete)
    // Rain runs off the coping and, darker, from under the spout.
    const tall = .45 + runs() * .25
    stains.push(quarter(3.2, tall, runs() < .6 ? 0 : 3, roof.x, roof.y + .735 - tall / 2, roof.z + 1.208))
    // The slab is .28 thick; the green run stops at its lower edge.
    stains.push(quarter(.3, .28, 2, roof.x + 1.34, roof.y - .14, roof.z + 1.224))
  }
  for (const [i, flat] of flats.entries()) {
    const { x, y, z, patched } = flat
    let cooled = false
    // The floor slab shows its edge, and the rain runs off it down the storey below.
    box(g, [x, y - .03, z + .02], [3.4, .15, .1], concrete)
    if (y > 0) stains.push(quarter(3.3, .7 + r() * 1.5, r() < .55 ? 0 : r() < .5 ? 2 : 3, x, 0, z + .004))
    if (y > 0) {
      const last = stains[stains.length - 1]
      last.computeBoundingBox()
      last.translate(0, y - .1 - last.boundingBox!.max.y, 0)
    }
    // Narrow runs beside the window, where the frame rusts and the wall shows between the cages.
    for (const side of [-1, 1]) if (r() < .5)
      stains.push(quarter(.26, 1 + r() * 1.3, r() < .6 ? 1 : 0, x + side * 1.55, y + 1.5 + r() * .4, z + .006))
    if (r() < .2) {
      cooled = true
      const unit = aircon(i * 37 + 5, r() < .5 ? 'dirty' : 'used')
      unit.scale.set(.82, .82, .7)
      const ax = x + (r() < .5 ? -1 : 1) * (.55 + r() * .5), ay = y + (patched ? 2.45 : 2.27)
      unit.position.set(ax, ay, z + .29)
      g.add(unit)
      for (const dx of [-.24, .24]) rod(g, [ax + dx, ay - .46, z + .01], [ax + dx, ay - .21, z + .36], .012, rust, 4)
      stains.push(quarter(.5, 1.5, 1, ax, ay - .96, z + .005))
    }
    // A waste pipe joins the stack at the right of the column.
    if (r() < .38) {
      const at = y + .34 + r() * .3, from = x + .2 + r() * .9
      rod(g, [from, at + .08, z + .09], [x + 1.66, at, z + .16], .036, r() < .5 ? pipe : rust, 6)
      rod(g, [from, at + .08, z + .09], [from, at + .42, z + .05], .036, pipe, 6)
      stains.push(quarter(.34, .9, 2, from, at - .4, z + .005))
    }
    if (!patched && r() < .3) {
      const bay = Math.floor(r() * 4)
      rooms.push(quarter(.6, 1.18, Math.floor(r() * 4), x + (bay - 1.5) * .69, y + 1.22, z + .108))
    }
    if (flat.window) {
      const { dx, width, finish } = flat.window
      windowSurround(g, x + dx, y, z, width, finish)
      if (r() < .35) rooms.push(quarter(width / 3 - .07, 1.22, Math.floor(r() * 4), x + dx + (i % 3 - 1) * width / 3, y + 1.6, z + .097))
      // A cage brings its own tin lid; an air conditioner leaves no room for a hood.
      if (r() < .65) windowCage(g, r, x + dx, y, z, width)
      else if (!cooled && hood() < .75) windowHood(g, x + dx, y, z, width, concrete)
    }
    if (r() < .24) {
      // A slack run of television or power cable to the next flat or two.
      const from: [number, number, number] = [x - 1.66, y + 2.6 + r() * .3, z + .22]
      const span = 2.5 + r() * 4, drop = .25 + r() * .7, rise = (r() - .5) * 2
      const to: [number, number, number] = [from[0] + span, from[1] + rise, z + 1.25]
      const sag = (t: number): [number, number, number] => [from[0] + span * t, from[1] + rise * t - drop * 4 * t * (1 - t),
        from[2] + (to[2] - from[2]) * t]
      wire(g, [from, sag(.25), sag(.5), sag(.75), to], .011, cable)
    }
  }
  const wash = new T.Mesh(mergeGeometries(stains)!, new T.MeshLambertMaterial({
    map: stainMap(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  }))
  const lit = new T.Mesh(mergeGeometries(rooms)!, new T.MeshBasicMaterial({ map: roomMap(), color: '#cfcfc4' }))
  wash.userData.excludeFromBake = lit.userData.excludeFromBake = true
  g.add(wash, lit)
}
