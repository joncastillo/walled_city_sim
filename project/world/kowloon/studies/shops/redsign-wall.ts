import { T, box, canvasMap, random, place, rod, plaster } from './kit'
import { lightGraphics } from '../../../../../engine/quality'
import { pasteBills } from './redsign-posters'

// Masonry and stair of the P28 corner (public/references/study-1.jpg).

type Ctx = CanvasRenderingContext2D

const blob = (c: Ctx, r: () => number, x: number, y: number, rx: number, ry: number, colour: string, dy = 0) => {
  c.fillStyle = colour
  c.beginPath()
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * 6.283, d = .6 + r() * .6
    c.lineTo(x + Math.cos(a) * rx * d, y + dy + Math.sin(a) * ry * d)
  }
  c.fill()
}

// Loose sand and pits in a surface: round grains of mixed size, so no square pixels show close up.
const grains = (c: Ctx, r: () => number, width: number, height: number, count: number, colours: string[], size: number) => {
  for (let i = 0; i < count; i++) {
    c.fillStyle = colours[i % colours.length]
    c.beginPath()
    c.arc(r() * width, r() * height, .5 + r() ** 3 * size, 0, 6.3)
    c.fill()
  }
}

// Water run: a wandering trail that thins and fades as it dries, never a ruled bar.
const trail = (c: Ctx, r: () => number, x: number, y: number, long: number, wide: number, rgb: string, strength: number) => {
  const drift = (r() - .5) * .08
  let radius = wide / 2, lean = drift
  for (let d = 0; d < long;) {
    const left = 1 - d / long, run = 4 + r() * 13
    lean = lean * .68 + drift * .32 + (r() - .5) * .14
    const next = x + lean * run, end = wide * (.12 + .38 * left) * (.55 + r() * .9)
    c.fillStyle = `rgba(${rgb},${strength * left * (.55 + r() * .45)})`
    c.beginPath()
    c.moveTo(x - radius, y + d)
    c.lineTo(x + radius, y + d)
    c.lineTo(next + end, y + d + run)
    c.lineTo(next - end, y + d + run)
    c.fill()
    if (radius > 3 && r() < .12) blob(c, r, x, y + d, radius * 1.6, radius, c.fillStyle)
    x = next
    radius = end
    d += run
  }
}

// A crack that forks now and then, with the light catching one side.
const crack = (c: Ctx, r: () => number, x: number, y: number, steps: number, heading: number) => {
  for (let i = 0; i < steps; i++) {
    heading += (r() - .5) * .9
    const nx = x + Math.cos(heading) * 8, ny = y + Math.sin(heading) * 8
    for (const [dx, colour] of [[1.4, '#b0a69040'], [0, '#0a0807c0']] as const) {
      c.strokeStyle = colour
      c.lineWidth = .6 + 1.4 * (1 - i / steps)
      c.beginPath()
      c.moveTo(x + dx, y)
      c.lineTo(nx + dx, ny)
      c.stroke()
    }
    if (steps > 8 && r() < .07) crack(c, r, nx, ny, Math.floor(steps / 3), heading + (r() < .5 ? -1 : 1) * .9)
    x = nx
    y = ny
  }
}

// Render fallen away in a ragged patch: uneven brick courses behind, shadow under the upper edge, a lit lower lip.
const fallen = (c: Ctx, seed: number, x: number, y: number, rx: number, ry: number) => {
  const r = random(seed), edge = Array.from({ length: 26 }, (_, k) => {
    const a = k / 26 * 6.283, d = .55 + r() * .65
    return [x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d]
  })
  const outline = (dy: number) => {
    c.beginPath()
    for (const [px, py] of edge) c.lineTo(px, py + dy)
    c.closePath()
  }
  outline(3)
  c.fillStyle = '#9a8e7670'
  c.fill()
  c.save()
  outline(0)
  c.clip()
  c.fillStyle = '#5d564a'
  c.fillRect(x - rx * 1.3, y - ry * 1.3, rx * 2.6, ry * 2.6)
  for (let row = y - ry * 1.3; row < y + ry * 1.3;) {
    // Courses of odd heights, some laid as headers or patched with broken bats, each running off level.
    const high = 21 + r() * 12, headers = r() < .25, fall = (r() - .5) * .14
    let drift = 0
    for (let at = x - rx * 1.3 - r() * 70; at < x + rx * 1.3;) {
      const long = headers || r() < .2 ? 14 + r() * 22 : 34 + r() * 60, end = at + long - 2 - r() ** 2 * 14
      drift += (r() - .5) * 6 + fall * long * .3
      c.fillStyle = r() < .12 ? '#1c1713' : ['#4a2e22', '#553a2a', '#3c2b22', '#48403a', '#5e4a38'][Math.floor(r() * 5)]
      c.beginPath()
      for (const [px, py] of [[at, 0], [at + long * .5, -1], [end, 0], [end - 1, high - 6], [at + 2, high - 5]]) c.lineTo(px + (r() - .5) * 5, row + drift + py + (r() - .5) * 5)
      c.fill()
      // Mortar still clings to the broken edges of the exposed brick.
      for (let k = 0; k < long; k++) {
        const px = at + r() * long, py = row + drift + (r() - .5) * 9
        blob(c, r, px, py, 1 + r() * 5, 1 + r() * 3, k % 3 ? '#73695375' : '#211c1770')
      }
      at += long
    }
    row += high
  }
  for (let i = 0; i < 260; i++) {
    c.fillStyle = i % 2 ? '#b4a89030' : '#0a080660'
    c.fillRect(x + (r() - .5) * rx * 2.4, y + (r() - .5) * ry * 2.4, 1 + r() * 4, 1 + r() * 3)
  }
  c.lineWidth = 9
  c.strokeStyle = '#00000080'
  outline(5)
  c.stroke()
  c.restore()
}

