import * as T from 'three'
import { random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

// A shop's canvas awning run out from the front on thin steel poles stood on the pavement, with a slanting stay to
// each. Metres. Origin on the floor at the wall under the middle; the awning reaches out toward -Z.
export function poleAwning({ width = 1.9, out = 1.15, high = 3.05, low = 2.25, seed = 5 } = {}) {
  const g = new T.Group(), r = random(seed), iron = aged('#6a675c')
  const cloth = new T.MeshStandardMaterial({ roughness: .94, side: T.DoubleSide, map: canvasMap(512, 256, c => {
    const q = random(seed * 31 + 7)
    // Old grey-tan canvas, its seams sewn down the slope, as the long awning of public/references/study-5.jpg.
    c.fillStyle = '#9b9180'; c.fillRect(0, 0, 512, 256)
    for (let x = 0; x < 512; x += 102) { c.fillStyle = 'rgba(206,198,178,.4)'; c.fillRect(x, 0, 46, 256); c.fillStyle = 'rgba(58,48,34,.45)'; c.fillRect(x + 49, 0, 3, 256) }
    for (let i = 0; i < 512; i += 3) { c.fillStyle = 'rgba(30,26,20,.13)'; c.fillRect(i, 0, 1, 256); c.fillRect(0, i, 512, 1) }
    // Soot and rain runs, heaviest along the sagging foot, and two patches.
    for (let i = 0; i < 90; i++) {
      const x = q() * 512, long = 30 + q() * 160, fade = c.createLinearGradient(0, 256 - long, 0, 256)
      fade.addColorStop(0, 'rgba(48,38,24,0)'); fade.addColorStop(1, 'rgba(48,38,24,.3)')
      c.fillStyle = fade; c.fillRect(x, 256 - long, 2 + q() * 12, long)
    }
    for (const [x, y] of [[112, 150], [378, 60]]) { c.fillStyle = 'rgba(104,96,80,.85)'; c.fillRect(x, y, 44, 34); c.strokeStyle = 'rgba(40,34,24,.8)'; c.setLineDash([4, 3]); c.strokeRect(x + 3, y + 3, 38, 28) }
  }) })
  const across = 40, down = 14, position: number[] = [], uv: number[] = [], index: number[] = []
  // The canvas bellies between the front bar and the wall.
  const at = (u: number, v: number): [number, number, number] =>
    [(u - .5) * width, high + (low - high) * v - Math.sin(v * Math.PI) * (.05 + .018 * Math.sin(u * 17)), -out * v]
  for (let j = 0; j <= down; j++) for (let i = 0; i <= across; i++) {
    position.push(...at(i / across, j / down)); uv.push(i / across, 1 - j / down)
    if (i && j) { const q = j * (across + 1) + i; index.push(q - across - 2, q - 1, q - across - 1, q - across - 1, q - 1, q) }
  }
  // The valance hanging from the front bar, its edge cut in shallow scallops.
  const first = position.length / 3
  for (let j = 0; j <= 1; j++) for (let i = 0; i <= across; i++) {
    const u = i / across
    position.push((u - .5) * width, low - (j ? .11 + .035 * Math.abs(Math.sin(u * Math.PI * 9)) + r() * .006 : 0), -out - (j ? .012 * Math.sin(u * 40) : 0))
    uv.push(u, j ? 0 : .16)
    if (i && j) { const q = first + across + 1 + i; index.push(q - across - 2, q - 1, q - across - 1, q - across - 1, q - 1, q) }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  g.add(new T.Mesh(geometry, cloth))
  rod(g, [-width / 2 - .03, low, -out], [width / 2 + .03, low, -out], .017, iron, 10)
  rod(g, [-width / 2, high + .01, -.025], [width / 2, high + .01, -.025], .022, iron, 10)
  for (const s of [-1, 1]) {
    const x = s * (width / 2 - .02), foot = x + s * .03
    rod(g, [foot, 0, -out], [x, low, -out], .016, iron, 10)
    rod(g, [foot, 0, -out], [foot, .02, -out], .045, iron, 12)
    // The stay from the wall foot of the pole, and the arm under the canvas edge.
    rod(g, [x, high - .02, -.02], [x, low - .012, -out], .011, iron, 8)
    rod(g, [x, 1.15, -.03], [x + s * .012, 1.85, -out], .01, iron, 8)
    box(g, [x, 1.15, -.012], [.06, .09, .022], iron)
    // A second prop braces each pole to the arm, clear over the heads of those passing.
    rod(g, [x + s * .008, low - .42, -out], [x, low + (high - low) * .44 - .08, -out * .56], .009, iron, 8)
    // Tie strings at the front corners.
    wire(g, [[x, low, -out - .016], [x + s * .025, low - .09, -out - .02], [x + s * .012, low - .21, -out - .015]], .0028, '#b7ac8c')
  }
  return g
}

function box(g: T.Object3D, at: [number, number, number], size: [number, number, number], material: T.Material) {
  const mesh = new T.Mesh(new T.BoxGeometry(...size), material)
  mesh.position.set(...at)
  g.add(mesh)
}
