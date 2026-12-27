import * as T from 'three'
import { box, light, random, rod } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

let flameLook: T.SpriteMaterial | undefined, haloLook: T.SpriteMaterial | undefined, band: T.Material | undefined
const tallow = new T.MeshStandardMaterial({ color: '#e9e0c8', roughness: .55 })
let skin: T.Texture | undefined, cold: T.MeshStandardMaterial | undefined, spilt: T.MeshStandardMaterial | undefined
let lit: T.MeshStandardMaterial | undefined, melt: T.MeshStandardMaterial | undefined
let tin: T.Material | undefined, soot: T.Material | undefined

// Cheap paraffin: clouded patches where it cooled unevenly, with dust and soot caught in it.
function mottle() {
  return skin ??= canvasMap(256, 256, c => {
    const r = random(4211)
    c.fillStyle = '#eee8da'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 500; i++) {
      c.fillStyle = r() < .5 ? '#fffdf630' : '#c9b98a22'
      c.beginPath()
      c.ellipse(r() * 256, r() * 256, 1 + r() * 7, 2 + r() * 16, 0, 0, 7)
      c.fill()
    }
    for (let i = 0; i < 240; i++) {
      c.fillStyle = r() < .7 ? '#6a552f70' : '#1d1710a0'
      c.fillRect(r() * 256, r() * 256, .6 + r() * 1.4, .6 + r())
    }
  })
}
// Wax with no flame on it does not glow.
const unlit = () => cold ??= new T.MeshStandardMaterial({ color: '#d9ceb0', roughness: .42, map: mottle() })
// Spilt wax lies close under a neighbour's flame, so it is a shade duller than the stick.
const set = () => spilt ??= new T.MeshStandardMaterial({ color: '#b9ac8c', roughness: .36, map: mottle() })

// Light soaks into the wax under the flame and fades down the stick. The vertex colours hold back the
// flame's own light close to the lip, which would otherwise burn the wax out to flat white.
function glowing() {
  return lit ??= new T.MeshStandardMaterial({ color: '#d9ceb0', roughness: .4, map: mottle(), vertexColors: true,
    emissive: '#b8601c', emissiveIntensity: .42,
    emissiveMap: canvasMap(128, 256, c => {
      const fade = c.createLinearGradient(0, 0, 0, 256)
      fade.addColorStop(0, '#ffffff')
      fade.addColorStop(.05, '#e0e0e0')
      fade.addColorStop(.16, '#8a8a8a')
      fade.addColorStop(.42, '#343434')
      fade.addColorStop(1, '#101010')
      c.fillStyle = fade
      c.fillRect(0, 0, 128, 256)
      // Thick and thin patches let through more and less of the light.
      const r = random(977)
      for (let i = 0; i < 220; i++) {
        c.fillStyle = r() < .5 ? '#00000024' : '#ffffff12'
        c.beginPath()
        c.ellipse(r() * 128, r() * 256, 1 + r() * 4, 3 + r() * 14, 0, 0, 7)
        c.fill()
      }
    }) })
}
// The pool round the wick: clear, wet and amber, so it shines where the set wax does not.
const molten = () => melt ??= new T.MeshStandardMaterial({ color: '#2a1a08', roughness: .07,
  emissive: '#a85c18', emissiveIntensity: .5,
  // Clearer and brighter at the meniscus, deeper over the middle, with a fleck of burnt wick afloat.
  emissiveMap: canvasMap(128, 128, c => {
    const depth = c.createRadialGradient(64, 64, 4, 64, 64, 62)
    depth.addColorStop(0, '#5c5c5c')
    depth.addColorStop(.65, '#9a9a9a')
    depth.addColorStop(.9, '#e8e8e8')
    depth.addColorStop(1, '#b0b0b0')
    c.fillStyle = depth
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#101010'
    c.beginPath()
    c.ellipse(84, 76, 4, 2.5, .7, 0, 7)
    c.fill()
  }) })

// The lid of an old tin: dull plate with rust freckles and the black ring of earlier candles.
function plate() {
  return tin ??= new T.MeshStandardMaterial({ metalness: .65, roughness: .48, map: canvasMap(128, 128, c => {
    const r = random(617)
    c.fillStyle = '#8d877a'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = r() < .6 ? '#7a421a60' : r() < .5 ? '#2a201870' : '#c9c4b440'
      c.beginPath()
      c.arc(r() * 128, r() * 128, .5 + r() * r() * 6, 0, 7)
      c.fill()
    }
  }) })
}