// Build up the grain from broad trowel marks down to pinholes in the lime wash.
// Stretch the coarser layers down the wall where water carries dirt through the paint.
function renderGrain(c: Ctx, width: number, height: number, seed: number) {
  const r = random(seed), tile = document.createElement('canvas')
  const brush = tile.getContext('2d')!
  c.save()
  c.globalCompositeOperation = 'overlay'
  for (const [size, stretch, strength] of [[42, 2, .18], [13, 3, .11], [4, 1, .13], [1, 1, .1]]) {
    tile.width = Math.ceil(width / size)
    tile.height = Math.ceil(height / (size * stretch))
    const layer = brush.createImageData(tile.width, tile.height)
    for (let n = 0; n < layer.data.length; n += 4) {
      const value = 255 * r()
      layer.data[n] = layer.data[n + 1] = layer.data[n + 2] = value
      layer.data[n + 3] = 255
    }
    brush.putImageData(layer, 0, 0)
    c.globalAlpha = strength
    c.drawImage(tile, 0, 0, width, height)
  }
  c.restore()
  tile.width = tile.height = 0
}

// Sooted render: flaked patches with a lit lower lip, runs from above and a salt line from rising damp.
// One sheet covers 1.35 m of wall across (as placed) and 2.7 m up, and repeats sideways without a join.
const sooty = new Map<number, T.MeshStandardMaterial>()
export function sootedRender(seed: number) {
  if (!sooty.has(seed)) {
    const map = canvasMap(512, 1024, c => {
      c.fillStyle = '#3a352e'
      c.fillRect(0, 0, 512, 1024)
      for (const across of [-512, 0, 512]) {
        const r = random(seed * 97 + 5)
        c.save()
        c.translate(across, 0)
        for (let i = 0; i < 150; i++) blob(c, r, r() * 512, r() * 1024, 10 + r() * 60, 14 + r() * 90, i % 3 ? '#14100c2c' : '#6a605022')
        // Flaking paint in clusters of small ragged chips.
        for (let i = 0; i < 9; i++) {
          const cx = r() * 512, cy = r() * 1024
          for (let k = 0; k < 14; k++) {
            const x = cx + (r() - .5) * 80, y = cy + (r() - .5) * 110, rx = 3 + r() ** 2 * 18, ry = 3 + r() ** 2 * 22, shape = seed * 900 + i * 20 + k
            blob(c, random(shape), x, y, rx, ry, '#8a7e6866', 3)
            blob(c, random(shape), x, y, rx, ry, i % 3 ? '#58504290' : '#5c3e2c90')
          }
        }
        fallen(c, seed * 31 + 1, 60 + r() * 390, 690 + r() * 130, 30 + r() * 45, 40 + r() * 60)
        fallen(c, seed * 31 + 2, 60 + r() * 390, 180 + r() * 380, 14 + r() * 24, 18 + r() * 34)
        for (let i = 0; i < 5; i++) crack(c, r, r() * 512, r() * 800, 10 + Math.floor(r() * 30), r() * 3.14)
        for (let i = 0; i < 46; i++) trail(c, r, r() * 512, r() ** 1.7 * 700, 60 + r() ** 2 * 460, 2 + r() ** 2 * 16, '10,8,6', .16 + r() * .22)
        // Salt left where the damp stops: a broken tide line that wanders.
        let tide = 790 + r() * 40
        for (let x = 0; x < 512; x += 6) {
          tide += (r() - .5) * 15 + (810 - tide) * .06
          if (r() < .75) blob(c, r, x, tide + r() * 10, 3 + r() * 9, 2 + r() * 6, '#b8ac9436')
          if (r() < .3) trail(c, r, x, tide, 14 + r() * 60, 2 + r() * 3, '184,172,148', .2)
        }
        c.restore()
      }
      const r = random(seed * 53 + 9)
      const damp = c.createLinearGradient(0, 780, 0, 1024)
      damp.addColorStop(0, '#08090700')
      damp.addColorStop(1, '#080907a0')
      c.fillStyle = damp
      c.fillRect(0, 780, 512, 244)
      // The stair return and head wall face the walker at close range.
      if (seed === 5 || seed === 3) renderGrain(c, 512, 1024, seed * 523)
      grains(c, r, 512, 1024, 9000, ['#c8bca41c', '#08060440'], 1.6)
    })
    sooty.set(seed, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .9 }))
  }
  return sooty.get(seed)!
}

