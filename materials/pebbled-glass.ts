import * as T from 'three'
import { canvasMap } from './canvas-map'
import { laneReflection } from './shop-reflection'

// Pebbled obscure glass with a dim room behind it. One field of crinkles, repeating every 512 mm, is pressed into
// every pane: each pane takes its own part of it, at true size, and bends its own view of the room through it.
const SIZE = 512, CELLS = 54

type Grain = { height: Float32Array, normal: T.Texture }
let grain: Grain | undefined

function crinkles(): Grain {
  if (grain) return grain
  let seed = 7
  const r = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  // Smooth noise that wraps, to bend the cells so that no two crinkles are the same shape.
  const noise = (cells: number) => {
    const at = Float32Array.from({ length: cells * cells }, r)
    return (x: number, y: number) => {
      const u = x / SIZE * cells, v = y / SIZE * cells, i = Math.floor(u), j = Math.floor(v)
      const ease = (t: number) => t * t * (3 - 2 * t), a = ease(u - i), b = ease(v - j)
      const get = (p: number, q: number) => at[((q % cells + cells) % cells) * cells + (p % cells + cells) % cells]
      return (get(i, j) * (1 - a) + get(i + 1, j) * a) * (1 - b) + (get(i, j + 1) * (1 - a) + get(i + 1, j + 1) * a) * b
    }
  }
  const warpX = noise(40), warpY = noise(40), swell = noise(11), tooth = noise(230)
  const points = Array.from({ length: CELLS * CELLS }, () => [.08 + r() * .84, .08 + r() * .84, .35 + r() * .65])
  const height = new Float32Array(SIZE * SIZE), step = SIZE / CELLS
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const u = (x + (warpX(x, y) - .5) * 11) / step, v = (y + (warpY(x, y) - .5) * 11) / step
    const i = Math.floor(u), j = Math.floor(v)
    let first = 9, second = 9, tall = 0
    for (let q = j - 1; q <= j + 1; q++) for (let p = i - 1; p <= i + 1; p++) {
      const [px, py, high] = points[((q + CELLS) % CELLS) * CELLS + (p + CELLS) % CELLS]
      const d = Math.hypot(u - p - px, v - q - py)
      if (d < first) { second = first; first = d; tall = high } else if (d < second) second = d
    }
    const rise = Math.min(1, (second - first) / .75)
    height[y * SIZE + x] = rise * (2 - rise) * tall * .75 + swell(x, y) * .7 + tooth(x, y) * .09
  }
  // The same field as a normal map, one pixel to the millimetre.
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE
  const c = canvas.getContext('2d')!, image = c.createImageData(SIZE, SIZE)
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const [dx, dy] = slope(height, x, y)
    const nx = -dx * 2.6, ny = dy * 2.6, long = Math.hypot(nx, ny, 1)
    image.data.set([128 + 127 * nx / long, 128 + 127 * ny / long, 128 + 127 / long, 255], (y * SIZE + x) * 4)
  }
  c.putImageData(image, 0, 0)
  const normal = new T.CanvasTexture(canvas)
  normal.wrapS = normal.wrapT = T.RepeatWrapping
  normal.anisotropy = 4
  return grain = { height, normal }
}

function slope(height: Float32Array, x: number, y: number): [number, number] {
  const at = (p: number, q: number) => height[(q & (SIZE - 1)) * SIZE + (p & (SIZE - 1))]
  return [at(x + 1, y) - at(x - 1, y), at(x, y + 1) - at(x, y - 1)]
}

// What stands behind the glass, out of focus: a lamp, washing hung up to dry, a window bar.
function backRoom(r: () => number, warm: number) {
  const room = document.createElement('canvas'); room.width = room.height = 128
  const b = room.getContext('2d', { willReadFrequently: true })!
  const sky = b.createLinearGradient(0, 0, 0, 128)
  sky.addColorStop(0, '#2c3a36'); sky.addColorStop(.55, '#54685f'); sky.addColorStop(1, '#27302a')
  b.fillStyle = sky; b.fillRect(0, 0, 128, 128)
  const x = 30 + r() * 70, y = 25 + r() * 50, R = 45 + r() * 30, lamp = b.createRadialGradient(x, y, 0, x, y, R)
  lamp.addColorStop(0, 'rgba(236,196,120,' + warm + ')'); lamp.addColorStop(1, 'rgba(60,70,60,0)')
  b.fillStyle = lamp; b.fillRect(0, 0, 128, 128)
  b.filter = 'blur(2px)'
  for (const tone of ['rgba(150,160,170,.45)', 'rgba(122,60,46,.55)', 'rgba(190,184,160,.4)']) {
    b.fillStyle = tone; b.fillRect(r() * 112, 20 + r() * 40, 10 + r() * 20, 30 + r() * 55)
  }
  b.fillStyle = 'rgba(12,16,12,.65)'
  b.fillRect(20 + r() * 85, 0, 5, 128)
  b.fillRect(0, 35 + r() * 55, 128, 6)
  return b.getImageData(0, 0, 128, 128).data
}

