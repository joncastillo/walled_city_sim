import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { chalkStroke } from '../../../../components/signs/chalk-writing'
import { loosen } from '../../../../components/signs/pasted-paper'
import { canvasMap } from '../../../../materials/canvas-map'
import { fbm, hash, smooth } from '../../../../materials/lattice-noise'

// Posters-8. Keep the original tracing in the 580 by 360 study frame.
// The outline, wear and remains of paper below it are inferred.
function tracing(c: CanvasRenderingContext2D) {
  const r = random(95)
  const stroke = (p: number[], w = 7) => chalkStroke(c, p.map((v, i) => (i % 2 ? 150 : 40) + v / 3), w, r)
  stroke([182, 142, 125, 212, 80, 274], 10)
  stroke([128, 192, 190, 142, 265, 124, 312, 146, 298, 182, 235, 207, 190, 215], 7)
  stroke([190, 215, 262, 225, 310, 255, 308, 297, 265, 320, 200, 314, 132, 298], 7)
  stroke([442, 176, 485, 176, 516, 204, 505, 246, 455, 280, 398, 302, 450, 304, 502, 298], 8)
  stroke([620, 195, 668, 214, 690, 250, 668, 286, 620, 316, 688, 345, 752, 356], 8)
  stroke([898, 342, 842, 420, 778, 496], 4)
  stroke([1006, 204, 955, 290, 908, 384], 10)
  stroke([928, 382, 948, 430, 992, 418, 1050, 362, 1072, 314, 1030, 308, 955, 362], 7)
  stroke([1168, 322, 1225, 312, 1276, 355, 1278, 402, 1238, 424, 1108, 428, 1190, 438, 1295, 466], 7)
  stroke([1542, 428, 1515, 384, 1448, 374, 1388, 408, 1376, 452, 1425, 470, 1505, 462, 1540, 432, 1500, 408, 1450, 420], 8)
  stroke([1425, 462, 1365, 495, 1350, 542], 9)
  stroke([1495, 478, 1535, 500, 1546, 555], 4)
}

// A run starts at the top of the paint and peters out down the wall.
function runoff(c: CanvasRenderingContext2D) {
  const r = random(96)
  c.save()
  c.filter = 'blur(1.8px)'
  for (const [x, end, width] of [[8, 360, 7], [163, 345, 5], [303, 180, 6], [344, 58, 4],
    [404, 44, 6], [548, 52, 7], [236, 70, 2], [462, 130, 2]]) {
    const wash = c.createLinearGradient(0, 0, 0, end)
    wash.addColorStop(0, 'rgba(28,35,44,.46)')
    wash.addColorStop(1, 'rgba(45,38,28,.08)')
    c.fillStyle = wash
    for (let y = 0; y < end; y += 6) {
      const w = width * (.6 + r() * .6) * (1 - .55 * y / end)
      c.fillRect(x - w / 2 + r() * 2, y, w, 7)
    }
  }
  c.restore()
}

