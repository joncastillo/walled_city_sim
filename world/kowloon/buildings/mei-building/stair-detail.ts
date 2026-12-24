import { artWash } from '../../../../materials/art-wash'
// The street stair up to the first floor, after P38: a rendered cheek closing each flight's open side, a smooth
// soffit, a red painted rail on bent steel infill, tiled landing, and the pipes and wiring of the well.
// P38 is another building's stair, so its colours, runs and lettering here are inferred.
import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { about, tag } from '../../../../engine/tag'
import { stairTread } from '../../../../components/props/ground'
import { hangingCloth } from '../../../../components/household/clothesline'
import { meshWindow } from '../../../../components/architecture/mesh-window'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { wallFinish, withRelief } from '../../../../materials/wall-finish'
import { sinkGrout } from '../../../../materials/grout'
import { landingTiles } from './landing-floor'
import { railGrip } from '../../../../components/architecture/rail-grip'
import { newelPost } from '../../../../components/architecture/newel-post'
import { hasB1Part, b1Part } from '../../../../components/architecture/b1-parts'
import { floorY, inner, stair } from './plan'
import { photoParts, stairFinishes } from '../../../../components/architecture/b1-parts/photo'
import { dressUpper } from './stair-wear'
import { paint } from '../../../../components/architecture/b1-parts/paint-skin'

const { tread, mid, turn, south } = stair
type Point = [number, number]

function slab(g: T.Group, outline: Point[], z: number, depth: number, finish: T.Material) {
  const shape = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
  const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  geo.translate(0, 0, z)
  g.add(new T.Mesh(geo, finish))
}

// 2/F and 3/F are the same storey height as 1/F, so they take the 1/F flight's parts, lifted.
function flightPart(g: T.Group, name: string, n: number) {
  const lifted = new T.Group()
  if (!b1Part(lifted, name + Math.min(n, 1))) return false
  lifted.position.y = n > 1 ? floorY(n) - floorY(1) : 0
  dressUpper(lifted, name, n)
  g.add(lifted)
  return true
}

// The two flights of storey n: the first climbs west on the north half, the second east on the south half.
export function stairDetail(g: T.Group, n: number, entry: number) {
  const low = floorY(n), h = floorY(n + 1) - low, rise = h / 16, half = low + h / 2
  const head = entry - 8 * tread, lip = .06, waist = .21
  const render = wallFinish('stairs', 83, '#cfc7b4', .9)
  // Bare concrete, seen where the paint skin over it (tools-project/blender/b1/stair-peel.py) has torn away.
  const under = withRelief(wallFinish('plaster', 58, hasB1Part('stair-peel') ? '#8b857a' : '#c4c3bb', .7))
  // Height of the line under the bottom corners of each flight's steps.
  const downA = (x: number) => low + (entry - x) / tread * rise - waist
  const downB = (x: number) => half + (x - turn) / tread * rise - waist

  about(g, 'home-stair-steps', () => {
    const a: Point[] = [], b: Point[] = [], soffit: Point[] = []
    for (let i = 0; i < 8; i++) {
      a.push([entry - i * tread, low + (i + 1) * rise + lip], [entry - (i + 1) * tread, low + (i + 1) * rise + lip])
      b.push([turn + i * tread, half + (i + 1) * rise + lip], [turn + (i + 1) * tread, half + (i + 1) * rise + lip])
      soffit.push([turn + i * tread, half + (i + 1) * rise - .198], [turn + (i + 1) * tread, half + (i + 1) * rise - .198])
    }
    if (head > turn + .001) a.push([turn, half + lip])
    const end = turn + 8 * tread
    // Feet have polished a pale, ragged path up the middle of every tread and rubbed its edge.
    const trodden = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .42, map: canvasMap(128, 64, c => {
      const s = random(904)
      for (let i = 0; i < 240; i++) {
        c.fillStyle = 'rgba(178,170,150,' + (.04 + s() * .1) + ')'
        c.beginPath()
        c.ellipse(64 + (s() - .5) * s() * 130, 32 + (s() - .5) * 44, 3 + s() * 14, 1 + s() * 5, 0, 0, 7)
        c.fill()
      }
      for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(206,196,170,.3)'; c.fillRect(28 + s() * 66, 1 + s() * 4, 2 + s() * 12, 1 + s() * 2) }
    }) })
    for (let i = 0; i < 8; i++) for (const [x, y, z, way] of [[entry - (i + .5) * tread, low + (i + 1) * rise + .0035, (inner.north + mid - .06) / 2, 1], [turn + (i + .5) * tread, half + (i + 1) * rise + .0035, (mid + .06 + south) / 2, -1]] as const) {
      const worn = new T.Mesh(new T.PlaneGeometry(.62, tread * .96), trodden)
      worn.rotation.set(-Math.PI / 2, 0, way * Math.PI / 2)
      worn.position.set(x, y, z + ((i * 7) % 5 - 2) * .012)
      g.add(worn)
    }
    // The street flight stands on the ground, so its cheek is solid to the floor.
    const modelled = flightPart(g, 'cheek', n)
    if (!modelled) slab(g, [...a, [turn, n ? downA(turn) : 0], [entry, n ? downA(entry) : 0]], mid - .05, .049, render)
    if (!modelled) slab(g, [...b, [end, downB(end)], [turn, downB(turn)]], mid + .001, .049, render)
    // The flights sit on a raking concrete waist, not on a row of blocks.
    const raking = g.children.length
    slab(g, [...soffit, [end, downB(end)], [turn, downB(turn)]], mid + .052, south - mid - .058, under)
    if (n) {
      const back: Point[] = []
      for (let i = 0; i < 8; i++) back.push([entry - i * tread, low + (i + 1) * rise - .198], [entry - (i + 1) * tread, low + (i + 1) * rise - .198])
      slab(g, [...back, [turn, downA(turn)], [entry, downA(entry)]], inner.north + .006, mid - .057 - inner.north, under)
    }
    for (const part of g.children.slice(raking)) dressUpper(part, 'soffit', n)
    // Chipped arrises along the cheek's steps.
    const chip = wallFinish('cement', 95, '#8d8570', .2)
    for (let i = 0; !modelled && i < 8; i++) for (let k = 0; k < 2; k++) {
      const w = .02 + ((i * 7 + k * 5) % 4) * .012
      box(g, [entry - i * tread - .03 - k * .12, low + (i + 1) * rise + lip, mid - .048], [w, .012, .014], chip).rotation.z = (k - .5) * .5
    }
  })

  stairRail(g, n, entry)
}

