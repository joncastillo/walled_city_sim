import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { clamp, fbm, hash, smooth } from '../../../../../materials/lattice-noise'
import { onceLoaded } from '../../../../../materials/painted'

// The painted surfaces of the lane's refuse bins. All wear is laid from noise, so no mark repeats as a stamp.

// Heights of the pressed hoops, as shares of the wall.
export const hoops = [.16, .5, .84]

const W = 1024, H = 512
type Fields = Record<'cloud' | 'patch' | 'fine' | 'run' | 'spangle', Float32Array>
// Worked out once and shared: each bin reads them from its own starting column.
let fields: Fields | undefined
function noiseFields(): Fields {
  if (fields) return fields
  const f = fields = { cloud: new Float32Array(W * H), patch: new Float32Array(W * H), fine: new Float32Array(W * H),
    run: new Float32Array(W * H), spangle: new Float32Array(W * H) }
  const cell = 16, across = W / cell
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, u = x / W, v = y / H
    f.cloud[i] = fbm(u, v, 7, 4, 11, 5)
    f.patch[i] = fbm(u, v, 22, 11, 23, 5)
    f.fine[i] = fbm(u, v, 170, 85, 37, 2)
    f.run[i] = fbm(u, v, 96, 3, 41, 3)
    // Zinc crystals: each pixel takes the shade of the nearest seed point.
    let nearest = 1e9, shade = 0
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell)
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const gx = cx + dx, gy = cy + dy, wx = (gx + across) % across
      const d = (x - (gx + hash(wx, gy, 3)) * cell) ** 2 + (y - (gy + hash(wx, gy, 4)) * cell) ** 2
      if (d < nearest) { nearest = d; shade = hash(wx, gy, 5) }
    }
    f.spangle[i] = shade
  }
  return f
}

const zincTone = [128, 134, 129], chalk = [172, 174, 164], dull = [88, 90, 82]
const stain = [150, 92, 44], scale = [104, 52, 24], pit = [46, 28, 18]
const slop = [70, 56, 34], mud = [66, 56, 40]

// One working colour, changed in place: a new list for every mix of every pixel doubled the painting time.
const color = [0, 0, 0]
function set(to: number[]) { color[0] = to[0]; color[1] = to[1]; color[2] = to[2] }
function blend(to: number[], t: number) {
  if (t <= 0) return
  for (let i = 0; i < 3; i++) color[i] += (to[i] - color[i]) * t
}
function shade(by: number) { color[0] += by; color[1] += by; color[2] += by }

// Rust creeps out from where water lies: an orange stain first, then brown scale, then dark pits.
function rust(amount: number, grain: number) {
  if (amount <= .57) return
  blend(stain, smooth(.57, .72, amount) * .55)
  blend(scale, smooth(.66, .73, amount) * (.75 + .25 * grain))
  blend(pit, smooth(.72, .8, amount) * smooth(.42, .7, grain))
}

// Scratches of every length, each a shallow bend that fades at its ends.
function scratches(c: CanvasRenderingContext2D, r: () => number, count: number, w: number, top: number, h: number) {
  c.lineCap = 'round'
  for (let i = 0; i < count; i++) {
    const x = r() * w, y = top + r() ** .7 * h, long = 5 + r() ** 3 * 110, a = (r() - .5) * .9
    const ex = x + Math.cos(a) * long, ey = y + Math.sin(a) * long
    const fade = c.createLinearGradient(x, y, ex, ey), tone = r() < .65 ? '205,208,196' : '48,42,30'
    const strength = .12 + r() ** 2 * .5
    fade.addColorStop(0, `rgba(${tone},0)`); fade.addColorStop(.4, `rgba(${tone},${strength})`); fade.addColorStop(1, `rgba(${tone},0)`)
    c.strokeStyle = fade; c.lineWidth = .5 + r() ** 2 * 1.3
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + ex) / 2 + (r() - .5) * 8, (y + ey) / 2 + (r() - .5) * 8, ex, ey); c.stroke()
  }
}

// The word as a brush left it: a mask, read back to be worn through.
function lettering(seed: number) {
  const surface = document.createElement('canvas')
  surface.width = 160; surface.height = 250
  const c = surface.getContext('2d', { willReadFrequently: true })!
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'
  c.font = '900 104px "KaiTi","Noto Serif CJK TC",serif'
  const word = [...(seed % 2 ? '\u5783\u573e' : '\u5ee2\u7269')]
  word.forEach((ch, i) => c.fillText(ch, 80 + (i ? -3 : 2), 68 + i * 112))
  return c.getImageData(0, 0, 160, 250).data
}