// Lays the render at true scale on every face of a wall standing at `at`, so narrow faces are not squeezed
// into stripes and the damp stays at the floor. The shop is placed at half width, hence 2.7 across and 1.35 deep.
export function wallUV(geometry: T.BufferGeometry, at: [number, number, number]) {
  const { position, normal, uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    const x = position.getX(i) + at[0], y = position.getY(i) + at[1], z = position.getZ(i) + at[2]
    const side = Math.abs(normal.getX(i)) > .7, flat = Math.abs(normal.getY(i)) > .7
    uv.setXY(i, side ? z / 1.35 + .37 : (x + 2.4) / 2.7, flat ? z / 1.35 : y / 2.7)
  }
}

export function wallBox(g: T.Object3D, at: [number, number, number], size: [number, number, number], material: T.Material) {
  const mesh = box(g, at, size, material)
  wallUV(mesh.geometry, at)
  return mesh
}

// A surface that also shows light painted over it: a little of its own colour, as the placed shop gives everything
// else, plus `light` multiplied by that colour. Both sheets share the surface's UVs.
export function paintedLight(map: T.CanvasTexture, width: number, height: number, roughness: number, light: (c: Ctx) => void) {
  const base = map.image as HTMLCanvasElement
  const glowMap = canvasMap(width, height, c => {
    const sheet = document.createElement('canvas')
    sheet.width = width
    sheet.height = height
    const s = sheet.getContext('2d')!
    s.fillStyle = '#000'
    s.fillRect(0, 0, width, height)
    light(s)
    s.globalCompositeOperation = 'multiply'
    s.drawImage(base, 0, 0, width, height)
    c.fillStyle = '#000'
    c.fillRect(0, 0, width, height)
    // Phones give placed shops more of their own colour (study-shops.ts).
    c.globalAlpha = lightGraphics ? .42 : .23
    c.drawImage(base, 0, 0, width, height)
    c.globalAlpha = 1
    c.globalCompositeOperation = 'lighter'
    c.drawImage(sheet, 0, 0)
    sheet.width = sheet.height = 0
  }, false, Math.max(base.width, base.height))
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.3, roughness, emissive: '#ffffff', emissiveMap: glowMap, emissiveIntensity: 2 })
}

// Scraped bills: where each hangs (z along the flight, height) and its size in metres, then its tilt. All sizes and
// places are inferred; the recorded detail is only that the wall had posters scraped from it.
const BILLS: [number, number, number, number, number][] = [
  [-.36, 1.74, .27, .38, .02], [-.62, 1.92, .25, .36, -.04], [-.9, 2.05, .28, .4, .03], [-.55, 1.5, .22, .3, .06],
  [-1.16, 2.1, .24, .34, -.02], [-.27, 1.52, .17, .24, -.08], [-1.02, 1.55, .19, .27, .05],
]
const PX = 1024 / 1.66

