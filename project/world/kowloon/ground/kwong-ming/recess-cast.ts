import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { noise } from '../../../../components/architecture/wall-decay/noise'
import { brokenArris } from '../../../../components/architecture/wall-decay/arris'
import { canvasMap } from '../../../../materials/canvas-map'

// Cast cement around the east door. The grain and the distribution of wear are provisional.
// Leave room on the map for the returns and a little filtering past their edges.
const margin = .036

function castFinish(width: number, height: number, centre: number, seed: number) {
  const w = Math.ceil((width + 2 * margin) * 800), h = Math.ceil((height + 2 * margin) * 800)
  const r = random(seed)
  const map = canvasMap(w, h, c => {
    const image = c.createImageData(w, h)
    for (let col = 0; col < w; col++) {
      const u = col / 800 - margin
      const tide = .19 + .12 * noise(u * 16, seed) + .034 * noise(u * 87, seed)
      for (let row = 0; row < h; row++) {
        const v = height + margin - row / 800, y = centre - height / 2 + v
        const cloud = noise(u * 15 + seed, y * 12)
        const run = noise(u * 98 + seed, y * 3)
        const sand = noise(u * 216, y * 216 + seed)
        const wet = 1 - T.MathUtils.smoothstep(y + .045 * sand, .01, tide)
        const edge = Math.min(u, width - u, v, height - v)
        const turn = T.MathUtils.smoothstep(edge, -.024, .002)
        const wear = .56 * cloud + .27 * noise(u * 49, y * 54 + seed) + .17 * sand
        const loss = T.MathUtils.smoothstep(wear, .63, .69)
        const grain = (r() - .5) * (29 + 36 * loss)
        const tone = (91 + 42 * cloud + 16 * run + 37 * (sand - .5) + grain - 33 * loss)
          * (.62 + .38 * turn) * (1 - .59 * wet)
        const i = (row * w + col) * 4
        image.data[i] = tone
        image.data[i + 1] = tone * (.96 - .04 * loss)
        image.data[i + 2] = tone * (.88 - .06 * wet - .08 * loss)
        image.data[i + 3] = 255
      }
    }
    c.putImageData(image, 0, 0)
    // Small air pockets have a dark upper edge and a broken light lip below.
    for (let i = 0; i < w * h / 103; i++) {
      const x = r() * w, y = r() * h, size = .35 + 2.6 * r() ** 5
      const angle = r() * Math.PI
      for (const lip of [true, false]) {
        c.fillStyle = lip ? 'rgba(232,221,198,.43)' : 'rgba(42,35,26,.66)'
        c.beginPath()
        c.ellipse(x, y + (lip ? size * .45 : 0), size, size * .72, angle, 0, Math.PI * 2)
        c.fill()
      }
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .32, roughness: .92 })
}

// The front faces -x. Carry its finish over the rounded corner and down the narrow returns.
export function finishCasting(piece: T.Mesh, inner: '+z' | '-z' | '-y', from: number, to: number, seed: number) {
  const { width: depth, height, depth: width } = (piece.geometry as T.BoxGeometry).parameters
  const cast = castFinish(width, height, piece.position.y, seed)
  piece.material = cast
  const group = piece.parent!, first = group.children.length
  brokenArris(piece, [inner, '-x'], { from, to, seed, deepest: .018, tint: '#8d867a' })
  for (const mesh of [piece, ...group.children.slice(first) as T.Mesh[]]) {
    if (mesh.material !== cast) continue
    const { position, uv, normal } = mesh.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const back = position.getX(i) + depth / 2
      const v = position.getY(i)
      let u = position.getZ(i)
      // The exposed outer edge has small losses, strongest near the paving.
      if (inner !== '-y' && Math.sign(u) === (inner === '+z' ? -1 : 1)) {
        const y = piece.position.y + v
        const chip = noise(y * 39, seed) ** 3 * (y < .28 ? .006 : .0018)
        u -= Math.sign(u) * chip
        position.setZ(i, u)
      }
      // Fold only across the return. Keep the grain fixed along its length.
      const rounded = mesh !== piece
      const side = rounded ? inner !== '-y' : Math.abs(normal.getZ(i)) > .5
      const cap = rounded ? inner === '-y' : Math.abs(normal.getY(i)) > .5
      const s = side ? u + Math.sign(u) * back : u
      const t = cap ? v + Math.sign(v) * back : v
      uv.setXY(i, .5 + s / (width + 2 * margin), .5 + t / (height + 2 * margin))
    }
  }
}