// The red handrail and painted steel infill of storey n, also hung alone on a flight with no other detail.
export function stairRail(g: T.Group, n: number, entry: number) {
  const low = floorY(n), h = floorY(n + 1) - low, rise = h / 16, half = low + h / 2
  const head = entry - 8 * tread, lip = .06
  about(g, 'home-core-rail', () => {
    const za = mid - .045, zb = mid + .045, up = .86
    const hA = (x: number) => Math.min(half + up, low + (entry - x) / tread * rise + up + .03)
    const hB = (x: number) => half + (x - turn) / tread * rise + up + .03
    const end = turn + 8 * tread, top = hB(end)
    const points: number[][] = [
      [entry + .02, hA(entry) - .5, za], [entry + .045, hA(entry) - .09, za], [entry - .02, hA(entry - .02), za], [entry - .2, hA(entry - .2), za],
      ...(head > turn + .001 ? [[head + .12, hA(head + .12), za], [head - .12, half + up, za]] : []),
      [turn + .18, hA(turn + .18), za], [turn + .03, hA(turn) + .005, za], [turn - .075, half + up + .015, mid], [turn + .03, hB(turn) - .005, zb], [turn + .18, hB(turn + .18), zb],
      [end - .18, hB(end - .18), zb], [end - .02, top, zb],
    ]
    // At the first floor the rail wraps the end of the cheek into the next flight up.
    if (!n) points.push([end + .07, top + .005, mid], [end - .02, top, za], [end - .16, top + .06, za])
    else points.push([end + .02, top, zb])
    // The broad red capping of P38, wider than a pipe rail.
    const red = g.children.length
    if (!flightPart(g, 'rail', n)) railGrip(g, points, .032)
    // Years of hands: the red is chipped and grimed, and cast collars show where the lengths join.
    for (const part of g.children.slice(red)) part.traverse(o => {
      if (o instanceof T.Mesh) for (const m of [o.material].flat() as T.Material[]) artWash(m, { name: 'courtstain', tile: .45, mean: [.416, .413, .377], amount: .85, grey: true })
    })
    // On the clinic landing the rail swings round from the flight arriving to the flight leaving, over a newel.
    if (n === 7) {
      const turned = new T.Group(), x = entry + .075
      railGrip(turned, [[entry - .02, low + up + .03, zb], [x - .02, low + up + .032, mid + .032], [x, low + up + .033, mid], [x - .02, low + up + .032, mid - .032], [entry - .02, low + up + .03, za]], .031)
      turned.traverse(o => { if (o instanceof T.Mesh) artWash(o.material as T.Material, { name: 'courtstain', tile: .45, mean: [.416, .413, .377], amount: .85, grey: true }) })
      dressUpper(turned, 'rail', n)
      const newel = newelPost(aged('#4b5546'), up)
      newel.position.set(x - .012, low + .001, mid)
      dressUpper(newel, 'infill', n)
      for (const part of [turned, newel]) part.traverse(o => { o.userData.excludeFromBake = true })
      g.add(turned, newel)
    }
    const collar = aged('#5a3a2a')
    for (const [from, to, z, at] of [[entry - .55, head + .3, za, hA], [turn + .42, end - .32, zb, hB]] as const) for (let k = 0; k < 3; k++) {
      const x = from + (to - from) * k / 2, a = x - .016, b = x + .016
      rod(g, [a, at(a), z], [b, at(b), z], .037, collar, 14)
    }
    const steel = aged('#4b5546')
    // Uprights two steps apart, with stepped frames of flat bar hung between them (P38).
    const run = (from: number, step: number, z: number, at: (x: number) => number, foot: (x: number) => number) => {
      const post = (i: number) => from + (i + .5) * step
      const bar = (a: number, ya: number, b: number, yb: number, r = .008) => rod(g, [a, ya, z], [b, yb, z], r, steel, 6)
      for (let i = 0; i < 8; i += 2) bar(post(i), foot(post(i)) - .01, post(i), at(post(i)), .012)
      bar(post(7), foot(post(7)) - .01, post(7), at(post(7)), .012)
      for (let i = 0; i < 7; i++) {
        const x = post(i) + step * .3, e = post(i) + step * 1.05
        const high = i % 2 ? .1 : .2, floor = i % 2 ? .58 : .7
        bar(x, at(x) - high, e, at(e) - high)
        bar(x, at(x) - floor, x, at(x) - high)
        bar(e, at(e) - floor + .12, e, at(e) - high)
        bar(x, at(x) - floor, e - step * .35, at(e - step * .35) - floor)
      }
    }
    if (!flightPart(g, 'infill', n)) {
      run(entry, -tread, za, hA, x => low + Math.ceil((entry - x) / tread) * rise + lip)
      run(turn, tread, zb, hB, x => half + Math.ceil((x - turn) / tread) * rise + lip)
      rod(g, [turn - .06, half, mid], [turn - .06, half + up, mid], .022, steel, 8)
    }
    // A shirt thrown over the turn of the rail at the first-floor landing (P38), one fall on each face.
    if (!n) b1Part(g, 'towel')
    if (!n && !b1Part(g, 'shirt')) {
      const over = new T.Group()
      // Seated on the rail's own turn: the point of `points` furthest past the last step.
      const apex = points.reduce((a, b) => b[0] > a[0] ? b : a)
      over.position.set(apex[0], apex[1] + .035, apex[2])
      over.rotation.y = Math.PI / 2
      hangingCloth(over, -.03, () => 0, .035, .3, .62, '#b07d2c', '#86602a', false)
      hangingCloth(over, .07, () => -.012, -.038, .24, .4, '#9c7230', '#7d5a24', false)
      const fold = new T.Mesh(new T.CylinderGeometry(.042, .042, .27, 12, 1, true, 0, Math.PI), new T.MeshStandardMaterial({ color: '#ad7c2e', roughness: .97, side: T.DoubleSide }))
      fold.rotation.z = Math.PI / 2
      over.add(fold)
      // A thrown shirt has no pegs, and it is smaller than a washed sheet.
      for (const part of [...over.children]) if ((part as T.Mesh).geometry?.type === 'BoxGeometry') over.remove(part)
      over.scale.set(.6, .68, .6)
      g.add(over)
    }
  })
}