// The blue-washed wall beside the flight. The lamp's pool on it is painted into its own light, since the
// study keeps only one real lamp.
export function landingWall(width: number, height: number) {
  const W = 1024, H = Math.round(W * height / width)
  const paint = (lit: boolean) => canvasMap(W, H, c => {
    const r = random(2815)
    c.fillStyle = '#6c8688'
    c.fillRect(0, 0, W, H)
    renderGrain(c, W, H, 2816)
    pasteBills(c, BILLS.map(([z, y, wide, high, turn]) => [(.03 - z) / 1.66 * W, (1 - (y - .02) / 2.6) * H, wide * PX, high * PX, turn]))
    // What is left of a chalky dado line, worn through in places; scuffs at shoulder height.
    for (let x = 0; x < W;) {
      const long = 10 + r() * 90
      if (r() < .7) blob(c, r, x + long / 2, H * .72 + Math.sin(x * .011) * 5 + r() * 3, long / 2, 3 + r() * 4, '#b4c4c030')
      x += long
    }
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = i % 3 ? '#14202250' : '#c8d4d040'
      c.lineWidth = 1 + r() * 3
      const x = r() * W, y = H * .6 + r() * H * .4
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 90, y + (r() - .5) * 22)
      c.stroke()
    }
    // Damp climbing from the landing in uneven tongues.
    const damp = c.createLinearGradient(0, H * .65, 0, H)
    damp.addColorStop(0, '#0e161400')
    damp.addColorStop(1, '#0e1614c0')
    c.fillStyle = damp
    c.fillRect(0, H * .65, W, H * .35)
    for (let i = 0; i < 70; i++) blob(c, r, r() * W, H * (.86 + r() * .14), 14 + r() * 50, 20 + r() ** 2 * 170, '#0e181640')
    for (let i = 0; i < 6; i++) crack(c, r, r() * W, r() * H * .7, 16 + Math.floor(r() * 36), r() * 3.14)
    for (let i = 0; i < 40; i++) trail(c, r, r() * W, r() ** 2 * H * .55, 60 + r() ** 2 * 560, 3 + r() ** 2 * 18, '16,26,28', .14 + r() * .24)
    grains(c, r, W, H, 7000, ['#e0ece81c', '#0a101030'], 1.6)
    dampAtSteps(c, H)
    if (!lit) return
    c.globalCompositeOperation = 'multiply'
    const pool = c.createRadialGradient(W * .84, 0, 60, W * .7, H * .1, W * .95)
    pool.addColorStop(0, '#dff4ff')
    pool.addColorStop(.45, '#7a9aa8')
    pool.addColorStop(1, '#141c20')
    c.fillStyle = pool
    c.fillRect(0, 0, W, H)
  })
  const map = paint(false)
  return new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8,
    roughness: .86, emissive: '#ffffff', emissiveMap: paint(true), emissiveIntensity: .5 }))
}

// Seven poured steps fill the well from wall to wall and climb to a dark doorway. The sizes are read off the
// study's own composition, not measured, so they stay provisional.
const RISE = .21, GOING = .18, STEPS = 7
// The well: just clear of the blue wall, the right-hand wall and the back wall (all placed in redsign.ts).
const WELL_LEFT = -2.222, WELL_RIGHT = -.696, WELL_BACK = -1.613
const TOP = STEPS * RISE
// Hand-set formwork: no two rises match and no edge runs quite square. `lift` is the error in height and `skew`
// how far the edge runs out of square, per metre across. The top step keeps its height for the doorway sill, and
// the lowest stays nearly square so it clears the cheek in front of it.
const POUR: [lift: number, skew: number][] = [
  [-.018, .003], [.019, -.024], [-.012, .019], [.016, .027], [-.022, -.012], [.011, -.026], [0, .016],
]
const steps = POUR.map(([lift, skew], i) => ({ top: (i + 1) * RISE + lift, front: -.1 - i * GOING, skew }))

// Carry the damp up the blue wash from each tread, following its actual edge at the left wall.
function dampAtSteps(c: Ctx, height: number) {
  const r = random(3051)
  const leftEdge = steps.map(({ front, skew }) => (.03 - front + skew * (WELL_RIGHT - WELL_LEFT) / 2) * PX)
  for (const [i, { top }] of steps.entries()) {
    const start = leftEdge[i], end = leftEdge[i + 1] ?? (.03 - WELL_BACK) * PX
    const foot = height - (top - .02) * PX
    // Salt gathers at the drying edge. Small islands of bare render join up near the tread.
    let line = 42
    for (let x = start; x < end; x++) {
      line += (r() - .5) * 9 + (40 - line) * .045
      const y = foot - line - (r() - .5) * 12
      if (r() < .62) blob(c, r, x, y, 1 + r() * 4, 1 + r() * 3, '#d8cdb04a')
      if (r() < .18) {
        const size = 2 + r() ** 2 * 11, cy = y + r() * line
        for (let k = 0; k < 12; k++) {
          const px = x + (r() - .5) * size, py = cy + (r() - .5) * size * 1.7
          blob(c, r, px, py + 1, size * .4, size * .3, '#c2b79a99')
          blob(c, r, px, py, size * .4, size * .3, '#453b30cd')
        }
      }
    }
    const stain = c.createLinearGradient(0, foot - 84, 0, foot + 4)
    stain.addColorStop(0, '#17232100')
    stain.addColorStop(.8, '#17232155')
    stain.addColorStop(1, '#0c1212be')
    c.fillStyle = stain
    c.fillRect(start, foot - 84, end - start, 88)
    for (let x = start; x < end; x += 3 + r() * 6) {
      const reach = 8 + r() ** 2 * 42
      blob(c, r, x, foot - reach * .45, 4 + r() * 12, reach * .65, '#16232042')
      if (r() < .55) blob(c, r, x, foot - reach, 2 + r() * 6, 1 + r() * 2, '#c7c3a748')
    }
  }
}

// Runs a step's front out of square. Its back follows the next step's edge, so neighbours never cross.
function outOfSquare(geometry: T.BufferGeometry, front: number, back: number) {
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, at.getZ(i) + at.getX(i) * (at.getZ(i) > 0 ? front : back))
  geometry.computeVertexNormals()
  return geometry
}

