import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'

// What a pasted government sheet shows close up: paste and steel soaked through the print, a fibrous tear, one
// corner rolled off the wall with its plain back, and the shade it throws. Painting is on a canvas 512 wide.

// A small ragged spot, never a disc.
function fleck(c: CanvasRenderingContext2D, x: number, y: number, size: number, r: () => number) {
  c.beginPath()
  for (let k = 0; k < 9; k++) {
    const turn = k / 9 * Math.PI * 2, out = size * (.45 + r())
    c.lineTo(x + Math.cos(turn) * out, y + Math.sin(turn) * out)
  }
  c.fill()
}

/** Uneven inking, the paste brush showing through, grime on the top edge and rust drawn through from behind. */
export function pasteSoak(c: CanvasRenderingContext2D, height: number, r: () => number) {
  c.save()
  // The paper's own tone laid thinly back over the print: the sheet keeps its colour and the ink goes patchy.
  for (let i = 0; i < 70; i++) {
    const x = r() * 512, y = r() * height, size = 7 + r() * 30
    const thin = c.createRadialGradient(x, y, 0, x, y, size)
    thin.addColorStop(0, 'rgba(222,218,200,' + (.12 + r() * .26) + ')')
    thin.addColorStop(1, 'rgba(222,218,200,0)')
    c.fillStyle = thin
    c.fillRect(x - size, y - size, size * 2, size * 2)
  }
  c.globalCompositeOperation = 'multiply'
  c.lineCap = 'round'
  c.filter = 'blur(5px)'
  for (let i = 0; i < 11; i++) {
    const y = (i + r()) * height / 11
    c.strokeStyle = 'rgba(150,126,80,' + (.05 + r() * .09) + ')'
    c.lineWidth = 9 + r() * 24
    c.beginPath()
    c.moveTo(16 + r() * 90, y + (r() - .5) * 30)
    c.quadraticCurveTo(200 + r() * 110, y + (r() - .5) * 54, 400 + r() * 96, y + (r() - .5) * 30)
    c.stroke()
  }
  c.filter = 'none'
  const grime = c.createLinearGradient(0, 0, 0, height * .3)
  grime.addColorStop(0, 'rgba(78,68,48,.3)')
  grime.addColorStop(1, 'rgba(78,68,48,0)')
  c.fillStyle = grime
  c.fillRect(0, 0, 512, height * .3)
  // Rust blooms near the sides, where water got in between paper and steel.
  for (let i = 0; i < 5; i++) {
    const x = i % 2 ? 6 + r() * 58 : 448 + r() * 58, y = height * (.12 + r() * .78)
    for (let k = 0; k < 22; k++) {
      c.fillStyle = 'rgba(146,82,34,' + (.08 + r() * .22) + ')'
      fleck(c, x + (r() - .5) * 26, y + (r() - .5) * 20, .8 + r() * r() * 6, r)
    }
  }
  c.restore()
}

/** Loose fibres along a torn edge. `edge` is the tear's line, `out` points from it to the missing piece. */
export function tornFibres(c: CanvasRenderingContext2D, edge: number[][], out: [number, number], r: () => number) {
  c.save()
  c.lineCap = 'round'
  for (let i = 1; i < edge.length; i++) {
    const [ax, ay] = edge[i - 1], [bx, by] = edge[i]
    for (let k = 0; k < 16; k++) {
      const t = (k + r()) / 16, x = ax + (bx - ax) * t, y = ay + (by - ay) * t
      const back = 1 + r() * 4, on = r() * r() * 7, lean = (r() - .5) * 4
      c.strokeStyle = 'rgba(234,227,205,' + (.45 + r() * .55) + ')'
      c.lineWidth = .5 + r() * 1.3
      c.beginPath()
      c.moveTo(x - out[0] * back, y - out[1] * back)
      c.lineTo(x + out[0] * on + lean, y + out[1] * on + lean * .5)
      c.stroke()
    }
  }
  c.restore()
}

/** Rolls one foot corner (-1 left, 1 right) off the wall round a diagonal fold. Lengths in metres. */
export function curlCorner(plane: T.PlaneGeometry, corner: number, reach = .058, radius = .052) {
  const at = plane.attributes.position, { width, height } = plane.parameters
  const nx = corner * Math.SQRT1_2, ny = -Math.SQRT1_2
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i)
    const past = reach + (x - corner * width / 2) * nx + (y + height / 2) * ny
    if (past <= 0) continue
    const turn = past / radius, slide = radius * Math.sin(turn) - past
    at.setXYZ(i, x + nx * slide, y + ny * slide, at.getZ(i) + radius * (1 - Math.cos(turn)))
  }
  plane.computeVertexNormals()
}

/** The plain back of a curled sheet and the shade under it. The sheet's own front face must be one sided. */
export function peeledDress(sheet: T.Mesh<T.PlaneGeometry, T.MeshStandardMaterial>, width: number, height: number, corner: number) {
  const front = sheet.material.map!.image as HTMLCanvasElement
  const W = 256, H = Math.round(W * height / width)
  // The same torn outline as the front, in bare yellowed paper browned by paste.
  const backMap = canvasMap(W, H, c => {
    c.drawImage(front, 0, 0, W, H)
    c.globalCompositeOperation = 'source-in'
    c.fillStyle = '#c2b594'; c.fillRect(0, 0, W, H)
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 46; i++) {
      c.fillStyle = 'rgba(112,80,36,' + (.05 + (i % 5) * .025) + ')'
      c.fillRect((i * 97) % W, (i * 61) % H, 6 + (i * 13) % 34, 3 + (i * 7) % 12)
    }
  })
  const back = new T.Mesh(sheet.geometry.clone(), new T.MeshStandardMaterial({ map: backMap, roughness: .9, alphaTest: .5,
    side: T.BackSide, emissive: '#ffffff', emissiveMap: backMap, emissiveIntensity: .06 }))
  // Leave a paper thickness between faces, still above the paste.
  back.position.z = -.00015
  back.raycast = () => {}
  sheet.add(back)
  // Tight round the pasted part, broad and soft under the lifted corner.
  const wide = 1.08, tall = 1.12, iw = W / wide, ih = H / tall
  const shadeMap = canvasMap(W, H, c => {
    c.filter = width > height ? 'brightness(0) blur(1px)' : 'brightness(0) blur(2.5px)'
    c.globalAlpha = .5
    c.drawImage(front, (W - iw) / 2 + 1, (H - ih) / 2 + (width > height ? .8 : 2.5), iw, ih)
    c.filter = 'none'
    c.globalAlpha = 1
    const x = corner > 0 ? (W + iw) / 2 - iw * .1 : (W - iw) / 2 + iw * .1, y = (H + ih) / 2 - ih * .14
    const soft = c.createRadialGradient(x, y, 0, x, y, 26)
    soft.addColorStop(0, 'rgba(0,0,0,.6)')
    soft.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = soft
    c.fillRect(x - 26, y - 26, 52, 52)
  })
  const shade = new T.Mesh(new T.PlaneGeometry(width * wide, height * tall),
    new T.MeshBasicMaterial({ map: shadeMap, color: '#000000', transparent: true, opacity: .8, depthWrite: false }))
  shade.position.z = -.0005
  shade.raycast = () => {}
  sheet.add(shade)
}