const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const dome = (t: number) => Math.sqrt(Math.max(0, 1 - t * t))
const BODY = .0119

// Runs of wax that spilled over the lip and set: rounded ribbons that wander and end in a heavy tear.
function spills(height: number, r: () => number) {
  const count = 9, first = r() * 7
  return Array.from({ length: count }, (_, i) => {
    // The first two are the big breaches of the lip, one of them nearly to the foot.
    const big = i < 2
    return { a: first + i * 2.4 + (r() - .5) * .5, wander: r() * 7, big,
      long: Math.min(height - .024, i === 0 ? height : big ? .03 + r() * .045 : .004 + r() * r() * .045),
      wide: big ? .0029 + r() * .0009 : .0015 + r() * .0012,
      fat: big ? .0017 + r() * .0006 : .0008 + r() * .0008 }
  })
}

// One stick of wax: foot, side with its runs, ragged lip, melted cup and the pool in it.
function stick(height: number, r: () => number) {
  const low = tier === 'low', around = low ? 56 : 120, rows = Math.ceil(height / (low ? .0022 : .0011))
  const runs = spills(height, r), lean = r() * Math.PI * 2, phase = [r() * 7, r() * 7, r() * 7]
  // How far a point on the side stands out because of the runs.
  const swell = (a: number, y: number) => {
    let most = 0
    for (const run of runs) {
      const end = height - run.long, tear = run.wide * 1.6, d = y - end
      if (d < -tear) continue
      const off = turn(a - run.a - .09 * Math.sin(y * 170 + run.wander) * Math.min(1, (height - y) / .02)) * BODY
      // The tear swells gently from above and is round underneath.
      const near = d > 0 ? Math.exp(-((d / tear) ** 2)) : 1, close = d < 0 ? dome(-d / tear) : 1
      const wide = run.wide * (1 + .45 * near) * close
      if (wide) most = Math.max(most, run.fat * (.75 + .8 * near) * close * dome(off / wide) ** 1.3)
    }
    return most
  }
  // The lip stands higher away from the draught and is broken down where the big runs went over.
  const lip = (a: number) => Math.cos(a - lean) * .0021 + Math.sin(a * 3 + phase[0]) * .0006 + Math.sin(a * 7 + phase[1]) * .00035
    - runs.reduce((dip, run) => dip + (run.big ? .0022 * Math.exp(-((turn(a - run.a) / .24) ** 2)) : 0), 0)
  // [radius, height, how much the side's shape and the lip move this ring, share of the flame's light held back]
  const rings: [number, number, number, number][] = []
  for (let i = 0; i <= rows; i++) {
    const y = T.MathUtils.lerp(.0046, height - .0012, i / rows)
    rings.push([BODY, y, 1, T.MathUtils.clamp(.1 + (height - y) / .065, .1, 1)])
  }
  rings.push([.0117, height, 1, .09], [.0108, height + .0007, .9, .08], [.0097, height + .0001, .8, .07],
    [.0089, height - .0018, .5, .06], [.0081, height - .0032, .1, .06])
  const wall = rings.length
  rings.push([.0081, height - .0032, 0, 1], [.0055, height - .0036, 0, 1], [.0025, height - .0037, 0, 1], [0, height - .0037, 0, 1])
  const at: number[] = [], uv: number[] = [], tone: number[] = [], index: number[] = []
  for (const [radius, y, shaped, keep] of rings) for (let i = 0; i <= around; i++) {
    const a = i / around * Math.PI * 2
    const top = T.MathUtils.smoothstep(y, height - .014, height - .001)
    const run = shaped ? swell(a, y) : 0
    // A cast stick is never quite round or smooth.
    const uneven = shaped * (.00035 * Math.sin(a * 2 + phase[2] + y * 25) + .00012 * Math.sin(a * 5 + y * 390) * Math.sin(y * 610 + a * 2))
    // The foot spreads unevenly where it was stood in its own hot wax.
    const flare = shaped ? .0046 * Math.exp(-(y - .0046) / .0042) * (1 + .3 * Math.sin(a * 3 + phase[0]) + .18 * Math.sin(a * 7 + phase[1])) : 0
    const out = radius ? radius + uneven + run * shaped + flare : 0
    at.push(Math.cos(a) * out, y + lip(a) * top * shaped, Math.sin(a) * out)
    // The pool takes a flat picture from above.
    if (shaped || radius > .0081) uv.push(i / around, Math.min(1, y / height))
    else uv.push(.5 + at[at.length - 3] * 60, .5 + at[at.length - 1] * 60)
    // Set runs are whiter and cloudier than the stick they lie on.
    const cast = keep * (.86 + Math.min(.14, run * 90))
    tone.push(cast, cast * .985, cast * .95)
  }
  const row = around + 1
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < around; i++) {
    const p = j * row + i
    index.push(p, p + row, p + 1, p + 1, p + row, p + row + 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new T.Float32BufferAttribute(tone, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  // Close the shading where the first and last points of each ring meet.
  const normal = geometry.attributes.normal, n = new T.Vector3()
  for (let j = 0; j < rings.length; j++) {
    const p = j * row, q = p + around
    n.fromBufferAttribute(normal, p).add(new T.Vector3().fromBufferAttribute(normal, q)).normalize()
    normal.setXYZ(p, n.x, n.y, n.z)
    normal.setXYZ(q, n.x, n.y, n.z)
  }
  // The liquid pool is its own shape on the same points, so the two meet without a gap or an overlap.
  const split = wall * around * 6, liquid = new T.BufferGeometry()
  for (const name of ['position', 'normal', 'uv']) liquid.setAttribute(name, geometry.attributes[name])
  liquid.setIndex(index.slice(split))
  geometry.setIndex(index.slice(0, split))
  // Where the longest run reaches the lid, so the spill can gather under it.
  return { geometry, liquid, toward: runs[0].a }
}

// The lid is flat to this far out; spilt wax stays inside it.
const FLAT = .0392

// Spilt wax: overlapping lobes, thick at the stick, with the ring where an earlier flood cooled.
function puddle(r: () => number, toward: number) {
  const around = 96, phase = [r() * 7, r() * 7, r() * 7]
  const reach = (a: number) => Math.min(FLAT, .0265 + .0045 * Math.sin(a * 2 + phase[0]) + .003 * Math.sin(a * 3 + phase[1])
    + .0017 * Math.sin(a * 7 + phase[2]) + .0007 * Math.sin(a * 17 + phase[0])
    + .011 * Math.exp(-((turn(a - toward) / .3) ** 2)))
  const steps = [0, .2, .36, .44, .5, .57, .64, .72, .8, .87, .92, .96, .99, 1]
  const at: number[] = [], uv: number[] = [], index: number[] = []
  for (const t of steps) for (let i = 0; i <= around; i++) {
    const a = i / around * Math.PI * 2, far = reach(a) * t
    const heap = .0036 * Math.max(0, 1 - t * 1.7) ** 1.5
    const ring = .00075 * Math.exp(-(((t - .57 - .05 * Math.sin(a * 3 + phase[1])) / .06) ** 2))
    const lump = .00025 * Math.sin(a * 9 + t * 11 + phase[2]) * Math.sin(t * 17 + a * 4) * (1 - t)
    const y = t === 1 ? .0001 : .0019 * dome(t ** 4) + heap + ring + lump
    const x = Math.cos(a) * far, z = Math.sin(a) * far
    at.push(x, y, z)
    uv.push(x * 14 + .5, z * 14 + .5)
  }
  const row = around + 1
  for (let j = 0; j + 1 < steps.length; j++) for (let i = 0; i < around; i++) {
    const p = j * row + i
    index.push(p, p + 1, p + row, p + 1, p + row + 1, p + row)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return { geometry, reach }
}

// One fallen drop: a low button with an uneven outline, its flat base at zero.
function button(size: number, r: () => number) {
  const geometry = new T.SphereGeometry(size, 18, 5, 0, Math.PI * 2, 0, Math.PI / 2)
  const point = geometry.attributes.position, phase = r() * 7
  for (let i = 0; i < point.count; i++) {
    const a = Math.atan2(point.getZ(i), point.getX(i)), wob = 1 + .16 * Math.sin(a * 2 + phase) + .09 * Math.sin(a * 5 + phase * 3)
    point.setXYZ(i, point.getX(i) * wob, point.getY(i) * .36, point.getZ(i) * wob)
  }
  geometry.computeVertexNormals()
  return geometry
}

function looks() {
  flameLook ??= new T.SpriteMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, map: canvasMap(128, 256, c => {
    const shape = (tip: number, wide: number, foot: number) => {
      c.beginPath()
      c.moveTo(64, tip)
      c.bezierCurveTo(64 + wide * .3, tip + 70, 64 + wide * 1.2, foot - 90, 64 + wide, foot - 42)
      c.bezierCurveTo(64 + wide * .8, foot + 6, 64 - wide * .8, foot + 6, 64 - wide, foot - 42)
      c.bezierCurveTo(64 - wide * 1.2, foot - 90, 64 - wide * .3, tip + 70, 64, tip)
      c.fill()
    }
    // The orange outer envelope, thinning to the tip.
    c.filter = 'blur(5px)'
    const outer = c.createLinearGradient(0, 14, 0, 235)
    outer.addColorStop(0, '#8a250800')
    outer.addColorStop(.25, '#d9641690')
    outer.addColorStop(.7, '#ffb04ac0')
    outer.addColorStop(.86, '#6a4a5070')
    outer.addColorStop(1, '#20408000')
    c.fillStyle = outer
    shape(10, 36, 232)
    // The bright mantle, where the soot burns.
    c.filter = 'blur(3px)'
    const body = c.createLinearGradient(0, 50, 0, 205)
    body.addColorStop(0, '#ffd25a00')
    body.addColorStop(.3, '#ffe696')
    body.addColorStop(.62, '#fffbe8')
    body.addColorStop(.85, '#ffdc8cd0')
    body.addColorStop(1, '#c87a3000')
    c.fillStyle = body
    shape(48, 27, 208)
    // The dim cone of unburnt vapour round the wick, and the thin blue cup under it.
    c.globalCompositeOperation = 'destination-out'
    c.fillStyle = '#000000a8'
    shape(146, 14, 226)
    c.globalCompositeOperation = 'lighter'
    c.strokeStyle = '#2f62d8a0'
    c.lineWidth = 7
    c.beginPath()
    c.ellipse(64, 197, 29, 31, 0, .25, Math.PI - .25)
    c.stroke()
  }) })
  haloLook ??= new T.SpriteMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .3, map: canvasMap(128, 128, c => {
    const glow = c.createRadialGradient(64, 64, 2, 64, 64, 64)
    glow.addColorStop(0, '#ffb45a')
    glow.addColorStop(.25, '#c25f1a70')
    glow.addColorStop(1, '#00000000')
    c.fillStyle = glow
    c.fillRect(0, 0, 128, 128)
  }) })
  return [flameLook, haloLook]
}

