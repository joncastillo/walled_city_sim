// Dirt, damp and rubbing multiplied over one painted wall, laid out to what stands against that wall. The wall's
// own paint repeats; this layer does not, and it puts each mark where the room would make it. It only darkens,
// takes no baked light and adds no shape. What stands where is the caller's to say.
import * as T from 'three'
import { canvasMap, random } from '../module'

type Point = [x: number, z: number]
// A stretch of the wall, in metres along it from its first end.
type Stretch = { from: number, to: number }
export type WallWear = {
  // The foot of the wall on the plan, 'out' metres clear of the painted face, and the room's floor and height.
  from: Point, to: Point, out: number, floor: number, height: number, seed: number,
  // Furniture backed against the wall, with the height of its top: dust settles round it and its corners knock.
  against?: (Stretch & { top: number })[],
  // Where people sit and sleep against the wall: hair and shoulders leave grease between these two heights.
  rubbed?: (Stretch & { low: number, high: number })[],
  // The underside of a shelf fixed to the wall: a line of dust and cobweb under it.
  ledges?: (Stretch & { at: number })[],
  // Iron fixed into the plaster, as [along, up]: each bleeds rust down the paint.
  fixings?: [along: number, up: number][],
  // A beam bearing on the wall, with the height of its underside: soot under it and a crack from the bearing.
  beams?: (Stretch & { soffit: number })[],
  // Corners that take damp from an outside wall, and how far along the bloom reaches.
  damp?: { at: number, reach: number }[],
}

const grease = '92,62,44', dust = '70,56,40', soot = '44,38,30', rust = '118,62,24', water = '104,76,48', mould = '30,32,26'