// The whole flight shares one sheet, unrolled: across is x, and up the sheet is the distance climbed plus the
// distance gone back, so it runs on unbroken from riser to tread.
const LEFT = -2.25, SPAN = 1.58, CLIMB = 3, SHEET_W = 384, SHEET_H = 1472
// The one sheet does the work of a dozen, so phones keep more of it.
const PHONE_SIDE = 736
const across = (x: number) => (x - LEFT) / SPAN * SHEET_W
const up = (s: number) => SHEET_H * (1 - s / CLIMB)

function stairUV(geometry: T.BufferGeometry, at: T.Vector3) {
  const { position, normal, uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    const x = position.getX(i) + at.x, y = position.getY(i) + at.y, z = position.getZ(i) + at.z
    const side = Math.abs(normal.getX(i)) > .7
    uv.setXY(i, side ? (z + 1.7) / SPAN : (x - LEFT) / SPAN, (y - z - .1) / CLIMB)
  }
}

function stairConcrete() {
  const map = canvasMap(SHEET_W, SHEET_H, c => {
    const r = random(61)
    c.fillStyle = '#4a4033'
    c.fillRect(0, 0, SHEET_W, SHEET_H)
    for (let i = 0; i < 440; i++) blob(c, r, r() * SHEET_W, r() * SHEET_H, 5 + r() * 34, 4 + r() * 20, i % 3 ? '#140e0838' : '#b8a88a1c')
    for (const i of steps.keys()) {
      const s = i * (RISE + GOING) + steps[i].top - (i + 1) * RISE, walk = -1.4 + (r() - .5) * .12, wide = WELL_RIGHT - WELL_LEFT
      // The tread, paler where feet have polished it along the walked line and over the nosing.
      const worn = c.createLinearGradient(across(walk - .6), 0, across(walk + .6), 0)
      worn.addColorStop(0, '#8a786000')
      worn.addColorStop(.5, '#8a786058')
      worn.addColorStop(1, '#8a786000')
      c.fillStyle = worn
      c.fillRect(0, up(s + RISE + GOING), SHEET_W, up(s + RISE) - up(s + RISE + GOING))
      // The nosing itself is rubbed paler still, unevenly from end to end.
      for (let at = WELL_LEFT; at < WELL_RIGHT; at += .035) {
        const near = Math.max(.15, 1 - Math.abs(at - walk) * 1.5)
        blob(c, r, across(at), up(s + RISE + r() * .02), 6 + r() * 9, 5 + r() * 9, `rgba(140,124,98,${near * (.3 + r() * .45)})`)
      }
      for (let k = 0; k < 90; k++) {
        const off = (r() + r() + r() - 1.5) * .42
        blob(c, r, across(walk + off), up(s + RISE + r() ** 2 * .14), 4 + r() * 16, 2 + r() * 8, `rgba(176,158,128,${.3 * (1 - Math.abs(off))})`)
      }
      // Dirt packed into the angle at the foot of the riser and along both walls, where no broom reaches.
      for (let k = 0; k < 80; k++) blob(c, r, across(WELL_LEFT + r() * wide), up(s + (r() - .5) * .05), 4 + r() * 15, 2 + r() ** 2 * 12, '#0e0a0768')
      for (let k = 0; k < 90; k++) {
        const inwards = r() ** 2 * .22, end = k % 2 ? WELL_LEFT + inwards : WELL_RIGHT - inwards
        blob(c, r, across(end), up(s + r() * (RISE + GOING)), 3 + r() * 14, 3 + r() * 14, '#100c0860')
      }
      // A later repair in greyer cement at one end of the nosing, with a ragged joint round it.
      if (i % 3 !== 0) {
        const x = WELL_LEFT + (i % 2 ? .22 : wide - .3) + (r() - .5) * .14, size = .09 + r() * .1
        for (const [grow, colour] of [[1.07, '#100c0838'], [1, '#77705e50']] as const) blob(c, random(880 + i), across(x), up(s + RISE - .01), size * grow * SHEET_W / SPAN, .055 * grow * SHEET_H / CLIMB, colour)
      }
      // Slop run down the riser from the edge above.
      for (let k = 0; k < 8; k++) trail(c, r, across(WELL_LEFT + r() * wide), up(s + RISE - .03), 16 + r() * 70, 2 + r() * 8, '14,10,6', .25 + r() * .3)
    }
    // Old gum and oil trodden flat, then the aggregate showing through the worn skin.
    for (let i = 0; i < 80; i++) blob(c, r, r() * SHEET_W, r() * SHEET_H, 2 + r() * 5, 2 + r() * 5, '#0b090890')
    grains(c, r, SHEET_W, SHEET_H, 9000, ['#d8ccb438', '#0c080460', '#8a6a4a40'], 2)
    for (let i = 0; i < 6; i++) crack(c, r, r() * SHEET_W, r() * SHEET_H, 8 + Math.floor(r() * 16), r() * 3.14)
    // The head of the flight is further from the lane and darker.
    const dusk = c.createLinearGradient(0, up(1.1), 0, up(CLIMB))
    dusk.addColorStop(0, '#08090a00')
    dusk.addColorStop(1, '#08090ab0')
    c.fillStyle = dusk
    c.fillRect(0, 0, SHEET_W, up(1.1))
    // Fine aggregate breaks up the broad patches of wear without another texture.
    const surface = c.getImageData(0, 0, SHEET_W, SHEET_H)
    for (let n = 0; n < surface.data.length; n += 4) {
      const grit = (r() + r() - 1) * 15
      for (let channel = 0; channel < 3; channel++) surface.data[n + channel] += grit
    }
    c.putImageData(surface, 0, 0)
  }, false, PHONE_SIDE)
  const concrete = paintedLight(map, SHEET_W, SHEET_H, .78, stairSpill)
  // Keep fine gravel from breaking the lamp reflection into bright specks.
  concrete.bumpScale = .018
  concrete.emissiveIntensity = 3.6
  return concrete
}