// Galvanised sheet: crystal spangle, white oxide, dirt run down from the rim, rust from the creases and the floor.
export function zincSkin(seed: number) {
  const r = random(seed)
  const zinc = canvasMap(W, H, c => {
    const f = noiseFields(), slide = Math.floor(r() * W), word = lettering(seed)
    const picture = c.createImageData(W, H), d = picture.data
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + (x + slide) % W
      const cloud = f.cloud[i], patch = f.patch[i], fine = f.fine[i], v = 1 - y / H
      set(zincTone)
      blend(chalk, smooth(.52, .72, cloud) * .75)
      blend(dull, smooth(.5, .28, cloud))
      const spangle = (f.spangle[i] - .5) * 17 + (fine - .5) * 22
      shade(spangle)
      // Slop from the rim finds its own thin, broken ways down.
      const run = f.run[y * W + (x + slide + Math.round((patch - .5) * 14)) % W]
      blend(slop, smooth(.56, .76, run) * smooth(.35, 1, v + (cloud - .5) * .8) * .7)
      // Muck lies on each hoop and water hangs in the crease under it.
      let crease = 0, shelf = 0
      for (const at of hoops) {
        const off = v - at
        crease = Math.max(crease, Math.exp(-(((off + .036) / .016) ** 2)), off < -.036 ? Math.exp((off + .036) / .045) * smooth(.5, .72, run) : 0)
        shelf = Math.max(shelf, Math.exp(-(((off - .034) / .009) ** 2)))
      }
      blend(mud, shelf * smooth(.3, .65, patch) * .8)
      const low = smooth(.2, 0, v + (cloud - .5) * .16)
      blend(mud, low * (.35 + .5 * smooth(.35, .65, patch)))
      // Less rust where the word was brushed on, so it still reads.
      const tx = Math.round(x - 432 + (patch - .5) * 6), ty = Math.round(y - 112 + (cloud - .5) * 6)
      const front = smooth(130, 70, Math.abs(x - 512))
      rust(patch + (fine - .5) * .27 + crease * .11 + low * .12 + smooth(.93, 1, v) * .08 - front * .07 - .015, fine)
      // Splashes thrown up off the paving.
      blend(pit, smooth(.66, .78, fine) * smooth(.3, .04, v) * .8)
      // Red house paint brushed across the front, thin in places and flaked in others.
      if (tx >= 0 && tx < 160 && ty >= 0 && ty < 250) {
        const paint = word[(ty * 160 + tx) * 4 + 3] / 255 * smooth(.3, .42, patch * .6 + fine * .4) * (.7 + .3 * smooth(.3, .6, run))
        blend([126 + spangle, 36, 27], paint * .93)
      }
      const o = (y * W + x) * 4
      d[o] = color[0]; d[o + 1] = color[1]; d[o + 2] = color[2]; d[o + 3] = 255
    }
    c.putImageData(picture, 0, 0)
    scratches(c, r, 300, W, 60, H - 70)
  })
  spangled(zinc, 4, 2)
  return zinc
}

// The lid seen from above: dust, grime banked against each bead, a greasy patch round the handle and rust in blooms.
export function lidSkin(seed: number) {
  const r = random(seed * 7 + 3), size = 384
  const lid = canvasMap(size, size, c => {
    const f = noiseFields(), slide = Math.floor(r() * W)
    const picture = c.createImageData(size, size), d = picture.data
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * W + (x + slide) % W
      const cloud = f.cloud[i], patch = f.patch[i], fine = f.fine[i]
      // Metres from the middle: the sheet covers .44 m.
      const dx = (x / size - .5) * .44, dz = (y / size - .5) * .44
      const far = Math.hypot(dx, dz)
      // Water wicks under the strap ends. Oxide spreads unevenly past their edges.
      const edge = Math.hypot(Math.max(0, Math.abs(Math.abs(dx) - .048) - .008), Math.max(0, Math.abs(dz) - .009))
      const seep = smooth(.009, 0, edge + (fine - .5) * .004)
      set(zincTone)
      blend(chalk, smooth(.5, .72, cloud) * .7)
      blend(dull, smooth(.5, .28, cloud))
      const spangle = (f.spangle[i] - .5) * 17 + (fine - .5) * 22
      shade(spangle)
      const banked = Math.max(...[.069, .127, .183].map(at => Math.exp(-(((far - at) / .006) ** 2))))
      blend(mud, banked * smooth(.3, .66, patch) * .75)
      blend(slop, smooth(.075, .02, far + (patch - .5) * .09) * .6)
      blend([142, 134, 112], smooth(.45, .75, patch * .5 + fine * .5) * .35)
      rust(patch + (fine - .5) * .28 + banked * .07 + seep * .28 - .04, fine)
      // Handling rubs the projecting beads bright in short patches.
      const ridge = Math.min(Math.abs(far - .063), Math.abs(far - .120), Math.abs(far - .213))
      blend([184, 183, 170], smooth(.0025, 0, ridge) * smooth(.36, .65, patch) * .55)
      const o = (y * size + x) * 4
      d[o] = color[0]; d[o + 1] = color[1]; d[o + 2] = color[2]; d[o + 3] = 255
    }
    c.putImageData(picture, 0, 0)
    scratches(c, r, 120, size, 20, size - 40)
  })
  spangled(lid, 2, 2)
  return lid
}