function paint() {
  const w = 580, h = 360
  const relief = new ImageData(w, h)
  const map = canvasMap(w, h, c => {
    tracing(c)
    const face = c.getImageData(0, 0, w, h)
    const ink = face.data
    c.clearRect(0, 0, w, h)
    runoff(c)
    const runs = c.getImageData(0, 0, w, h).data
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const u = x / w, v = y / h
      const chalk = ink[i + 3] / 255, damp = runs[i + 3] / 255
      const plaster = fbm(u, v, 17, 11, 71)
      const grit = hash(x, y, 73) - .5
      const tooth = plaster + grit * .24
      // Overlapping passes of a broad brush. The bristles run short at different heights.
      const pass = fbm(u, v, 9, 2, 32, 3)
      const bristle = fbm(u + .006 * v, v, 165, 4, 47, 2) - .5
      const ends = Math.min(y - 85 * pass ** 2, h - y - 68 * (1 - pass) ** 2)
      const sides = Math.min(x - 11 * v, w - x - 14 * (1 - v))
      const dry = Math.min(ends + 32 * bristle, sides) + 37 * (tooth - .58)
      const margin = Math.min(dry, x, y, w - 1 - x, h - 1 - y)
      // Chips expose the actual wall, especially near the damp foot.
      const loss = smooth(.65, .96, v) * .1 + .13 * (1 - smooth(0, 38, margin))
      const cover = smooth(0, 6, margin) * smooth(.13, .23, tooth - loss)
      const shade = 51 * (pass - .5) + 58 * (tooth - .5) + 27 * bristle - 86 * damp - 135 * loss
      const thin = 1 - smooth(.18, .4, tooth - loss)
      ink[i] = ink[i] * chalk + (111 + shade + 29 * thin) * (1 - chalk)
      ink[i + 1] = ink[i + 1] * chalk + (123 + shade + 12 * thin) * (1 - chalk)
      ink[i + 2] = ink[i + 2] * chalk + (139 + shade - 19 * thin) * (1 - chalk)
      ink[i + 3] = 255 * cover
      // Red carries height, green roughness. Runoff darkens the paint without cutting grooves.
      relief.data[i] = 55 + 108 * tooth + 34 * bristle + 22 * chalk + 25 * cover
      relief.data[i + 1] = 203 + 44 * chalk + 34 * thin - 103 * damp
      relief.data[i + 3] = 255
    }
    c.putImageData(face, 0, 0)
  })
  const surface = canvasMap(w, h, c => c.putImageData(relief, 0, 0))
  surface.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, alphaTest: .45, bumpMap: surface, bumpScale: .0008, roughnessMap: surface })
}

// Water has wicked into the lower edge. No wording is known for this scrap.
function washedSlip() {
  const w = 468, h = 120
  const map = canvasMap(w, h, c => {
    const paper = c.createImageData(w, h)
    for (let x = 0; x < w; x++) {
      const u = x / w
      const rag = fbm(u, 0, 24, 1, 91) * 23 + hash(x, 0, 12) * 6
      const tear = Math.max(0, 36 - Math.abs(x - 132) * .86, 62 - x * .6)
      const bottom = h - rag - tear
      const top = 5 + 14 * fbm(u, 0, 31, 1, 94) + Math.max(0, x - 378) * .62
      for (let y = 0; y < h; y++) {
        const v = y / h, i = (y * w + x) * 4
        const pulp = fbm(u, v, 16, 4, 132)
        const fibre = hash(x, y, 134) - .5
        const edge = Math.min(x - 10, w - 11 - x, bottom - y, y - top) + 17 * (pulp - .55) + 6 * fibre
        const tide = y - 47 - 42 * pulp - 5 * fibre
        const stain = 24 * smooth(-6, 6, tide) + 34 * (1 - smooth(0, 5, Math.abs(tide)))
        const tone = 80 * (pulp - .5) + 34 * fibre + 31 * (1 - smooth(0, 4, edge))
        paper.data[i] = 190 + tone - .63 * stain
        paper.data[i + 1] = 181 + tone - stain
        paper.data[i + 2] = 159 + tone - 1.2 * stain
        paper.data[i + 3] = edge > 0 ? 255 : 0
      }
    }
    c.putImageData(paper, 0, 0)
  })
  const slip = new T.Mesh(new T.PlaneGeometry(.234, .06), new T.MeshStandardMaterial({
    map, alphaTest: .45, roughness: .97, side: T.DoubleSide,
  }))
  loosen(slip, 735, .009)
  // Keep the helper's flat shadow between the coat and the lowest paper ripple.
  slip.children[0].position.set(.001, -.002, -.0015)
  slip.position.set(.063, -.117, .002)
  slip.rotation.z = -.035
  return slip
}

export function chalkNumber(o: T.Group) {
  // The lane hanger already leaves 4 mm clear of the wall.
  o.add(new T.Mesh(new T.PlaneGeometry(.36, .225), paint()), washedSlip())
}