// Dirt on the lane face of one pane. The same marks are drawn in their own tones for colour and in white for dullness.
function dirt(w: number, h: number, seed: number, silt: number) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h
  const c = canvas.getContext('2d')!
  let s = seed
  const r = () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296
  const blot = (x: number, y: number, R: number, tone: string, strength: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, R)
    g.addColorStop(0, 'rgba(' + tone + ',' + strength + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
    c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
  }
  // Grease and soot banked on the bottom bead, higher at one side than the other, never a level line.
  // How filthy this pane is: some have been wiped or replaced since, others never.
  const foul = .25 + r() * .75
  const left = foul * (.03 + r() * r() * .4), right = foul * (.03 + r() * r() * .4)
  for (let i = 0; i < 150; i++) {
    const t = r(), deep = (left + (right - left) * t) * h
    blot(t * w, h - r() * r() * deep, 5 + r() * w * .1, '34,27,14', (.14 + r() * .34) * (.4 + foul * .6) * silt)
  }
  // Grime that a cloth never reaches, along the putty and into the corners.
  for (let i = 0; i < 150; i++) {
    const t = r(), side = i % 4, inset = r() * r() * 8
    blot(side < 2 ? t * w : side === 2 ? inset : w - inset, side === 0 ? inset : side === 1 ? h - inset : t * h, 3 + r() * 11, '30,25,15', .2 + r() * .3)
  }
  for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) blot(x, y, 20 + r() * w * .28, '28,23,13', .3 + r() * .4)
  // A film of old dust, blotched where it has been wetted and dried, and one patch wiped half clear.
  for (let i = 0; i < 18; i++) blot(r() * w, r() * h, 14 + r() * w * .24, i % 3 ? '92,80,54' : '168,164,142', .1 + r() * .2)
  c.globalCompositeOperation = 'destination-out'
  blot(w * (.25 + r() * .5), h * (.25 + r() * .35), w * (.16 + r() * .14), '0,0,0', .7)
  c.globalCompositeOperation = 'source-over'
  // Rain runs: thin, crooked, ending in a drop's dried ring.
  for (let i = 0, n = 5 + r() * 9; i < n; i++) {
    let x = r() * w, y = r() * h * .45
    const long = h * (.15 + r() * .5)
    c.strokeStyle = 'rgba(' + (i % 3 ? '40,34,20,' : '196,192,170,') + (.2 + r() * .3) + ')'; c.lineWidth = 1 + r() * 2.4; c.beginPath(); c.moveTo(x, y)
    for (let k = 0; k < 8; k++) c.lineTo(x += (r() - .5) * 4, y += long / 8)
    c.stroke()
    blot(x, y, 2 + r() * 3, '150,140,112', .4)
  }
  // Fly dirt, in a few small gatherings and not evenly over the glass.
  for (let k = 0; k < 4; k++) {
    const x = r() * w, y = r() * h
    for (let i = 0; i < 18; i++) {
      c.fillStyle = 'rgba(18,15,9,' + (.3 + r() * .5) + ')'; c.beginPath()
      c.arc(x + (r() - .5) * r() * 90, y + (r() - .5) * r() * 90, .35 + r() ** 4 * 1.8, 0, 7); c.fill()
    }
  }
  return canvas
}

/** One pane, of the given size in metres. `warm` is the lamp behind it, `lift` its own light. A crack runs through
 *  the point given as fractions of the pane from its top left corner. `silt` scales the grime banked along the foot. */