// A lit candle in its own wax on a tin lid. Keep it out of batched groups and call flicker each frame.
export function candle(height = .13, seed = 1, power = .52) {
  const g = new T.Group(), r = random(seed * 31 + 7)
  // A tin lid with a rolled rim, and the shade where it meets the counter.
  const lid = [[0, .0038], [.04, .0038], [.0425, .0045], [.0445, .0082], [.0462, .0088], [.0475, .0072], [.0468, .0008], [.044, .0002]]
  g.add(new T.Mesh(new T.LatheGeometry(lid.reverse().map(([x, y]) => new T.Vector2(x, y)), 64), plate()))
  soot ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(64, 64, c => {
    const shade = c.createRadialGradient(32, 32, 16, 32, 32, 32)
    shade.addColorStop(0, '#000000a0')
    shade.addColorStop(1, '#00000000')
    c.fillStyle = shade
    c.fillRect(0, 0, 64, 64)
  }) })
  const shade = new T.Mesh(new T.PlaneGeometry(.135, .135).rotateX(-Math.PI / 2), soot)
  shade.position.y = .0006
  g.add(shade)
  const cast = stick(height, r)
  const wax = new T.Mesh(cast.geometry, glowing()), liquid = new T.Mesh(cast.liquid, molten())
  g.add(wax, liquid)
  const spill = puddle(r, cast.toward)
  const pool = new T.Mesh(spill.geometry, set())
  pool.position.y = .0039
  g.add(pool)
  // Fat drops that fell clear: two on the lid beyond the spill and three on the counter outside it.
  for (let i = 0; i < 5; i++) {
    const size = .0017 + r() * .0022
    let a = r() * 6.3, far = .0482 + size * 1.3 + r() * .008, y = .0007
    if (i < 2) for (let tries = 0; tries < 20; tries++, a += .7) {
      // Only where the lid is bare.
      const edge = Math.max(...[-.2, -.1, 0, .1, .2].map(off => spill.reach(a + off))), room = FLAT - edge
      if (room < size * 2.6) continue
      far = edge + size * 1.3 + r() * (room - size * 2.6)
      y = .0039
      break
    }
    const drop = new T.Mesh(button(size, r), set())
    drop.position.set(Math.cos(a) * far, y, Math.sin(a) * far)
    g.add(drop)
  }
  // The wick stands out of the pool and curls over, black.
  const wick = new T.CatmullRomCurve3([[0, height - .0037, 0], [0, height + .001, 0], [.0006, height + .006, 0], [.0024, height + .0092, 0], [.0045, height + .0093, 0]].map(([x, y, z]) => new T.Vector3(x, y, z)))
  g.add(new T.Mesh(new T.TubeGeometry(wick, 16, .0008, 7), new T.MeshStandardMaterial({ color: '#0d0a08', roughness: 1 })))
  // Its burnt tip glows.
  const ember = new T.Mesh(new T.SphereGeometry(.00088, 8, 6), new T.MeshBasicMaterial({ color: '#b8431a' }))
  ember.position.copy(wick.getPoint(1))
  g.add(ember)
  const [flameMap, haloMap] = looks()
  const flame = new T.Sprite(flameMap.clone()), halo = new T.Sprite(haloMap.clone())
  flame.center.set(.5, .12)
  flame.position.y = height + .004
  halo.position.y = height + .025
  const glow = light(g, [0,height+.024,0], '#ffa451', power, 2.35)
  glow.name = 'candlelight'
  g.add(flame, halo)
  const phase = r() * 40
  // 0 is out, 1 is burning. A new flame starts small and grows.
  let burn = 1
  function flicker(time: number) {
    const t = time + phase
    const breath = .86 + .13 * Math.sin(t * 7.3 + 2 * Math.sin(t * 2.1)) + .09 * Math.sin(t * 17.7 + Math.sin(t * 5.3))
    const gust = .78 + .22 * T.MathUtils.smoothstep(Math.sin(t * .61) + Math.sin(t * 1.37), -1.75, -1.2)
    const level = breath * gust
    const grown = Math.sqrt(burn)
    flame.visible = halo.visible = burn > .001
    wax.material = burn > .3 ? glowing() : unlit()
    liquid.material = burn > .3 ? molten() : unlit()
    ember.visible = burn > .001
    flame.scale.set(.023 * (1.2 - level * .25) * grown, .052 * level * grown, 1)
    // Pivot the tip around the wick. Each candle has its own draft.
    const lean = .17 * Math.sin(t * 4.7) + .09 * Math.sin(t * 10.3) + .38 * (1 - gust)
    flame.material.rotation = lean
    flame.material.opacity = .7 + .28 * level
    const centre = height + .005 + .019 * level
    glow.position.set(-Math.sin(lean) * .019, centre, .003 * Math.sin(t * 6.7))
    glow.intensity = power * level ** 1.45 * burn
    halo.position.copy(glow.position)
    halo.scale.setScalar(.19 + .16 * level)
    halo.material.opacity = .31 * level * burn
    return level
  }
  flicker(0)
  return { model: g, flicker, burning(amount: number) { burn = amount } }
}

// Six plain household candles in a printed paper band, standing, front towards +Z.
export function candlePack() {
  const g = new T.Group()
  for (let i = 0; i < 6; i++) {
    const x = (i % 3 - 1) * .0225, z = (i < 3 ? -.5 : .5) * .0225
    rod(g, [x, 0, z], [x, .166, z], .0108, tallow, 10)
    rod(g, [x, .166, z], [x, .176, z], .001, '#d9d0b8', 4)
  }
  band ??= new T.MeshLambertMaterial({ map: canvasMap(256, 256, c => {
    c.fillStyle = '#1f4f86'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#efe3c1'
    c.fillRect(12, 18, 232, 220)
    c.fillStyle = '#b32a1e'
    c.textAlign = 'center'
    c.font = 'bold 84px "KaiTi",serif'
    c.fillText('\u{6d0b}\u{71ed}', 128, 118)
    c.fillStyle = '#1f4f86'
    c.font = 'bold 30px Georgia,serif'
    c.fillText('CANDLES', 128, 168)
    c.font = '24px Georgia,serif'
    c.fillText('6 PCS', 128, 206)
  }) })
  box(g, [0, .078, 0], [.071, .098, .0485], band)
  return g
}