// The scanned spangle of galvanised tin, faint over the paint, once its picture has arrived.
function spangled(map: T.CanvasTexture, across: number, down: number) {
  onceLoaded('galvtin', image => {
    const canvas = map.image as HTMLCanvasElement, c = canvas.getContext('2d')!
    c.globalCompositeOperation = 'soft-light'
    c.globalAlpha = .35
    for (let x = 0; x < across; x++) for (let y = 0; y < down; y++)
      c.drawImage(image, x * canvas.width / across, y * canvas.height / down, canvas.width / across, canvas.height / down)
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
    map.needsUpdate = true
  })
}

// How the skin takes the light, read off its own paint: rust, muck and red lettering are dull, bare scrapes are bright.
// Roughness goes in green and metalness in blue, as the standard material reads them.
function zincResponse(skin: T.Texture) {
  const map = canvasMap(512, 256, c => {
    c.drawImage(skin.image as HTMLCanvasElement, 0, 0, 512, 256)
    const picture = c.getImageData(0, 0, 512, 256), d = picture.data
    for (let i = 0; i < d.length; i += 4) {
      const light = (d[i] + d[i + 1] + d[i + 2]) / 3
      const warm = clamp((d[i] - d[i + 2] - 12) / 45), dark = clamp((110 - light) / 70), bright = clamp((light - 150) / 60)
      d[i + 1] = 255 * clamp(.52 + .36 * warm + .25 * dark - .12 * bright)
      d[i + 2] = 255 * clamp(.62 - .5 * warm - .3 * dark + .15 * bright)
    }
    c.putImageData(picture, 0, 0)
  })
  map.colorSpace = T.NoColorSpace
  return map
}

export function zincMaterial(map: T.Texture, light: boolean) {
  if (light) return new T.MeshStandardMaterial({ map, roughness: .55, metalness: .5 })
  const response = zincResponse(map)
  // The paint doubles as a height map, so scale and pits catch the light.
  return new T.MeshStandardMaterial({ map, roughnessMap: response, metalnessMap: response, bumpMap: map, bumpScale: .6, roughness: 1, metalness: 1 })
}

// Iron that stands in the wet: scale, dark pits and a little zinc left in patches.
let iron: T.MeshStandardMaterial | undefined
export function rustMaterial() {
  if (iron) return iron
  const map = canvasMap(W, 64, c => {
    const f = noiseFields(), picture = c.createImageData(W, 64), d = picture.data
    for (let y = 0; y < 64; y++) for (let x = 0; x < W; x++) {
      const i = (y + 200) * W + x, cloud = f.cloud[i], patch = f.patch[i], fine = f.fine[i]
      set([92, 56, 34])
      blend([134, 76, 36], smooth(.45, .66, patch))
      blend(pit, smooth(.5, .3, cloud) * .8)
      blend([104, 108, 100], smooth(.57, .68, cloud) * smooth(.6, .4, patch))
      const speck = (fine - .5) * 70
      const o = (y * W + x) * 4
      d[o] = color[0] + speck; d[o + 1] = color[1] + speck * .8; d[o + 2] = color[2] + speck * .6; d[o + 3] = 255
    }
    c.putImageData(picture, 0, 0)
  })
  return iron = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1, roughness: .78, metalness: .35 })
}

// The wet round the foot: an uneven stain, darkest under the bin, with rust washed out along its edge.
let damp: T.MeshBasicMaterial | undefined
export function dampRing() {
  return damp ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(256, 256, c => {
    const f = noiseFields(), picture = c.createImageData(256, 256), d = picture.data
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const i = y * W + x, far = Math.hypot(x - 128, y - 128) / 128
      const edge = far + (f.cloud[i] - .5) * 1.1 + (f.patch[i] - .5) * .5
      const wet = smooth(.84, .62, edge) * .3 + smooth(.62, .46, far) * .32
      const washed = smooth(.54, .66, f.patch[i]) * Math.exp(-(((edge - .6) / .09) ** 2))
      set([16, 13, 8])
      blend([104, 56, 22], washed)
      const o = (y * 256 + x) * 4
      d[o] = color[0]; d[o + 1] = color[1]; d[o + 2] = color[2]
      d[o + 3] = 255 * clamp(wet + washed * .3 + (f.fine[i] - .5) * .1 * smooth(.95, .6, far)) * smooth(1, .85, far)
    }
    c.putImageData(picture, 0, 0)
  }) })
}