export function wallWear(parent: T.Object3D, wear: WallWear) {
  const { from, to, out, floor, height, seed, against = [], rubbed = [], ledges = [], fixings = [], beams = [], damp = [] } = wear
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]), dx = (to[0] - from[0]) / length, dz = (to[1] - from[1]) / length
  const scale = Math.min(400, 2048 / Math.max(length, height))
  const map = canvasMap(Math.round(length * scale), Math.round(height * scale), c => {
    const r = random(seed)
    // Drawn in metres: x along the wall, y up from the floor.
    c.scale(scale, -scale)
    c.translate(0, -height)
    const blot = (x: number, y: number, wide: number, tall: number, tone: string, alpha: number) => {
      c.save()
      c.translate(x, y)
      c.scale(wide, tall)
      const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      fade.addColorStop(0, `rgba(${tone},${alpha})`)
      fade.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = fade
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    // A run down the paint: widest and darkest where it starts, wandering a little, fading to nothing.
    const run = (x: number, top: number, long: number, wide: number, tone: string, alpha: number) => {
      const steps = 10, left: Point[] = [], right: Point[] = []
      let drift = 0
      for (let k = 0; k <= steps; k++) {
        const t = k / steps, half = wide / 2 * (1 - t * .6)
        drift += (r() - .5) * wide * .5
        left.push([x + drift - half, top - long * t])
        right.push([x + drift + half, top - long * t])
      }
      const fade = c.createLinearGradient(0, top, 0, top - long)
      fade.addColorStop(0, `rgba(${tone},${alpha})`)
      fade.addColorStop(.35, `rgba(${tone},${alpha * .6})`)
      fade.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = fade
      c.beginPath()
      for (const [i, p] of [...left, ...right.reverse()].entries()) i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])
      c.fill()
    }
    // A broken hairline that wanders from a point, thinning as it goes.
    const crack = (x: number, y: number, turn: number, steps: number) => {
      c.strokeStyle = 'rgba(40,28,22,.6)'
      for (let k = 0; k < steps; k++) {
        c.lineWidth = .0035 * (1 - k / (steps + 4))
        c.beginPath()
        c.moveTo(x, y)
        turn += (r() - .5) * .8
        x += Math.cos(turn) * .04
        y += Math.sin(turn) * .04
        c.lineTo(x, y)
        // Here and there the line skips, as a hair crack does under paint.
        if (r() > .12) c.stroke()
      }
    }

    // Broad uneven film, so the repeat of the paint beneath does not read along a long wall.
    for (let i = 0; i < length * 4; i++) blot(r() * length, r() * height, .3 + r() * .6, .25 + r() * .5, dust, .04 + r() * .08)
    // Cooking smoke settles thickest in the top corners.
    for (const x of [0, length]) for (let i = 0; i < 5; i++) blot(x, height - r() * .25, .25 + r() * .35, .2 + r() * .3, soot, .12 + r() * .1)
    // Condensation runs from under the ceiling, a few long, most short.
    for (let i = 0; i < length * 3; i++) run(r() * length, height - r() * .3, .15 + r() * r() * 1.1, .006 + r() * .014, water, .1 + r() * .18)

    for (const { from, to, soffit } of beams) {
      const mid = (from + to) / 2, wide = to - from
      // Soot and web gather in the still air under the beam, and water finds its edges.
      for (let i = 0; i < 6; i++) blot(mid + (r() - .5) * wide * 1.6, soffit - r() * .12, wide * (.5 + r() * .6), .05 + r() * .12, soot, .14 + r() * .12)
      for (const x of [from, to]) run(x + (r() - .5) * .02, soffit, .3 + r() * .5, .01 + r() * .01, water, .22)
      // The wall has cracked from the bearing, down and away to either side.
      crack(from, soffit, -Math.PI * .68, 14 + Math.floor(r() * 8))
      crack(to, soffit, -Math.PI * .3, 8 + Math.floor(r() * 6))
    }

    for (const { at, reach } of damp) {
      const side = at < length / 2 ? 1 : -1
      // Water comes through the outside corner: brown tide marks, one inside another, each with a hard rim.
      for (let i = 0; i < 5; i++) {
        const x = at + side * r() * r() * reach * .7, y = r() < .5 ? r() * .9 : height - r() * .9, size = .1 + r() * .22, turn = r() * 7
        const edge = Array.from({ length: 18 }, (_, k): Point => {
          const a = turn + k / 18 * Math.PI * 2, d = size * (.75 + r() * .4)
          return [x + Math.cos(a) * d * .8, y + Math.sin(a) * d * 1.25]
        })
        c.beginPath()
        edge.forEach((p, k) => k ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))
        c.closePath()
        c.fillStyle = `rgba(${water},.1)`
        c.fill()
        c.strokeStyle = `rgba(${water},${.22 + r() * .16})`
        c.lineWidth = .004 + r() * .005
        c.lineJoin = 'round'
        c.stroke()
      }
      // Black mould in pin-head colonies, thickest in the corner itself, at the floor and under the ceiling.
      for (let i = 0; i < 1400; i++) {
        const along = r() * r() * reach, up = r()
        const y = up < .45 ? r() * r() * 1.1 : up < .8 ? height - r() * r() * .9 : r() * height
        c.fillStyle = `rgba(${mould},${(.2 + r() * .45) * (1 - along / reach)})`
        c.beginPath()
        c.arc(at + side * along, y, .0012 + r() * r() * .0045, 0, 7)
        c.fill()
      }
      for (let i = 0; i < 8; i++) blot(at + side * r() * reach * .3, r() < .5 ? r() * .6 : height - r() * .6, .08 + r() * .16, .15 + r() * .3, mould, .1 + r() * .12)
    }

    for (const { from, to, top } of against) {
      // Dust settles in the still air round furniture that is never moved, and the mop slops up beside its feet.
      for (const x of [from, to]) for (let y = 0; y < top; y += .09) blot(x + (r() - .5) * .03, y + r() * .05, .03 + r() * .05, .06 + r() * .06, dust, .1 + r() * .12)
      for (let x = from; x < to; x += .09) blot(x + r() * .05, top + .01 + r() * .03, .06 + r() * .06, .025 + r() * .04, dust, .1 + r() * .1)
      // Its top corners have knocked the paint each time it was shifted.
      for (const x of [from, to]) for (let i = 0; i < 5; i++) {
        const y = top - r() * .1, long = .015 + r() * .05
        c.fillStyle = `rgba(48,36,30,${.25 + r() * .3})`
        c.fillRect(x - long / 2 + (r() - .5) * .03, y, long, .002 + r() * .003)
      }
    }

    for (const { from, to, low, high } of rubbed) {
      const wide = to - from, tall = high - low
      // A head or a back, in the two or three places people settle, and thinner grease between them.
      for (let i = 0; i < wide * 9; i++) blot(from + r() * wide, low + tall * (.25 + r() * .6), .07 + r() * .12, .06 + r() * .1, grease, .05 + r() * .08)
      for (let seat = 0; seat < Math.max(2, Math.round(wide * 1.4)); seat++) {
        const x = from + wide * (.12 + r() * .76)
        for (let i = 0; i < 7; i++) blot(x + (r() - .5) * .18, low + tall * (.55 + r() * .35), .06 + r() * .09, .05 + r() * .07, grease, .1 + r() * .1)
        // Short polished strokes where cloth has rubbed sideways.
        c.lineWidth = .003
        for (let i = 0; i < 14; i++) {
          const sx = x + (r() - .5) * .34, sy = low + tall * (.2 + r() * .6), long = .03 + r() * .1
          c.strokeStyle = `rgba(${grease},${.1 + r() * .16})`
          c.beginPath()
          c.moveTo(sx, sy)
          c.quadraticCurveTo(sx + long / 2, sy + (r() - .5) * .012, sx + long, sy + (r() - .5) * .01)
          c.stroke()
        }
      }
    }

    for (const { from, to, at } of ledges) {
      // Dust and web hang in the angle under a shelf; nothing wipes there.
      for (let x = from; x < to; x += .05) {
        const ends = Math.min(1, (x - from) / .1, (to - x) / .1)
        blot(x + r() * .03, at - .008 - r() * .02, .04 + r() * .04, .012 + r() * .022, soot, (.16 + r() * .16) * ends)
      }
      for (let i = 0; i < (to - from) * 3; i++) run(from + .06 + r() * (to - from - .12), at - .01, .06 + r() * .22, .004 + r() * .008, dust, .14 + r() * .12)
    }

    for (const [x, y] of fixings) {
      // Rust blooms round the iron and bleeds down from it.
      blot(x, y, .022 + r() * .012, .022 + r() * .012, rust, .5)
      blot(x, y - .03, .03 + r() * .02, .06 + r() * .04, rust, .2)
      run(x + (r() - .5) * .006, y, .22 + r() * .4, .008 + r() * .008, rust, .4 + r() * .15)
      if (r() < .6) run(x + (r() - .5) * .02, y - .01, .08 + r() * .15, .004 + r() * .004, rust, .3)
    }

    // Fly specks, thickest high up where the light hangs.
    for (let i = 0; i < length * 60; i++) {
      c.fillStyle = `rgba(36,28,20,${.3 + r() * .4})`
      c.beginPath()
      c.arc(r() * length, height * (1 - r() * r() * .7), .0008 + r() * .0016, 0, 7)
      c.fill()
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  map.anisotropy = 8

  // One sheet, just clear of the paint, facing into the room.
  const at = (s: number, y: number) => [from[0] + dx * s + dz * out, floor + y, from[1] + dz * s - dx * out]
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute([at(length, 0), at(0, 0), at(0, height), at(length, height)].flat(), 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute([1, 0, 0, 0, 0, 1, 1, 1], 2))
  shape.setIndex([0, 1, 2, 0, 2, 3])
  const skin = new T.Mesh(shape, new T.MeshBasicMaterial({ map, transparent: true, premultipliedAlpha: true,
    blending: T.MultiplyBlending, depthWrite: false, toneMapped: false, fog: false, side: T.DoubleSide }))
  skin.userData.excludeFromBake = true
  parent.add(skin)
  return skin
}
