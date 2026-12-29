import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { fbm, hash, smooth } from '../../../materials/lattice-noise'
import { rivetHeads, rustedFlat } from '../../../materials/rusted-flat'

export const panelWidth = .92
const sheetWidth = panelWidth - .003
const ribs = 12
const rails = [.32, 1.52]
const variants = 4
let zinc: T.MeshStandardMaterial | undefined

// A strip of different sheets. Vertical runs break through the zinc first at the cut edges and wet foot.
function sheetFinish() {
  if (zinc) return zinc
  const w = 256 * variants, h = 512
  const relief = new Uint8ClampedArray(w * h * 4)
  const map = canvasMap(w, h, c => {
    const pixels = c.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h, across = u * variants % 1
      const grain = hash(x, y, 401) - .5
      const streak = fbm(u, v, 180, 6, 72, 2)
      const cloud = fbm(u, v, 28, 13, 106, 4)
      const edge = Math.min(across, 1 - across, v * 2, (1 - v) * 2)
      const wet = Math.exp((v - 1) * 12)
      const decay = cloud * .65 + streak * .35 + grain * .15 + .33 * Math.exp(-edge * 55) + wet * .21
      const rust = smooth(.6, .71, decay)
      const tone = 115 + 55 * cloud + 35 * streak + grain * 38 - wet * 54
      const oxide = 148 - smooth(.72, .94, decay) * 66 + grain * 48
      const i = (x + y * w) * 4
      pixels.data[i] = T.MathUtils.lerp(tone, oxide, rust)
      pixels.data[i + 1] = T.MathUtils.lerp(tone, oxide * .55, rust)
      pixels.data[i + 2] = T.MathUtils.lerp(tone * .96, oxide * .31, rust)
      pixels.data[i + 3] = 255
      relief[i] = 115 + grain * 34 + rust * (40 + grain * 68)
      relief[i + 1] = 145 + 98 * rust + grain * 16
      relief[i + 2] = 75 * (1 - rust)
      relief[i + 3] = 255
    }
    c.putImageData(pixels, 0, 0)
  })
  const surface = canvasMap(w, h, c => c.putImageData(new ImageData(relief, w, h), 0, 0))
  surface.colorSpace = T.NoColorSpace
  zinc = new T.MeshStandardMaterial({
    map, bumpMap: surface, bumpScale: .003, roughnessMap: surface, metalnessMap: surface, metalness: 1,
    side: T.DoubleSide, vertexColors: true,
  })
  return zinc
}

// Inferred fixings and dimensions. Local origin at the left foot, road facing -Z.
export function siteFence(count: number, draw: () => number) {
  const group = new T.Group()
  group.name = 'site-fence'
  const span = panelWidth * count
  const panels: T.BufferGeometry[] = [], frame: T.BufferGeometry[] = []
  const heads: [number, number][] = []
  const stock = (width: number, height: number, depth: number, x: number, y: number, z: number) => {
    const bar = new T.BoxGeometry(width, height, depth)
    const uv = bar.attributes.uv
    for (let j = 0; j < uv.count; j++) {
      const u = uv.getX(j), v = uv.getY(j)
      if (height > width) uv.setXY(j, v, u)
      else uv.setX(j, u * width / 2)
    }
    frame.push(bar.translate(x, y, z))
  }
  // The rail fronts clear the deepest folds by 1 mm. Posts stand just behind the rails.
  for (const y of rails) stock(span, .055, .034, span / 2, y, .035)
  for (let i = 0; i <= count; i++) {
    const x = T.MathUtils.clamp(i * panelWidth, .035, span - .035)
    stock(.07, 2.098, .07, x, 1.051, .088)
  }
  for (let k = 0; k < count; k++) {
    // Keep the two draws per panel used by the street layout.
    const tint = new T.Color(['#d9b8a1', '#e1e5df', '#a4c3bb', '#cd9782'][Math.floor(draw() * 4)])
    const height = 1.8 + draw() * .25
    const sheet = new T.PlaneGeometry(sheetWidth, 1, ribs * 8, 8)
    const { position, uv } = sheet.attributes
    const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
    const variant = k % variants
    const mirror = Math.floor(k / variants) % 2
    const dent = hash(k, 0, 41)
    // Keep the sheet straight at the two rails. Only the free spans can buckle.
    const rows = [.016, .28, .36, .69, .84, .99, 1.48, 1.56, height]
    for (let j = 0; j < position.count; j++) {
      const u = uv.getX(j), row = Math.round(uv.getY(j) * 8)
      const x = k * panelWidth + .0015 + u * sheetWidth
      const lip = .014 * Math.sin(k * 13 + u * 3) + .003 * Math.sin(u * 45 + k)
      const y = rows[row] + (row === 8 ? lip : 0)
      const v = rows[row] / height
      const buckle = Math.exp(-(((u - dent) / .17) ** 2))
      const bend = row === 0 ? -.022 * buckle : row === 4 ? .034 * buckle : 0
      const wave = Math.cos(2 * Math.PI * ribs * u)
      position.setXYZ(j, x, y, .017 * wave + bend)
      uv.setXY(j, (variant + .004 + (mirror ? 1 - u : u) * .992) / variants, .002 + v * .996)
      const shade = (.91 - .09 * wave) * (.65 + .35 * smooth(0, .16, v))
      colors.setXYZ(j, tint.r * shade, tint.g * shade, tint.b * shade)
    }
    sheet.setAttribute('color', colors)
    sheet.computeVertexNormals()
    panels.push(sheet)
    for (const y of rails) for (const rib of [1, 6, 10]) {
      // Rotating the heads to face the road also reverses X.
      const x = k * panelWidth + .0015 + (rib + .5) * sheetWidth / ribs
      heads.push([-x, y])
    }
  }
  frame.push(rivetHeads(heads).rotateY(Math.PI).translate(0, 0, -.018))
  group.add(new T.Mesh(mergeGeometries(panels), sheetFinish()), new T.Mesh(mergeGeometries(frame), rustedFlat()))
  return group
}