// Red writing brushed on by hand: uneven sizes and slant, a pale ghost of older strokes, broken by the render.
function writing(lines: string[], size: number, seed = 38) {
  const map = canvasMap(1024, 1024, c => {
    const r = random(seed)
    c.clearRect(0, 0, 1024, 1024)
    // Drawn on a 512 grid at twice the resolution, so strokes stay crisp close up.
    c.scale(2, 2)
    let y = 30
    lines.forEach((line, i) => {
      const big = size * (i ? .55 + r() * .25 : 1.3)
      y += big * 1.2
      let x = 24 + r() * 90
      for (const mark of line) {
        c.save()
        c.translate(x + (r() - .5) * 9, y + (r() - .5) * 16)
        c.rotate((r() - .5) * .28)
        const stretch = .82 + r() * .3
        c.scale(stretch, .85 + r() * .35)
        c.font = 'bold ' + big + 'px KaiTi, DFKai-SB, cursive'
        for (let k = 0; k < 3; k++) {
          c.fillStyle = k ? 'rgba(212,62,48,.4)' : 'rgba(196,50,40,' + (.8 + r() * .2) + ')'
          c.fillText(mark, (r() - .5) * 2.5 * k, (r() - .5) * 3 * k)
          // A loaded brush spreads the stroke unevenly past the letter's outline.
          if (!k) { c.strokeStyle = c.fillStyle; c.lineWidth = .5 + r() * 1.6; c.lineCap = 'round'; c.setLineDash([9 + r() * 14, 7 + r() * 9]); c.strokeText(mark, 0, 0); c.setLineDash([]) }
        }
        // Where the brush landed and lifted: heavy blobs, flicked tails and a run or two below.
        for (let k = 0; k < 5; k++) {
          const bx = (r() - .5) * big * .8, by = -r() * big * .75
          c.fillStyle = 'rgba(178,40,32,' + (.55 + r() * .4) + ')'
          c.beginPath()
          c.ellipse(bx, by, 1 + r() * 3.2, .8 + r() * 2, r() * 3, 0, 7)
          c.fill()
          c.beginPath()
          c.moveTo(bx, by - 1.4)
          c.lineTo(bx + 5 + r() * 11, by - 4 - r() * 8)
          c.lineTo(bx, by + 1.4)
          c.fill()
        }
        if (r() < .4) c.fillRect((r() - .5) * big * .5, 2, 1.2 + r(), 10 + r() * 26)
        x += c.measureText(mark).width * stretch * (1.04 + r() * .1) + 4
        c.restore()
      }
    })
    // A hand wavers: the strokes are pushed about so no edge stays ruled, as a font's would.
    const was = c.getImageData(0, 0, 1024, 1024), now = c.createImageData(1024, 1024)
    for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) {
      const sx = Math.min(1023, Math.max(0, Math.round(x + 2.6 * Math.sin(y * .031 + 3 * Math.sin(x * .017)) + 1.1 * Math.sin(y * .13 + x * .09))))
      const sy = Math.min(1023, Math.max(0, Math.round(y + 2.4 * Math.sin(x * .027 + 2 * Math.sin(y * .021)) + 1.1 * Math.sin(x * .11 - y * .07))))
      const to = (y * 1024 + x) * 4, from = (sy * 1024 + sx) * 4
      for (let k = 0; k < 4; k++) now.data[to + k] = was.data[from + k]
    }
    c.putImageData(now, 0, 0)
    // Runs below a few strokes, then the grain of the wall breaking the paint.
    for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(120,34,28,.3)'; c.fillRect(30 + r() * 360, 60 + r() * 300, 1 + r() * 2, 14 + r() * 50) }
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 2200; i++) { c.fillStyle = 'rgba(0,0,0,' + (.3 + r() * .6) + ')'; c.beginPath(); c.arc(r() * 512, r() * 512, .3 + r() * r() * 1.5, 0, 7); c.fill() }
    // The cracks in the render run through the paint.
    // Whole patches have come away with the render's skin, and the rest has faded unevenly.
    for (let i = 0; i < 70; i++) {
      const x = r() * 512, y = r() * 512, wide = 5 + r() * r() * 34
      const fade = c.createRadialGradient(x, y, 0, x, y, wide)
      fade.addColorStop(0, 'rgba(0,0,0,' + (.35 + r() * .5) + ')')
      fade.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = fade
      c.fillRect(x - wide, y - wide, wide * 2, wide * 2)
    }
    c.strokeStyle = 'rgba(0,0,0,.9)'
    for (let i = 0; i < 34; i++) {
      let x = r() * 512, y = r() * 512, a = r() * 7
      c.lineWidth = .5 + r() * 1.1
      c.beginPath()
      c.moveTo(x, y)
      for (let k = 0; k < 9; k++) { a += (r() - .5) * 1.4; x += Math.cos(a) * 11; y += Math.sin(a) * 11; c.lineTo(x, y) }
      c.stroke()
    }
    c.globalCompositeOperation = 'source-over'
  })
  // Multiplied onto the wall, so the render's cracks, stains and light all show through the paint, as they would
  // through a thin coat soaked into it.
  return new T.MeshBasicMaterial({ map, transparent: true, premultipliedAlpha: true, blending: T.MultiplyBlending, depthWrite: false, toneMapped: false, fog: false })
}

