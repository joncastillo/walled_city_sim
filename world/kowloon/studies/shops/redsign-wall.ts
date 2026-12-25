import { T, box, canvasMap, random, place } from './kit'
import { lightGraphics } from '../../../../engine/quality'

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

// Water run: a wandering trail that thins and fades as it dries, never a ruled bar.
const trail = (c: Ctx, r: () => number, x: number, y: number, long: number, wide: number, rgb: string, strength: number) => {
  for (let d = 0; d < long; d += 5) {
    const left = 1 - d / long
    x += (r() - .5) * 2.4
    c.fillStyle = `rgba(${rgb},${strength * left * (.6 + r() * .4)})`
    const w = wide * (.35 + .65 * left) * (.7 + r() * .6)
    c.fillRect(x - w / 2, y + d, w, 6)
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
    const high = 20 + r() * 6
    for (let at = x - rx * 1.3 - r() * 70; at < x + rx * 1.3;) {
      const long = 46 + r() * 42
      c.fillStyle = ['#4a2e22', '#553a2a', '#3c2b22', '#48403a'][Math.floor(r() * 4)]
      c.fillRect(at, row + r() * 2, long - 4 - r() * 3, high - 5)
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
      for (let i = 0; i < 9000; i++) {
        c.fillStyle = i % 2 ? '#c8bca41c' : '#08060440'
        c.fillRect(r() * 512, r() * 1024, 1 + r() * 3, 1 + r() * 3)
      }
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

// A soft warm glow, built from many small ones so its edge is ragged.
export function warmGlow(c: Ctx, seed: number, count: number, at: (r: () => number) => [number, number, number, number]) {
  const s = random(seed)
  for (let i = 0; i < count; i++) {
    const [x, y, reach, strength] = at(s)
    const bloom = c.createRadialGradient(x, y, 0, x, y, reach)
    bloom.addColorStop(0, `rgba(255,${120 + s() * 60},36,${strength})`)
    bloom.addColorStop(1, 'rgba(255,120,30,0)')
    c.fillStyle = bloom
    c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
  }
}

// The blue-washed wall beside the flight. The lamp's pool on it is painted into its own light, since the
// study keeps only one real lamp.
export function landingWall(width: number, height: number) {
  const W = 1024, H = Math.round(W * height / width)
  const paint = (lit: boolean) => canvasMap(W, H, c => {
    const r = random(2815)
    c.fillStyle = '#6c8688'
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 260; i++) blob(c, r, r() * W, r() * H, 14 + r() * 70, 10 + r() * 60, i % 3 ? '#2a3a3c20' : '#a8bcba1c')
    // Ragged paper left by scraped posters, in three columns, with ghosts of print.
    for (let i = 0; i < 90; i++) {
      const x = W * .3 + (i % 3) * W * .17 + (r() - .5) * W * .1, y = H * .16 + r() ** 1.3 * H * .34, w = 8 + r() * 30, h = 12 + r() * 60
      blob(c, random(i + 7), x, y, w, h, '#1c282a50', 4)
      blob(c, random(i + 7), x, y, w, h, ['#a8aa9460', '#5c665e80', '#3a403880', '#8a6a5250'][i % 4])
      if (i % 3 === 0) for (let k = 0; k < 5; k++) {
        c.fillStyle = '#20241e90'
        c.fillRect(x - w * .5 + r() * 6, y - h * .4 + k * 9, w * (.4 + r() * .6), 3)
      }
    }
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
    for (let i = 0; i < 7000; i++) {
      c.fillStyle = i % 2 ? '#e0ece81c' : '#0a101030'
      c.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3)
    }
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

// The whole flight shares one sheet, unrolled: across is x, and up the sheet is the distance climbed plus the
// distance gone back, so it runs on unbroken from riser to tread.
const LEFT = -2.25, SPAN = 1.55, CLIMB = 2.9, SHEET_W = 384, SHEET_H = 1408
// The one sheet does the work of a dozen, so phones keep more of it.
const PHONE_SIDE = 704
const across = (x: number) => (x - LEFT) / SPAN * SHEET_W
const up = (s: number) => SHEET_H * (1 - s / CLIMB)

function stairUV(geometry: T.BufferGeometry, at: T.Vector3) {
  const { position, normal, uv } = geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    const x = position.getX(i) + at.x, y = position.getY(i) + at.y, z = position.getZ(i) + at.z
    const side = Math.abs(normal.getX(i)) > .7
    uv.setXY(i, side ? (z + 1.7) / SPAN : (x - LEFT) / SPAN, (y - z - .09) / CLIMB)
  }
}

// The six steps as laid: middle, width, top and riser face.
const steps = Array.from({ length: 6 }, (_, i) => ({ x: -1.48 - i * .045, w: 1.5 - i * .13, top: (i + 1) * .22, front: -.09 - i * .22 }))

function stairConcrete() {
  const map = canvasMap(SHEET_W, SHEET_H, c => {
    const r = random(61)
    c.fillStyle = '#4a4033'
    c.fillRect(0, 0, SHEET_W, SHEET_H)
    for (let i = 0; i < 420; i++) blob(c, r, r() * SHEET_W, r() * SHEET_H, 5 + r() * 34, 4 + r() * 20, i % 3 ? '#140e0838' : '#b8a88a1c')
    for (const [i, { x, w }] of steps.entries()) {
      const s = i * .44, walk = x + .12
      // The tread, paler where feet have polished it along the walked line and over the nosing.
      c.fillStyle = '#8a786040'
      c.fillRect(0, up(s + .42), SHEET_W, up(s + .17) - up(s + .42))
      // The nosing itself is rubbed paler still, unevenly from end to end.
      for (let at = x - w / 2; at < x + w / 2; at += .035) {
        const near = Math.max(.25, 1 - Math.abs(at - walk) * 1.3)
        blob(c, r, across(at), up(s + .2 + r() * .02), 7 + r() * 9, 8 + r() * 10, `rgba(140,124,98,${near * (.45 + r() * .4)})`)
      }
      for (let k = 0; k < 90; k++) {
        const off = (r() + r() + r() - 1.5) * .42
        blob(c, r, across(walk + off), up(s + .2 + r() ** 2 * .14), 4 + r() * 16, 2 + r() * 8, `rgba(176,158,128,${.3 * (1 - Math.abs(off))})`)
      }
      // Dirt packed into the angle at the foot of the riser and along both ends, where no broom reaches.
      for (let k = 0; k < 70; k++) blob(c, r, across(x - w / 2 + r() * w), up(s + (r() - .5) * .05), 4 + r() * 15, 2 + r() ** 2 * 12, '#0e0a0768')
      for (let k = 0; k < 60; k++) {
        const end = k % 2 ? x - w / 2 : x + w / 2
        blob(c, r, across(end + (r() - .5) * r() * .3), up(s + r() * .44), 3 + r() * 14, 3 + r() * 14, '#100c0850')
      }
      // Slop run down the riser from the edge above.
      for (let k = 0; k < 7; k++) trail(c, r, across(x - w / 2 + r() * w), up(s + .17), 16 + r() * 60, 2 + r() * 7, '14,10,6', .25 + r() * .3)
    }
    // Old gum and oil trodden flat, then the aggregate showing through the worn skin.
    for (let i = 0; i < 80; i++) blob(c, r, r() * SHEET_W, r() * SHEET_H, 2 + r() * 5, 2 + r() * 5, '#0b090890')
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 3 === 0 ? '#d8ccb448' : i % 3 === 1 ? '#0c080460' : '#8a6a4a40'
      c.fillRect(r() * SHEET_W, r() * SHEET_H, 1 + r() ** 3 * 4, 1 + r() ** 3 * 4)
    }
    for (let i = 0; i < 5; i++) crack(c, r, r() * SHEET_W, r() * SHEET_H, 8 + Math.floor(r() * 16), r() * 3.14)
  }, false, PHONE_SIDE)
  // Lamp light from the lane falls in a broken stripe up the flight, weaker the higher it gets.
  return paintedLight(map, SHEET_W, SHEET_H, .78, c => {
    warmGlow(c, 417, 900, r => {
      const s = r() * r() ** .35 * CLIMB, off = (r() + r() - 1) * .24
      return [across(-1.05 + s * .028 + off), up(s), 9 + r() ** 2 * 28, (.05 + r() * .13) * (1 - .6 * s / CLIMB)]
    })
    // Its edges are broken where bars and flex get in the way.
    const r = random(419)
    c.lineCap = 'round'
    for (let i = 0; i < 9; i++) {
      const s = r() * CLIMB
      c.strokeStyle = `rgba(0,0,0,${.35 + r() * .45})`
      c.lineWidth = 3 + r() * 9
      c.beginPath()
      c.moveTo(across(-1.5), up(s))
      c.lineTo(across(-.6), up(s + (r() - .5) * .3))
      c.stroke()
    }
  })
}

// A worn poured nosing: a rounded edge dished where it is walked on, with bites broken out of it.
function nosing(width: number, walk: number, seed: number) {
  const r = random(seed), half = .125, thick = .018, round = .012
  const bites = Array.from({ length: 4 }, () => ({ at: (r() - .5) * width * .95, reach: .018 + r() ** 2 * .07, deep: .006 + r() * .013 }))
  // The section, back-bottom round the front to back-top. Repeated points keep the back edges sharp.
  const section: [number, number][] = [[-half, -thick]]
  for (const [cy, from] of [[-thick + round, -Math.PI / 2], [thick - round, 0]]) for (let k = 0; k <= 4; k++) {
    const a = from + k / 4 * Math.PI / 2
    section.push([half - round + Math.cos(a) * round, cy + Math.sin(a) * round])
  }
  section.push([.03, thick], [-half, thick], [-half, thick], [-half, -thick])
  const N = 64, P = section.length, points: number[] = [], index: number[] = []
  for (let i = 0; i <= N; i++) {
    const x = -width / 2 + width * i / N, rough = (r() - .5) * .004
    const bite = Math.min(1, bites.reduce((most, b) => Math.max(most, b.deep / .019 * Math.max(0, 1 - ((x - b.at) / b.reach) ** 2) * (.6 + r() * .4)), 0))
    const dish = .007 * Math.exp(-(((x - walk) / .28) ** 2))
    for (const [z, y] of section) {
      const front = Math.max(0, Math.min(1, (z + .05) / .15)), lip = z > half - .03 ? 1 : 0, top = y > 0 ? 1 : 0
      points.push(x, y - top * (dish * front + lip * bite * .012), z - lip * (bite * .018 - rough))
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

// Six poured steps with worn, broken nosings and grit lying in the angle of each riser.
export function stairFlight(g: T.Object3D) {
  const concrete = stairConcrete()
  const block = (at: [number, number, number], size: [number, number, number]) => {
    const mesh = box(g, at, size, concrete)
    stairUV(mesh.geometry, mesh.position)
  }
  const edge = (x: number, y: number, z: number, geometry: T.BufferGeometry) => {
    const mesh = place(g, new T.Mesh(geometry, concrete), x, y, z)
    stairUV(geometry, mesh.position)
  }
  const grit = ['#1c1812', '#5a4c3c', '#2e261c', '#776650'].map(color => new T.MeshStandardMaterial({ color, roughness: .9, flatShading: true }))
  const pebble = new T.DodecahedronGeometry(1)
  for (const [i, { x, w, top, front }] of steps.entries()) {
    block([x, top / 2 - .012, front - .11], [w, top - .024, .22])
    edge(x, top - .018, front - .1, nosing(w + .012, .12, 3150 + i))
    // Crumbs of mortar and dirt on the tread below, heaped towards the ends.
    for (let k = 0; k < 44; k++) {
      const q = random(i * 50 + k + 3100), t = q(), rise = .002 + q() ** 3 * .009, deep = .003 + q() * .006
      const at = x + (k % 4 ? (t < .5 ? -1 : 1) * (.5 - (t % .5) ** 2 * 1.6) : t - .5) * (w - .05)
      const stone = place(g, new T.Mesh(pebble.clone(), grit[k % 4]), at, top - .22 + rise + .001, front + deep + .003 + q() ** 2 * .02)
      stone.scale.set(rise * (1.6 + q() * 2), rise, deep)
      stone.rotation.y = (q() - .5) * .12
    }
  }
  // The landing behind the top nosing, and the two small dark steps that turn on up from its corner.
  block([-1.46, 1.268, -1.517], [1.54, .1, .2])
  for (let i = 0; i < 2; i++) {
    const w = .42 - i * .16, x = -.9 - w / 2, top = 1.318 + (i + 1) * .13
    block([x, top - .077, -1.53 - i * .03], [w, .118, .14 - i * .06])
    const lip = new T.BoxGeometry(w + .01, .024, .17 - i * .06)
    edge(x, top - .012, -1.525 - i * .03, lip)
  }
}