// Follow the lamp across the unrolled concrete. The spill widens with distance.
// Ease into shadow under each lip and leave the grain of the concrete in the light.
function stairSpill(c: Ctx) {
  const beam = c.createLinearGradient(-1, 0, 1, 0)
  beam.addColorStop(0, '#ff702000')
  beam.addColorStop(.24, '#ff681039')
  beam.addColorStop(.48, '#ff8c32fa')
  beam.addColorStop(.6, '#ff7a20ce')
  beam.addColorStop(.85, '#ff601020')
  beam.addColorStop(1, '#ff601000')
  c.fillStyle = beam
  for (let row = 0; row < SHEET_H; row += 2) {
    const s = CLIMB * (1 - row / SHEET_H)
    const x = -1.19 - .045 * s + .024 * Math.sin(s * 5)
    const width = .39 + s * .095 + .025 * Math.sin(s * 11)
    let shade = 1
    for (const { top, front } of steps) {
      const below = top - front - .1 - s
      // The overhang screens the top of the riser. Its exposed edge picks up the warm light.
      shade -= .82 * Math.exp(-(((below - CAP - .014) / .046) ** 2))
    }
    c.globalAlpha = shade * Math.min(1, .53 + s * .48) * Math.min(1, (CLIMB - s) * 3)
    c.setTransform(width * SHEET_W / SPAN, 0, 0, 1, across(x), row)
    c.fillRect(-1, 0, 2, 2)
  }
  c.resetTransform()
  c.globalAlpha = 1
}

const CAP = .036