const unseen = new T.MeshStandardMaterial({ visible: false })
const wireFinishes: Parameters<typeof photoParts>[1] = {
  'wire-conduit': ['rusty_metal_02', '#666c70', .82, .2], 'wire-black': ['rubber', '#38332d', .7], 'wire-grey': ['rubber', '#85857c', .75],
  'wire-cream': ['rubber', '#b6ab90', .8],
  'wire-wood': ['weathered_brown_planks', '#b58358', .5], 'wire-brass': ['rusty_metal_02', '#e0b766', .35, .7], 'wire-tape': ['tape', '#776d5a', .9], 'wire-china': ['china', '#d6d0bc', .3],
}

// Multiplied over a ceiling: brown tide rings round old leaks, and grime gathering along the walls.
function stains(seed: number) {
  const map = canvasMap(512, 768, c => {
    const r = random(seed)
    c.clearRect(0, 0, 512, 768)
    for (let i = 0; i < 9; i++) {
      const x = r() < .6 ? (r() < .5 ? r() * 90 : 512 - r() * 90) : r() * 512, y = r() * 768, far = 30 + r() * 95
      // A soft brown bloom, darkest in a broken tide line at its edge.
      const bloom = c.createRadialGradient(x, y, 0, x, y, far)
      bloom.addColorStop(0, 'rgba(176,132,70,.2)')
      bloom.addColorStop(.75, 'rgba(160,112,56,.3)')
      bloom.addColorStop(1, 'rgba(150,100,48,0)')
      c.fillStyle = bloom
      c.fillRect(x - far, y - far, far * 2, far * 2)
      for (let k = 0; k < 130; k++) {
        const a = r() * Math.PI * 2, reach = far * (.78 + .12 * Math.sin(a * 3 + i) + .07 * Math.sin(a * 9 + i) + (r() - .5) * .08)
        c.fillStyle = 'rgba(112,72,32,' + (.08 + r() * .22) + ')'
        c.beginPath()
        c.arc(x + Math.cos(a) * reach, y + Math.sin(a) * reach, 1 + r() * 4, 0, 7)
        c.fill()
      }
    }
    // Rust weeping along the pipes strapped under the ceiling.
    for (const x of [89, 396, 459]) for (let i = 0; i < 60; i++) {
      const y = r() * 768, wide = 4 + r() * 14, rust = c.createRadialGradient(x, y, 0, x, y, wide)
      rust.addColorStop(0, 'rgba(138,74,28,' + (.2 + r() * .35) + ')')
      rust.addColorStop(1, 'rgba(138,74,28,0)')
      c.fillStyle = rust
      c.fillRect(x - wide, y - wide, wide * 2, wide * 2)
    }
    for (const [x0, x1] of [[0, 70], [512, 442]]) {
      const grime = c.createLinearGradient(x0, 0, x1, 0)
      grime.addColorStop(0, 'rgba(40,34,24,.6)')
      grime.addColorStop(1, 'rgba(40,34,24,0)')
      c.fillStyle = grime
      c.fillRect(Math.min(x0, x1), 0, 70, 768)
    }
  })
  return new T.MeshBasicMaterial({ map, transparent: true, premultipliedAlpha: true, blending: T.MultiplyBlending, depthWrite: false, toneMapped: false, fog: false, side: T.DoubleSide })
}

