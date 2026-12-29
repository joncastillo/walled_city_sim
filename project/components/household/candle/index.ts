import * as T from 'three'
import { candleFlame } from './flame'
import { box, light, random, rod } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'

let haloLook: T.SpriteMaterial | undefined, band: T.Material | undefined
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
  if (lit) return lit
  lit = new T.MeshStandardMaterial({ color: '#d9ceb0', roughness: .55, map: mottle(), vertexColors: true,
    emissive: '#e98937', emissiveIntensity: .68,
    emissiveMap: canvasMap(128, 256, c => {
      const fade = c.createLinearGradient(0, 0, 0, 256)
      fade.addColorStop(0, '#ffffff')
      fade.addColorStop(.05, '#e0e0e0')
      fade.addColorStop(.16, '#8a8a8a')
      fade.addColorStop(.42, '#535353')
      fade.addColorStop(1, '#242424')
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
  lit.emissiveMap!.wrapT = T.ClampToEdgeWrapping
  lit.emissiveMap!.channel = 1
  return lit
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
const BODY = .0119, FOOT = .0072
const segments = () => tier === 'low' ? 56 : 120

// Runs of wax that spilled over the lip and set: rounded ribbons that wander and end in a heavy tear.
function spills(height: number, r: () => number) {
  const count = 9, first = r() * 7
  return Array.from({ length: count }, (_, i) => {
    // The first two are the big breaches of the lip, one of them nearly to the foot.
    const big = i < 2
    return { a: first + i * 2.4 + (r() - .5) * .5, wander: r() * 7, big,
      long: Math.min(height - .011, i === 0 ? height : big ? height * (.45 + r() * .36) : .006 + r() ** 2 * height * .51),
      wide: big ? .0029 + r() * .0009 : .0015 + r() * .0012,
      fat: big ? .0017 + r() * .0006 : .0008 + r() * .0008 }
  })
}

// One stick of wax: foot, side with its runs, ragged lip, melted cup and the pool in it.
function stick(height: number, r: () => number) {
  const low = tier === 'low', around = segments(), rows = Math.ceil(height / (low ? .0022 : .0011))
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
      const neck = .79 + .17 * Math.sin(y * 208 + run.wander) + .12 * Math.sin(y * 87 + run.a)
      const wide = run.wide * (neck + .66 * near) * close
      if (wide) most = Math.max(most, run.fat * (.83 * neck + .94 * near) * close * dome(off / wide) ** 2.5)
    }
    return most
  }
  // The lip stands higher away from the draught and is broken down where the big runs went over.
  const lip = (a: number) => Math.cos(a - lean) * .0021 + Math.sin(a * 3 + phase[0]) * .0006 + Math.sin(a * 7 + phase[1]) * .00035
    - runs.reduce((dip, run) => dip + (run.big ? .0022 * Math.exp(-((turn(a - run.a) / .24) ** 2)) : 0), 0)
  // [radius, height, how much the side's shape and the lip move this ring, share of the flame's light held back]
  const rings: [number, number, number, number][] = []
  for (let i = 0; i <= rows; i++) {
    const y = T.MathUtils.lerp(FOOT, height - .0012, i / rows)
    rings.push([BODY, y, 1, T.MathUtils.clamp(.1 + (height - y) / .065, .1, 1)])
  }
  rings.push([.0117, height, 1, .09], [.0108, height + .0007, .9, .08], [.0097, height + .0001, .8, .07],
    [.0089, height - .0018, .5, .06], [.00835, height - .003, .12, .06])
  const wall = rings.length
  rings.push([.0081, height - .0032, 0, 1], [.0055, height - .0036, 0, 1], [.0025, height - .0037, 0, 1], [.0008, height - .0037, 0, 1])
  const warmth: number[] = [], poolUV: number[] = []
  const at: number[] = [], uv: number[] = [], tone: number[] = [], index: number[] = []
  for (const [radius, y, shaped, keep] of rings) for (let i = 0; i <= around; i++) {
    const a = i / around * Math.PI * 2
    const top = T.MathUtils.smoothstep(y, height - .014, height - .001)
    const run = shaped ? swell(a, y) * T.MathUtils.smoothstep(y, FOOT, FOOT + .003) : 0
    // A cast stick is never quite round or smooth.
    const uneven = shaped * (.00035 * Math.sin(a * 2 + phase[2] + y * 25) + .00012 * Math.sin(a * 5 + y * 390) * Math.sin(y * 610 + a * 2))
    // The foot spreads unevenly where it was stood in its own hot wax.
    const spread = 1 + .3 * Math.sin(a * 3 + phase[0]) + .18 * Math.sin(a * 7 + phase[1])
    const flare = shaped ? .0034 * Math.exp(-(y - FOOT) / .0035) * spread : 0
    const out = radius + uneven + run * shaped + flare
    const rise = Math.max(-.0028, lip(a)) * top * shaped
    const x = Math.cos(a) * out, z = Math.sin(a) * out
    at.push(x, y + rise, z)
    uv.push(i / around, y / height)
    if (radius <= .0081) poolUV.push(.5 + x * 60, .5 + z * 60)
    // Light travels less far through the thin lip than through a heavy drop.
    const depth = Math.max(0, height - y - rise) + run * 2.2
    warmth.push(i / around, 1 - depth / .115)
    // Set runs are whiter and cloudier than the stick they lie on.
    const scatter = .16 + .84 * T.MathUtils.smoothstep(depth, .005, .075)
    const cast = keep * scatter * (.86 + Math.min(.14, run * 90))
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
  geometry.setAttribute('uv1', new T.Float32BufferAttribute(warmth, 2))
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
  const start = wall * row
  for (const name of ['position', 'normal']) {
    liquid.setAttribute(name, new T.Float32BufferAttribute(geometry.attributes[name].array.slice(start * 3), 3))
  }
  liquid.setAttribute('uv', new T.Float32BufferAttribute(poolUV, 2))
  liquid.setIndex(index.slice(split).map(i => i - start))
  geometry.setIndex(index.slice(0, split))
  // Where the longest run reaches the lid, so the spill can gather under it.
  return { geometry, liquid, toward: runs[0].a }
}

// The lid is flat to this far out; spilt wax stays inside it.
const FLAT = .0392

// Spilt wax: overlapping lobes, thick at the stick, with the ring where an earlier flood cooled.
function puddle(r: () => number, toward: number, foot: T.BufferGeometry) {
  const around = segments(), phase = [r() * 7, r() * 7, r() * 7]
  const reach = (a: number) => T.MathUtils.clamp(.0265 + .0045 * Math.sin(a * 2 + phase[0]) + .003 * Math.sin(a * 3 + phase[1])
    + .0017 * Math.sin(a * 7 + phase[2]) + .0007 * Math.sin(a * 17 + phase[0])
    + .011 * Math.exp(-((turn(a - toward) / .3) ** 2)), .020, FLAT)
  const steps = [0, .04, .12, .24, .4, .52, .59, .65, .71, .8, .9, .96, .99, 1]
  const at: number[] = [], uv: number[] = [], index: number[] = []
  // Start at the exact outline of the stick instead of hiding its base inside a solid mound.
  const edge = foot.getAttribute('position')
  for (const t of steps) for (let i = 0; i <= around; i++) {
    const a = i / around * Math.PI * 2
    const x = T.MathUtils.lerp(edge.getX(i), Math.cos(a) * reach(a), t)
    const z = T.MathUtils.lerp(edge.getZ(i), Math.sin(a) * reach(a), t)
    const heap = .0014 * (1 - t) ** 9
    const ring = .00055 * Math.exp(-(((t - .62 - .06 * Math.sin(a * 3 + phase[1])) / .08) ** 2))
    const lump = .0006 * Math.sin(a * 9 + t * 11 + phase[2]) * Math.sin(t * 17 + a * 4) * t * (1 - t)
    const y = t === 0 ? FOOT : .0039 + .0019 * dome(t ** 4) + heap + ring + lump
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

function haloMaterial() {
  haloLook ??= new T.SpriteMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    map: canvasMap(128, 128, c => {
      const glow = c.createRadialGradient(64, 64, 2, 64, 64, 64)
      glow.addColorStop(0, '#ffb45a')
      glow.addColorStop(.25, '#c25f1a70')
      glow.addColorStop(1, '#00000000')
      c.fillStyle = glow
      c.fillRect(0, 0, 128, 128)
    }) })
  return haloLook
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
  shade.position.y = .0001
  g.add(shade)
  const cast = stick(height, r)
  const wax = new T.Mesh(cast.geometry, glowing()), liquid = new T.Mesh(cast.liquid, molten())
  g.add(wax, liquid)
  const spill = puddle(r, cast.toward, cast.geometry)
  const pool = new T.Mesh(spill.geometry, set())
  g.add(pool)
  // Fat drops that fell clear: two on the lid beyond the spill and three on the counter outside it.
  const drops: T.Mesh[] = []
  for (let i = 0; i < 5; i++) {
    const size = .0017 + r() * .0022
    const clearance = size * 1.3, start = r() * 6.3, offset = r()
    const drop = new T.Mesh(button(size, r), set())
    for (let tries = 0; tries < 24; tries++) {
      const a = start + tries * .7
      let far = .0482 + clearance + offset * .008, y = .00025
      if (i < 2) {
        const edge = Math.max(...[-.24, -.16, -.08, 0, .08, .16, .24].map(off => spill.reach(a + off)))
        const room = FLAT - edge - 2 * clearance
        if (room < 0) continue
        far = edge + clearance + offset * room
        y = .0039
      }
      drop.position.set(Math.cos(a) * far, y, Math.sin(a) * far)
      if (drops.some(other => other.position.distanceTo(drop.position) < clearance + .0051)) continue
      drops.push(drop)
      g.add(drop)
      break
    }
  }
  // The wick stands out of the pool and curls over, black.
  const wick = new T.CatmullRomCurve3([
    [0, -.0037], [0, .001], [.0006, .006], [.0024, .0092], [.0045, .0093],
  ].map(([x, y]) => new T.Vector3(x, height + y, 0)))
  const char = new T.MeshStandardMaterial({ color: '#0d0a08', roughness: 1 })
  const thread = new T.TubeGeometry(wick, 16, .0008, 12)
  g.add(new T.Mesh(thread, char))
  // Its burnt tip glows.
  const cap = new T.CircleGeometry(.0008, 12)
  const end = thread.attributes.position, tip = wick.getPoint(1)
  for (let i = 0; i <= 12; i++) {
    const v = new T.Vector3().fromBufferAttribute(end, end.count - 1 - i).sub(tip)
    cap.attributes.position.setXYZ(i + 1, v.x, v.y, v.z)
  }
  cap.computeVertexNormals()
  const coal = new T.MeshBasicMaterial({ color: '#d34a13', side: T.DoubleSide })
  const ember = new T.Mesh<T.CircleGeometry, T.Material>(cap, coal)
  ember.position.copy(tip)
  g.add(ember)
  const flame = candleFlame(), halo = new T.Sprite(haloMaterial().clone())
  const base = new T.Vector3(.0016, height + .004, 0)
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
    ember.material = burn > .001 ? coal : char
    const width = (1.2 - level * .25) * grown
    flame.position.lerpVectors(tip, base, grown)
    flame.scale.set(width, level * grown, width)
    // Pivot the tip around the wick. Each candle has its own draft.
    const lean = .17 * Math.sin(t * 4.7) + .09 * Math.sin(t * 10.3) + .38 * (1 - gust)
    flame.rotation.set(.14 * Math.sin(t * 6.7), 0, lean)
    flame.material.opacity = .7 + .28 * level
    glow.position.set(.001, .019 * level * grown, 0).applyQuaternion(flame.quaternion).add(flame.position)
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