// A worn poured nosing: a rounded edge dished where it is walked on, with bites broken out of it.
function nosing(width: number, half: number, walk: number, seed: number) {
  const r = random(seed), thick = CAP / 2, round = .012
  const bites = Array.from({ length: 4 }, () => ({ at: (r() - .5) * width * .95, reach: .022 + r() ** 2 * .11, deep: .008 + r() * .013 }))
  // The section, back-bottom round the front to back-top. Repeated points keep the back edges sharp.
  const section: [number, number][] = [[-half, -thick]]
  for (const [cy, from] of [[-thick + round, -Math.PI / 2], [thick - round, 0]]) for (let k = 0; k <= 4; k++) {
    const a = from + k / 4 * Math.PI / 2
    section.push([half - round + Math.cos(a) * round, cy + Math.sin(a) * round])
  }
  section.push([0, thick], [-half, thick], [-half, thick], [-half, -thick])
  const N = 72, P = section.length, points: number[] = [], index: number[] = []
  for (let i = 0; i <= N; i++) {
    const x = -width / 2 + width * i / N, rough = (r() - .5) * .004
    const bite = Math.min(1, bites.reduce((most, b) => Math.max(most, b.deep / .019 * Math.max(0, 1 - ((x - b.at) / b.reach) ** 2) * (.6 + r() * .4)), 0))
    const dish = .007 * Math.exp(-(((x - walk) / .28) ** 2))
    for (const [z, y] of section) {
      const front = Math.max(0, 1 - (half - z) / .14), lip = z > half - .03 ? 1 : 0
      // Compress the entire broken edge so its upper curve never folds through its underside.
      const top = (y + thick) / CAP
      points.push(x, y - top * (dish * front + lip * bite * .019), z - lip * (bite * .036 - rough))
    }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < P - 1; k++) {
    const a = i * P + k, b = a + P
    index.push(a, b, a + 1, b, b + 1, a + 1)
  }
  for (const [i, turn] of [[0, 1], [N, -1]]) {
    const first = points.length / 3
    points.push(points[i * P * 3], 0, 0)
    for (let k = 0; k < P; k++) points.push(...points.slice((i * P + k) * 3, (i * P + k) * 3 + 3))
    for (let k = 1; k < P; k++) index.push(first, ...(turn > 0 ? [first + k, first + k + 1] : [first + k + 1, first + k]))
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

// The mass under one nosing: a poured face that bellies and pits, never a ruled plane.
function riser(width: number, height: number, depth: number, seed: number) {
  const r = random(seed), pits = Array.from({ length: 7 }, () => ({ x: (r() - .5) * width, y: height / 2 - r() * RISE, reach: .02 + r() * .05, deep: .004 + r() * .01 }))
  const geometry = new T.BoxGeometry(width, height, depth, 40, Math.max(2, Math.round(height / .05)), 1)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    if (at.getZ(i) < 0) continue
    const x = at.getX(i), y = at.getY(i)
    let back = .004 + .003 * Math.sin(x * 9 + seed) * Math.sin(y * 23 + x * 4) + .0015 * Math.sin(x * 61 + y * 47 + seed)
    for (const p of pits) back += p.deep * Math.max(0, 1 - ((x - p.x) ** 2 + (y - p.y) ** 2 * 3) / p.reach ** 2)
    at.setZ(i, depth / 2 - back)
  }
  geometry.computeVertexNormals()
  return geometry
}

// The flight, with worn, broken nosings and grit lying in the angle of each riser and along the walls.
export function stairFlight(g: T.Object3D) {
  const concrete = stairConcrete()
  const solid = (at: [number, number, number], geometry: T.BufferGeometry) => {
    const mesh = place(g, new T.Mesh(geometry, concrete), ...at)
    stairUV(geometry, mesh.position)
  }
  const grit = ['#1c1812', '#40362a', '#2e261c', '#4e4232'].map(color => new T.MeshStandardMaterial({ color, roughness: .9, flatShading: true }))
  const pebble = new T.DodecahedronGeometry(1)
  const middle = (WELL_LEFT + WELL_RIGHT) / 2, width = WELL_RIGHT - WELL_LEFT
  for (const [i, { top, front, skew }] of steps.entries()) {
    const next = steps[i + 1]?.skew ?? 0
    // The top step is the small landing before the doorway, so it runs back to the wall.
    const back = steps[i + 1] ? steps[i + 1].front + .003 : WELL_BACK
    const height = top - CAP - .001, lip = front + .028
    const body = riser(width, height - .001, front - back, 3120 + i)
    solid([middle, (height + .001) / 2, (front + back) / 2], outOfSquare(body, skew, next))
    const edge = nosing(width - .012, (lip - back) / 2, .1 + (random(3170 + i)() - .5) * .2, 3150 + i)
    solid([middle, top - CAP / 2, (lip + back) / 2], outOfSquare(edge, skew, next))
    // Crumbs of mortar and dirt on the tread below, heaped towards the walls.
    const scatter = random(3100 + i * 719), floor = i ? steps[i - 1].top : 0
    // Reserve separate strips so the stones cannot intersect, even at the narrow end of a tread.
    const strip = width / 56
    for (let k = 0; k < 56; k++) {
      const at = WELL_LEFT + (k + .4 + scatter() * .2) * strip
      if (scatter() > .18 + .78 * (Math.abs(at - middle) * 2 / width) ** 3) continue
      const rise = .0015 + scatter() ** 3 * .005, deep = .002 + scatter() * .005
      const z = front + (at - middle) * skew + deep + .006 + scatter() ** 2 * .023
      const stone = place(g, new T.Mesh(pebble.clone(), grit[k % 4]), at, floor + rise + .0003, z)
      stone.scale.set(.003 + scatter() * .006, rise, deep)
      stone.rotation.y = scatter() * Math.PI
    }
  }
}

// Sooted render near the tube, carrying its cold light on itself: the placed shop drops that lamp.
export function lampSpill(seed: number, strength: number) {
  const map = sootedRender(seed).map as T.CanvasTexture
  const made = paintedLight(map, 512, 1024, .9, c => {
    const pool = c.createRadialGradient(215, 60, 10, 215, 60, 420)
    pool.addColorStop(0, '#b4e4ee')
    pool.addColorStop(.4, '#4a7480')
    pool.addColorStop(1, '#000000')
    c.fillStyle = pool
    c.fillRect(0, 0, 512, 1024)
  })
  made.emissiveIntensity = 1.7 * strength
  return made
}

const DOOR = { sill: TOP + .006, head: 2.36, x0: -1.815, x1: -.885 }
const BACK_FACE = -1.7

// The upper back wall in one piece with the doorway cut through it, so the opening has the wall's own depth.
export function headWall(g: T.Object3D, material: T.Material) {
  const rect = (path: T.Path, x0: number, y0: number, x1: number, y1: number) => {
    path.moveTo(x0, y0)
    for (const [x, y] of [[x1, y0], [x1, y1], [x0, y1], [x0, y0]]) path.lineTo(x, y)
    return path
  }
  const wall = rect(new T.Shape(), -2.23, 1.32, -.69, 2.68) as T.Shape
  wall.holes.push(rect(new T.Path(), DOOR.x0, DOOR.sill, DOOR.x1, DOOR.head))
  const geometry = new T.ExtrudeGeometry(wall, { depth: .08, bevelEnabled: false })
  wallUV(geometry, [0, 0, BACK_FACE])
  place(g, new T.Mesh(geometry, material), 0, 0, BACK_FACE)
}

// Where the flight goes on up: a doorway into an unlit landing, in a rough concrete frame standing on the back
// wall above the top step. Inferred, so the stair does not end against a blank wall.
export function stairHead(g: T.Object3D) {
  const { sill, head, x0, x1 } = DOOR, face = -1.618
  // Black at the head, with a breath of light from below on the inner wall and damp on it, so the opening is
  // not a flat card.
  const dark = canvasMap(256, 512, c => {
    const r = random(3181)
    c.fillStyle = '#010101'
    c.fillRect(0, 0, 256, 512)
    const spill = c.createRadialGradient(40, 470, 10, 60, 430, 250)
    spill.addColorStop(0, '#1c1813')
    spill.addColorStop(1, '#1c181300')
    c.fillStyle = spill
    c.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 90; i++) blob(c, r, r() * 256, 250 + r() * 262, 4 + r() * 24, 6 + r() * 40, i % 3 ? '#00000016' : '#4a3a2a05')
    for (let i = 0; i < 9; i++) trail(c, r, r() * 256, 200 + r() * 150, 80 + r() * 220, 4 + r() * 12, '0,0,0', .5)
  })
  place(g, new T.Mesh(new T.PlaneGeometry(x1 - x0, head - sill), new T.MeshBasicMaterial({ map: dark })), (x0 + x1) / 2, (sill + head) / 2, BACK_FACE + .001)
  // Return the timber around the reveal. Leave the back of the opening inside the existing wall.
  const reveal = plaster('#392e22', 3191, 3)
  const innerBack = BACK_FACE + .003, innerFront = face + .001
  const depth = innerFront - innerBack, centre = (innerFront + innerBack) / 2
  const clear = x1 - x0 - .058
  for (const x of [x0 + .014, x1 - .014]) {
    box(g, [x, (sill + head) / 2, centre], [.026, head - sill - .004, depth], reveal)
    // A narrow stop set back from the light, short of the threshold and head.
    const inset = x < (x0 + x1) / 2 ? .023 : -.023
    box(g, [x + inset, (sill + head) / 2, centre], [.018, head - sill - .07, .021], reveal)
  }
  box(g, [(x0 + x1) / 2, head - .015, centre], [clear, .026, depth], reveal)
  box(g, [(x0 + x1) / 2, sill + .012, centre], [clear, .022, depth], plaster('#625341', 3192, 2))
  // Ceiling over the well: without it the lamp hangs in a black void. It stops short of the lane's pipes.
  wallBox(g, [(WELL_LEFT + WELL_RIGHT) / 2, 2.726, -.93], [WELL_RIGHT - WELL_LEFT + .004, .048, 1.54], lampSpill(9, 1.05))
  // A poured beam crosses under it.
  wallBox(g, [(WELL_LEFT + WELL_RIGHT) / 2, 2.641, -.78], [WELL_RIGHT - WELL_LEFT - .024, .118, .16], sootedRender(10))
  // The head wall's short lintel, closing the slot between the back wall and the ceiling.
  wallBox(g, [(WELL_LEFT + WELL_RIGHT) / 2, 2.691, -1.66], [WELL_RIGHT - WELL_LEFT, .019, .08], sootedRender(3))
  const frame = lampSpill(8, 1)
  // A worn timber lining just inside the frame, and a threshold bar, so the opening has an edge.
  const lining = plaster('#3f3528', 3190, 2.4)
  for (const x of [x0 + .014, x1 - .014]) box(g, [x, (sill + head) / 2, face + .012], [.026, head - sill - .004, .02], lining)
  box(g, [(x0 + x1) / 2, head - .015, face + .012], [x1 - x0 - .056, .026, .02], lining)
  rod(g, [x0 + .03, sill + .006, face + .014], [x1 - .03, sill + .006, face + .014], .006, '#4a4238', 8)
  for (const x of [x0 - .045, x1 + .045]) wallBox(g, [x, (sill + head - .002) / 2, face + .0225], [.09, head - .002 - sill, .045], frame)
  wallBox(g, [(x0 + x1) / 2, head + .04, face + .0275], [x1 - x0 + .21, .08, .055], frame)
}