// 2/F and 3/F repeat the 1/F landing: its tiles, the pipes and wiring under the ceiling, the doorway's lining and the
// window frame. All were added after those floors were baked, so they are lit live.
function upperLandings(g: T.Group) {
  for (const n of [2, 3]) {
    const landing = new T.Group(), top = floorY(n + 1) - .2
    const wide = south - inner.north - .008, deep = inner.east - stair.entry - .004
    const floor = stairTread(wide, deep, .17, n === 2 ? 0 : 1)
    floor.position.set(stair.entry, floorY(n) + .001, inner.north + .004 + wide / 2)
    floor.rotation.y = -Math.PI / 2
    const tiles = sinkGrout(floor)
    paint(tiles, { picture: 'stairmosaic', span: .62, mix: .85, mode: 'colour', where: 'step(.5, wearUp.y)',
      then: 'diffuseColor.rgb *= vec3(.8, .76, .7) * mix(.45, 1.05, smoothstep(.3, .62, wFbm(wearAt * 4.) * .7 + wFbm(wearAt * 17.) * .3));' })
    landing.add(tag(tiles, 'home-stair-steps'))
    const hang = (name: string, y: number, finishes: Parameters<typeof photoParts>[1] = {}, doc = 'home-walls') => {
      const made = tag(new T.Group(), doc)
      if (!b1Part(made, name)) return
      photoParts(made, finishes)
      made.position.y = y
      if (name === 'landing-pipes') paint(made, { picture: 'stairpipe', span: .7, mix: .85 }, m => /pipe-(paint|iron)/.test(m))
      if (name === 'landing-frame') paint(made, { picture: 'layerpaint', span: .75, mix: .45 }, m => m === 'frame-paint')
      landing.add(made)
    }
    hang('landing-pipes', top, { ...stairFinishes, 'pipe-paint': ['rusty_metal_02', '#686f74', .9, .06] })
    hang('landing-wiring', top, { ...stairFinishes, ...wireFinishes })
    // These two are built from the floor up.
    hang('landing-frame', floorY(n), {}, 'home-doorframe')
    hang('landing-window', floorY(n), {}, 'room-window')
    landing.traverse(o => { o.userData.excludeFromBake = true })
    g.add(landing)
  }
}

