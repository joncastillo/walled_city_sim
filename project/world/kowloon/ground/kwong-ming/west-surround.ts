import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { hash, smooth } from '../../../../materials/lattice-noise'
import { noise } from '../../../../components/architecture/wall-decay/noise'

// Provisional folded steel sections for the open west doorway. The latch keeper starts 17 mm
// from the wall. The pipe brackets reach in to 524 mm either side of the door centre.
const jamb = .051, head = .15, height = 2.295
const strips = [
  { width: jamb, length: height, start: 0, inner: 1 },
  { width: jamb, length: height, start: .12, inner: -1 },
  { width: head, length: 1.08, start: .24, inner: -1 },
]
const across = .46, along = 2.32, margin = .031

// One sheet for all three lengths. Lay the returns out beside the front, so wear wraps round each bend.
function enamel() {
  const w = 208, h = 1024
  const rough = new Uint8Array(w * h * 4)
  const map = canvasMap(w, h, c => {
    const pixels = c.createImageData(w, h)
    for (let i = 0; i < w; i++) {
      const u = (i + .5) * across / w
      const strip = strips[u < .12 ? 0 : u < .24 ? 1 : 2]
      const x = u - strip.start - margin
      const edge = strip.inner > 0 ? strip.width - x : x
      const bend = 1 - smooth(.001, .008, Math.min(Math.abs(x), Math.abs(strip.width - x)))
      for (let j = 0; j < h; j++) {
        const y = (j + .5) * along / h - .01
        const grain = hash(i, j, 95), fleck = noise(i / 3, j / 4), streak = noise(i / 6, j / 39)
        const splash = strip.width === jamb ? 1 - smooth(.01, .32, y + .11 * (streak - .5)) : 0
        const rubbed = strip === strips[0] ? (1 - smooth(.02, .23, Math.abs(y - 1.596))) * (1 - smooth(.01, .05, edge)) : 0
        const loss = .46 * fleck + .32 * grain + .22 * streak + .18 * bend + .29 * splash + .14 * rubbed
        const rust = smooth(.89, 1.04, loss), steel = smooth(.78, .96, loss) * (1 - rust) * (bend + rubbed * .55)
        const paint = 19 + 12 * streak + 8 * grain + 6 * fleck + 11 * bend - 8 * splash
        const k = 4 * ((h - j - 1) * w + i)
        pixels.data[k] = paint + 72 * rust + 63 * steel
        pixels.data[k + 1] = paint + 2 + 29 * rust + 61 * steel
        pixels.data[k + 2] = paint + 2 + 9 * rust + 56 * steel
        pixels.data[k + 3] = 255
        rough[k + 1] = Math.round(155 + 65 * rust - 54 * steel - 25 * rubbed + 20 * grain)
        rough[k + 3] = 255
      }
    }
    c.putImageData(pixels, 0, 0)
  })
  const roughnessMap = new T.DataTexture(rough, w, h)
  roughnessMap.magFilter = roughnessMap.minFilter = T.LinearFilter
  roughnessMap.needsUpdate = true
  return new T.MeshStandardMaterial({ map, roughnessMap, roughness: 1, metalness: .28, bumpMap: map, bumpScale: .22 })
}

export function westSurround(face: number, door: number) {
  const finish = enamel()
  return strips.map(({ width, length, start, inner }, i) => {
    const horizontal = i === 2, back = horizontal ? .003 : .0045, front = horizontal ? .028 : .016
    // A shallow pressed step on the opening side. The broad flat still seats the keeper.
    const profile = new T.Shape()
    const point = (x: number) => inner > 0 ? width - x : x
    profile.moveTo(point(0), back)
    for (const [x, d] of [[0, front - .005], [.002, front - .003], [.006, front - .003],
      [.009, front], [width - .003, front], [width - .001, front - .001], [width, front - .003], [width, back]])
      profile.lineTo(point(x), d)
    const shape = new T.ExtrudeGeometry(profile, { depth: length, bevelEnabled: false })
    const { position, normal, uv } = shape.attributes
    for (let k = 0; k < position.count; k++) {
      const x = position.getX(k), d = position.getY(k), z = position.getZ(k)
      const cap = Math.abs(normal.getZ(k)) > .9
      const turn = x < .0001 ? -1 : x > width - .0001 ? 1 : 0
      const u = cap ? x : x + turn * (front - d)
      uv.setXY(k, (start + margin + u) / across, (.01 + z + (cap ? (front - d) * (z ? -1 : 1) : 0)) / along)
    }
    const mesh = new T.Mesh(shape, finish)
    if (horizontal) {
      mesh.rotation.set(0, Math.PI, Math.PI / 2)
      mesh.position.set(face, 2.302, door + length / 2)
    } else {
      // Section width runs along +z, projection along +x and length up the wall.
      mesh.quaternion.set(.5, .5, .5, -.5)
      mesh.position.set(face, .004, door - inner * .466 - (inner > 0 ? width : 0))
    }
    return mesh
  })
}