export function pebbled(r: () => number, warm: number, lift: number, width = .27, height = .3, crack?: [number, number], silt = 1) {
  const field = crinkles()
  const ox = Math.floor(r() * SIZE), oy = Math.floor(r() * SIZE)
  const W = Math.min(448, Math.round(width * 900)), H = Math.min(448, Math.round(height * 900))
  const room = backRoom(r, warm)
  const seed = Math.floor(r() * 4294967296)
  const marks = dirt(W, H, seed, silt)
  const map = canvasMap(W, H, c => {
    const image = c.createImageData(W, H)
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const gx = ox + Math.floor(x / W * width * 1000), gy = oy + Math.floor(y / H * height * 1000)
      const [dx, dy] = slope(field.height, gx, gy)
      // Each slope throws the eye sideways into the room, and catches a little more light where it faces up.
      const u = Math.max(0, Math.min(127, Math.round(x / W * 128 + dx * 42)))
      const v = Math.max(0, Math.min(127, Math.round(y / H * 128 + dy * 42)))
      const from = (v * 128 + u) * 4, shine = 1 + Math.max(-.2, Math.min(.26, dy * .5 + dx * .22))
      // Obscure glass turns the light behind it milky.
      image.data.set([(room[from] * .6 + 70) * shine, (room[from + 1] * .6 + 76) * shine, (room[from + 2] * .6 + 74) * shine, 255], (y * W + x) * 4)
    }
    c.putImageData(image, 0, 0)
    c.drawImage(marks, 0, 0, W, H)
    if (crack) {
      // A crack from edge to edge: a bright broken face with its shadow beside it, and a short branch.
      const x = crack[0] * W, y = crack[1] * H
      // It runs in small jogs from crinkle to crinkle, and catches the light in some lengths and not in others.
      let k = 0
      const jag = () => { const n = Math.sin(++k * 91.7 + seed % 1000) * 43758.5; return n - Math.floor(n) }
      for (const line of [[[0, y - H * .2], [W * .2, y - H * .13], [W * .34, y - H * .1], [x, y], [x + W * .13, y + H * .11], [W, y + H * .17]], [[x, y], [x + W * .06, 0]]])
        for (let i = 1; i < line.length; i++) {
          const [ax, ay] = line[i - 1], [bx, by] = line[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 9)
          let px = ax, py = ay
          for (let j = 1; j <= n; j++) {
            const qx = ax + (bx - ax) * j / n + (j < n ? (jag() - .5) * 4 : 0), qy = ay + (by - ay) * j / n + (j < n ? (jag() - .5) * 4 : 0)
            const glint = jag()
            for (const [tone, shift] of [['rgba(12,16,14,' + (.55 + glint * .35) + ')', 1.6], ['rgba(214,228,220,' + (.3 + glint * glint * .65) + ')', 0]] as const) {
              c.strokeStyle = tone; c.lineWidth = 1 + glint * .6; c.beginPath(); c.moveTo(px + shift, py + shift); c.lineTo(qx + shift, qy + shift); c.stroke()
            }
            px = qx; py = qy
          }
        }
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  // Clean glass is glossy; soot and dried runs are dull.
  const dull = canvasMap(W >> 1, H >> 1, c => {
    const white = document.createElement('canvas'); white.width = W >> 1; white.height = H >> 1
    const k = white.getContext('2d')!
    k.drawImage(marks, 0, 0, W >> 1, H >> 1)
    k.globalCompositeOperation = 'source-in'; k.fillStyle = '#e0e0e0'; k.fillRect(0, 0, W, H)
    c.fillStyle = '#242424'; c.fillRect(0, 0, W, H)
    c.drawImage(white, 0, 0)
  })
  dull.colorSpace = T.NoColorSpace
  dull.wrapS = dull.wrapT = T.ClampToEdgeWrapping
  // A view of the shared crinkles at this pane's own place. Clones share one picture on the graphics card.
  const normal = field.normal.clone()
  normal.repeat.set(width * 1000 / SIZE, height * 1000 / SIZE)
  normal.offset.set(ox / SIZE, 1 - normal.repeat.y - oy / SIZE)
  // The crinkles are pressed into the inner face. The face to the lane is smooth, so it mirrors the lane in one
  // piece over the broken light behind, except where dirt has dulled it.
  return new T.MeshPhysicalMaterial({ map, normalMap: normal, normalScale: new T.Vector2(.3, .3), roughnessMap: dull, roughness: 1,
    metalness: 0, clearcoat: 1, clearcoatRoughness: 1, clearcoatRoughnessMap: dull, envMap: laneReflection(), envMapIntensity: 3.5,
    emissive: '#ffffff', emissiveMap: map, emissiveIntensity: lift })
}