// The first-floor landing and the services hung in the well up to it.
export function stairServices(g: T.Group) {
  upperLandings(g)
  const first = floorY(1), second = floorY(2), third = floorY(3), ceiling = second - .2, street = first - .2
  about(g, 'home-stair-steps', () => {
    // The same small tiles as the steps, with a grooved nosing at the edge over the stair.
    const wide = south - inner.north - .008, deep = inner.east - stair.entry - .004
    const floor = stairTread(wide, deep, .17, 2)
    floor.position.set(stair.entry, first + .001, inner.north + .004 + wide / 2)
    floor.rotation.y = -Math.PI / 2
    ;(floor.children[0] as T.Mesh).material = landingTiles(wide, deep)
    g.add(floor)
  })
  about(g, 'home-walls', () => {
    const pipe = aged('#8f8a78'), iron = aged('#4a463c'), black = aged('#242220')
    // Water pipes of odd sizes strapped under each ceiling, with their brackets and joints.
    // Hides the plain rods a Blender part replaces (their meshes stay, so the baked light keeps its layout).
    const part = (plain: T.Object3D[], name: string, y: number) => {
      for (const o of plain) o.traverse(m => { if (m instanceof T.Mesh) m.material = unseen })
      const made = new T.Group()
      b1Part(made, name)
      made.position.y = y
      made.traverse(o => { o.userData.excludeFromBake = true })
      photoParts(made, { ...stairFinishes, ...wireFinishes })
      g.add(made)
    }
    for (const top of [street, ceiling]) {
      const plain = g.children.length
      for (const [i, [x, r]] of ([[-1.72, .028], [-1.86, .018], [-2.55, .022]] as const).entries()) {
        const y = top - .08 - i * .035
        rod(g, [x, y, inner.north], [x, y, south], r, i === 1 ? iron : pipe, 10)
        for (const z of [-3.9, -3.05, -2.35]) {
          rod(g, [x, y, z - .02], [x, y, z + .02], r + .007, iron, 10)
          rod(g, [x, y, z], [x, top, z], .006, iron, 4)
        }
      }
      // The Blender pipes (tools-project/blender/b1/landing-pipes.py) replace the plain runs.
      if (hasB1Part('landing-pipes')) {
        for (const old of g.children.slice(plain)) old.traverse(o => { if (o instanceof T.Mesh) o.material = unseen })
        const runs = new T.Group()
        b1Part(runs, 'landing-pipes')
        photoParts(runs, { ...stairFinishes, 'pipe-paint': ['rusty_metal_02', '#686f74', .9, .06] })
        runs.position.y = top
        runs.traverse(o => { o.userData.excludeFromBake = true })
        g.add(runs)
      }
      const bare = g.children.length
      rod(g, [-4.9, top - .2, inner.north + .06], [inner.east, top - .08, inner.north + .06], .02, pipe, 8)
      rod(g, [turn, top - .28, inner.north + .045], [inner.east, top - .16, inner.north + .045], .011, black, 6)
      // Slack wiring looped from hook to hook.
      for (let k = 0; k < 3; k++) {
        const z = inner.north + .1 + k * .05
        wire(g, [[inner.east - .02, top - .1 - k * .04, z], [-2.3, top - .32 - k * .05, z + .12], [-2.9, top - .12, z], [-3.6, top - .3 - k * .03, z + .02], [-4.4, top - .16, z]], .006, black)
      }
      if (hasB1Part('landing-wiring')) part(g.children.slice(bare), 'landing-wiring', top)
    }
    // A stop valve on the riser, its red wheel rubbed to iron, and a coil of spare flex left on a nail.
    const valve = new T.Group()
    valve.position.set(-3.05, first + 1.15, inner.north + .05)
    const wheel = new T.MeshStandardMaterial({ color: '#8e2a1e', roughness: .55, metalness: .3 }), body = new T.MeshStandardMaterial({ color: '#8a6a3a', roughness: .45, metalness: .7 })
    valve.add(new T.Mesh(new T.CylinderGeometry(.036, .036, .09, 12), body))
    for (const y of [-.052, .052]) { const nut = new T.Mesh(new T.CylinderGeometry(.042, .042, .022, 6), body); nut.position.y = y; valve.add(nut) }
    const stem = new T.Mesh(new T.CylinderGeometry(.009, .009, .075, 8), body)
    stem.rotation.x = Math.PI / 2
    stem.position.z = .055
    const rim = new T.Mesh(new T.TorusGeometry(.052, .008, 8, 24), wheel)
    rim.position.z = .09
    valve.add(stem, rim)
    for (const turnBy of [0, Math.PI / 2]) { const spoke = new T.Mesh(new T.BoxGeometry(.1, .009, .007), wheel); spoke.position.z = .09; spoke.rotation.z = turnBy + .3; valve.add(spoke) }
    const flex = new T.MeshStandardMaterial({ color: '#1b1917', roughness: .6 })
    for (let k = 0; k < 4; k++) {
      const loop = new T.Mesh(new T.TorusGeometry(.085 - k * .004, .0055, 6, 30), flex)
      loop.position.set(.34 + k * .006, .28 - k * .012, -.034 + k * .007)
      loop.rotation.z = k * .4
      loop.scale.y = 1.25
      valve.add(loop)
    }
    valve.userData.excludeFromBake = true
    g.add(valve)
    // Branches leave the ceiling runs and drop down the wall through elbows, one lagged with tied rag.
    const galv = aged('#8a8c80'), sack = new T.MeshStandardMaterial({ color: '#8d8264', roughness: 1 })
    for (const [x, fat, to] of [[-2.55, .019, first + 1.55], [-4.3, .014, first + .6]] as const) {
      const z = inner.north + .05, y = ceiling - .15
      rod(g, [x, y, z], [x, to, z], fat, galv, 10)
      rod(g, [x, to, z], [x - .34, to, z], fat, galv, 10)
      for (const [px, py] of [[x, y], [x, to], [x - .34, to]]) {
        const joint = new T.Mesh(new T.SphereGeometry(fat * 1.5, 12, 8), iron)
        joint.position.set(px, py, z)
        g.add(joint)
      }
      for (let cy = to + .25; cy < y; cy += .5) box(g, [x, cy, z - .025], [fat * 4.4, .022, .05], iron)
      for (let k = 0; k < 7; k++) rod(g, [x, to + .3 + k * .03, z], [x, to + .327 + k * .03, z], fat + .009 + (k % 3) * .002, sack, 10)
    }
    // China knob insulators, a cut-out with its cover hanging off and a small round box: no two fittings alike.
    const china = new T.MeshStandardMaterial({ color: '#d8d2be', roughness: .25 }), bakelite = new T.MeshStandardMaterial({ color: '#3a1e14', roughness: .35 })
    for (let k = 0; k < 6; k++) {
      const x = -4.0 + k * .36, z = inner.north + .02
      rod(g, [x, ceiling - .31 - (k % 2) * .03, z], [x, ceiling - .31 - (k % 2) * .03, z + .035], .016, china, 10)
    }
    box(g, [-3.45, ceiling - .5, inner.north + .03], [.13, .18, .05], bakelite)
    for (const x of [-3.48, -3.42]) box(g, [x, ceiling - .5, inner.north + .062], [.028, .075, .02], china)
    box(g, [-3.35, ceiling - .58, inner.north + .05], [.11, .15, .012], bakelite).rotation.z = -.9
    for (const [x, colour] of [[-3.48, '#8a2a1e'], [-3.42, '#1a1816']] as const) wire(g, [[x, ceiling - .41, inner.north + .04], [x + .02, ceiling - .34, inner.north + .07], [-3.3, ceiling - .3, inner.north + .05]], .005, colour)
    rod(g, [-4.15, ceiling - .46, inner.north], [-4.15, ceiling - .46, inner.north + .05], .065, bakelite, 20)
    wire(g, [[-4.15, ceiling - .4, inner.north + .045], [-4.05, ceiling - .32, inner.north + .05], [-3.9, ceiling - .34, inner.north + .03]], .005, '#85857c')
    // Old webs, heavy with soot, across the ceiling corners.
    const web = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, opacity: .6, map: canvasMap(256, 256, c => {
      const s = random(411)
      c.strokeStyle = 'rgba(190,184,168,.7)'
      c.lineWidth = .8
      const ends = Array.from({ length: 9 }, (_, i) => [Math.cos(i * .196) * (150 + s() * 100), Math.sin(i * .196) * (150 + s() * 100)])
      for (const [x, y] of ends) { c.beginPath(); c.moveTo(0, 0); c.lineTo(x, y); c.stroke() }
      for (let ring = .12; ring < .9; ring += .075) {
        c.beginPath()
        for (const [i, [x, y]] of ends.entries()) i ? c.quadraticCurveTo(x * ring * .9, y * ring * .9, x * ring, y * ring) : c.moveTo(x * ring, y * ring)
        c.stroke()
      }
    }) })
    for (const [x, z, spin] of [[stair.entry + .02, inner.north + .02, 0], [inner.east - .02, south - .02, Math.PI], [stair.west + .03, inner.north + .03, 0]] as const) {
      const net = new T.Mesh(new T.PlaneGeometry(.42, .42), web)
      net.position.set(x + Math.cos(spin) * .15, ceiling - .22, z + (spin ? -.15 : .15))
      net.rotation.set(0, spin ? 3 * Math.PI / 4 : -Math.PI / 4, -Math.PI / 2)
      g.add(net)
    }
    // A hook and eye on the mesh window, and a floorcloth wrung out and hung below it.
    const sill = (first + floorY(2)) / 2 + .62, face = stair.west + .085
    wire(g, [[face, sill + .04, -3.62], [face + .012, sill - .03, -3.6], [face + .004, sill - .07, -3.62]], .004, '#7a6a3a')
    const damp = new T.MeshStandardMaterial({ color: '#7d7a68', roughness: 1, side: T.DoubleSide })
    const rag = new T.PlaneGeometry(.2, .34, 10, 12), folds = rag.attributes.position
    for (let i = 0; i < folds.count; i++) {
      const u = folds.getX(i), v = .17 - folds.getY(i)
      folds.setXYZ(i, u * (.4 + v * 2), folds.getY(i), Math.sin(u * 75 + v * 6) * .016 * Math.min(1, v * 6))
    }
    rag.computeVertexNormals()
    const cloth = new T.Mesh(rag, damp)
    cloth.position.set(face + .02, sill - .55, -3.36)
    cloth.rotation.y = Math.PI / 2
    g.add(cloth)
    const drops = g.children.length
    // A grey conduit drops down the wall past the half landing to a junction box (P38).
    rod(g, [stair.west + .06, ceiling, -3.45], [stair.west + .06, first - 1.35, -3.45], .019, pipe, 8)
    box(g, [stair.west + .05, first + .55, -3.45], [.07, .2, .14], iron)
    rod(g, [-3.05, ceiling, inner.north + .05], [-3.05, first + .2, inner.north + .05], .024, pipe, 8)
    wire(g, [[-3.05, first + 1.5, inner.north + .06], [-2.75, first + 1.9, inner.north + .07], [-2.2, first + 2.3, inner.north + .06]], .005, black)
    if (hasB1Part('landing-wiring')) part(g.children.slice(drops), 'landing-conduit', first)
    // The green meshed window of P38, on the back wall of the half landing above the first floor.
    const screen = new T.Group()
    meshWindow(screen, { width: .72, height: .98 })
    screen.position.set(stair.west + .045, (first + floorY(2)) / 2 + .62, -3.62)
    screen.rotation.y = Math.PI / 2
    // Lit live, so the floor's baked map keeps its layout until the floor is rebaked.
    screen.traverse(o => { o.userData.excludeFromBake = true })
    // The component's own paint maps are too faint to read; all but the printed notice take the peeling paint scan.
    screen.traverse(o => {
      if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial) || !o.material.map) return
      const size = (o.geometry as T.BoxGeometry).parameters
      // The head hood (13 cm deep) is pale.
      if (size?.height !== .235) o.material = Object.assign(o.material.clone(), { name: size?.depth === .13 ? 'screen-hood' : 'screen-paint' })    })
    photoParts(screen, {
      'screen-paint': ['peeling_painted_wall', '#4f8e86', .72], 'screen-hood': ['weathered_brown_planks', '#d8d8cc', .8],
      '#4a4434': ['rusty_metal_02', '#8f8a6c', .7, .35], '#4a4a2e': ['rusty_metal_02', '#8f8a6c', .7, .35],
      '#3c4228': ['green_metal_rust', '#8c9a70', .7, .2], '#6a6844': ['green_metal_rust', '#c2bf8e', .75, .1],
      '#b7b6aa': ['plastered_wall', '#c9c8ba', .85], '#d2cfbd': ['plastered_wall', '#e0dcc8', .7],
      '#344229': ['peeling_painted_wall', '#769462', .75], '#4e5944': ['peeling_painted_wall', '#9cb088', .75], '#8e8d7e': ['weathered_brown_planks', '#d2d0bc', .8],
    })
    g.add(screen)
    // The first floor landing's lamp is now drawn by fittings.ts. This plain batten stays, hidden once that part is
    // loaded, because the floor's light bake counts it.
    const at = g.children.length
    box(g, [-2.2, ceiling - .025, -3.2], [.1, .045, 1.0], aged('#b7b2a0'))
    rod(g, [-2.2, ceiling - .065, -3.66], [-2.2, ceiling - .065, -2.74], .018, new T.MeshBasicMaterial({ color: '#e8e6d8' }), 8)
    if (hasB1Part('lamp-tube-batten')) for (const old of g.children.slice(at)) old.traverse(o => { if (o instanceof T.Mesh) o.material = unseen })
    // Paint hanging off the soffits and ceilings in real flakes, and the broken lip of each slab's open edge.
    if (hasB1Part('stair-peel')) {
      const peel = new T.Group()
      const peelEdge: Parameters<typeof photoParts>[1] = { 'peel-edge': ['cracked_concrete_wall', '#8f8d85', .95] }
      b1Part(tag(peel, 'home-stair-steps'), 'stair-peel')
      b1Part(peel, 'stair-peel-1')
      // The 1/F storey's skins again on the two storeys above.
      for (const storey of [2, 3]) {
        const upper = tag(new T.Group(), 'home-stair-steps')
        if (b1Part(upper, 'stair-peel-1')) { upper.position.y = floorY(storey) - floorY(1); photoParts(upper, peelEdge); peel.add(upper) }
      }
      photoParts(peel, peelEdge)
      const storeys = peel.children.slice(-2)
      // The skin itself wears the same stained render as the walls, so it reads as their paint.
      const skin = withRelief(wallFinish('plaster', 58, '#b9b6aa', .9))
      const older = withRelief(wallFinish('plaster', 59, '#a9a492', .9))
      artWash(skin, { name: 'stsoffit', tile: 1.3, mean: [.678, .605, .421], amount: .75 })
      peel.traverse(o => {
        if (!(o instanceof T.Mesh)) return
        const name = (o.material as T.Material).name
        if (name === 'peel-paint') o.material = skin
        if (name === 'peel-under') o.material = older
      })
      for (const [k, part] of storeys.entries()) dressUpper(part, 'soffit', k + 2)
      // Leak rings and rust creeping out from the walls, soaked through every coat.
      for (const [k, floor] of [second, third].entries()) {
        const stain = new T.Mesh(new T.PlaneGeometry(inner.east - stair.entry, south - inner.north), stains(71 + k))
        stain.rotation.x = Math.PI / 2
        stain.position.set((stair.entry + inner.east) / 2, floor - .2 - .0095, (inner.north + south) / 2)
        stain.userData.excludeFromBake = true
        g.add(stain)
      }
      peel.traverse(o => { o.userData.excludeFromBake = true })
      g.add(peel)
    }
    // The doorway's timber lining and architraves (tools-project/blender/b1/landing-frame.py).
    if (hasB1Part('landing-frame')) {
      const frame = new T.Group()
      b1Part(tag(frame, 'home-doorframe'), 'landing-frame')
      photoParts(frame)
      frame.position.y = first
      frame.traverse(o => { o.userData.excludeFromBake = true })
      g.add(frame)
    }
    // The landing window's frame and casements (tools-project/blender/b1/landing-window.py).
    if (hasB1Part('landing-window')) {
      const window = new T.Group()
      b1Part(tag(window, 'room-window'), 'landing-window')
      photoParts(window)
      window.position.y = first
      window.traverse(o => { o.userData.excludeFromBake = true })
      g.add(window)
    }
    // Red writing on the landing wall, as on the wall beside the flight in P38. The words are inferred.
    const words = [String.fromCodePoint(0x5929, 0x53f0), String.fromCodePoint(0x8acb, 0x52ff, 0x5806, 0x7269), '3' + String.fromCodePoint(0x6a13, 0x88dc, 0x8863), '385 2716']
    const note = new T.Mesh(new T.PlaneGeometry(1.05, 1.05), writing(words, 78))
    note.position.set(-2.15, first + 1.35, inner.north + .004)
    g.add(tag(note, 'home-landing-writing'))
  })
}
