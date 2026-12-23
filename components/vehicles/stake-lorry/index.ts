import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../engine/objects'
import { finish, paint, trim, vehicle, type Vehicle } from '../kit'
import { lorryCab, lorryFrame } from '../kit/cab'

// A 1980s stake-side lorry, 5.7 long, 2.05 wide: timber bed, stake posts and slats, a tarpaulin roped over the load.
export function stakeLorry(color = '#4a6a7c', number = 'CD 2937', sheet = '#3f5a3c') {
  const v = vehicle(), nose = 2.85, rear = -2.85
  const { back } = lorryCab(v, color, nose, number)
  const front = back - .12, long = front - rear, mid = (front + rear) / 2, axle = -1.65
  lorryFrame(v, rear, back + .5, axle, number)
  const wood = finish('#6d5335', .93), skin = paint(color)
  for (let z = -.92; z < .95; z += .185) v.box(wood, mid, .9, z, long, .06, .175, .008)
  for (const s of [-1, 1]) {
    v.box(skin, mid, .87, s * 1.0, long, .14, .05, .012)
    for (let x = rear + .04; x <= front; x += (long - .08) / 4) {
      v.box(trim(), x, 1.2, s * 1.03, .06, .72, .05, .008)
      v.box(finish('#6a4634', .7, .4), x, .88, s * 1.055, .1, .12, .012)
    }
    for (const y of [1.06, 1.27, 1.48]) v.box(wood, mid, y, s * .998, long, .12, .03, .006)
    // Rope hooks along the bed edge.
    for (let x = rear + .3; x < front; x += .55) v.rod(trim(), [x, .82, s * 1.02], [x, .78, s * 1.07], .012, 5)
  }
  for (const y of [1.06, 1.27, 1.48]) v.box(wood, rear + .02, y, 0, .03, .12, 1.96, .006)
  for (const s of [-1, 1]) v.box(trim(), rear, 1.2, s * .5, .05, .72, .06, .008)
  // Headboard guard behind the cab.
  for (const s of [-1, 0, 1]) v.box(trim(), front + .05, 1.62, s * .94, .05, 1.5, .05)
  for (const y of [1.6, 2.0, 2.36]) v.box(trim(), front + .05, y, 0, .05, .05, 1.9)
  tarpaulin(v, rear + .14, front - .1, sheet)
  return v.done(5.9, 2.1)
}

// A sheet thrown over crates and drums: it humps over the load, hollows between, folds down past the top rail and
// is pulled tight where the ropes cross.
function tarpaulin(v: Vehicle, x0: number, x1: number, color: string) {
  const nx = 56, nz = 36, long = x1 - x0, r = random(911)
  const cloth = new T.MeshStandardMaterial({ roughness: .86, side: T.DoubleSide, map: canvasMap(1024, 512, c => {
    c.fillStyle = color; c.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,250,225,.07)' : 'rgba(10,12,6,.1)'
      c.fillRect(r() * 1024, r() * 512, 1 + r() * 3, 1 + r() * 3)
    }
    for (let i = 0; i < 34; i++) {
      const x = r() * 1024, y = r() * 512, s = 14 + r() * 70, fade = c.createRadialGradient(x, y, 0, x, y, s)
      fade.addColorStop(0, i % 3 ? 'rgba(90,74,48,.3)' : 'rgba(210,205,170,.2)'); fade.addColorStop(1, 'rgba(90,74,48,0)')
      c.fillStyle = fade; c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    c.fillStyle = 'rgba(20,22,12,.35)'
    for (let x = 250; x < 1024; x += 256) c.fillRect(x, 0, 4, 512)
  }) })
  const ropes = [.16, .5, .83]
  const humps = [[.14, -.3, .34], [.3, .35, .46], [.47, -.1, .62], [.66, .3, .4], [.82, -.25, .52]]
  const height = (u: number, z: number) => {
    let h = .66
    for (const [hu, hz, hh] of humps) h = Math.max(h, .66 + hh * Math.exp(-(((u - hu) * long / .42) ** 2 + ((z - hz) / .4) ** 4)))
    const tight = Math.max(...ropes.map(k => Math.exp(-(((u - k) * long / .1) ** 2))))
    return h - tight * .07 + .025 * Math.sin(u * 37 + z * 5) * Math.sin(z * 11 + u * 9) * (1 - tight)
  }
  const pos: number[] = [], uv: number[] = [], index: number[] = []
  // v runs from the hem on one side, over the top, to the hem on the other.
  const across = (u: number, t: number): [number, number, number] => {
    const s = t < 0 ? -1 : 1, a = Math.abs(t), edge = .9
    const end = Math.min(1, Math.min(u, 1 - u) / .05), drop = (1 - end) * .42
    if (a <= .72) { const z = s * a / .72 * edge; return [x0 + u * long, .93 + height(u, z) - drop * .8, z] }
    const k = (a - .72) / .28, fold = Math.sin(u * 61 + s) * .022 + Math.sin(u * 23) * .018
    const top = .93 + height(u, s * edge) - drop * .8, hem = 1.22 + .07 * Math.sin(u * 19 + s * 2)
    return [x0 + u * long, top + (hem - top) * k, s * (edge + .15 * Math.sin(Math.min(1, k * 2.2) * Math.PI / 2) + fold * k)]
  }
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const u = i / nx, t = j / nz * 2 - 1
    pos.push(...across(u, t)); uv.push(u, j / nz)
    if (i && j) { const a = (i - 1) * (nz + 1) + j - 1, b = a + nz + 1; index.push(a, a + 1, b, b, a + 1, b + 1) }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  g.userData.keepUV = true
  v.add(g, cloth)
  // The load shows under the ends.
  for (const [x, z] of [[x0 + .28, -.45], [x0 + .28, .4], [x1 - .28, -.2], [x1 - .28, .5]]) {
    v.box(finish('#8a6c46', .95), x, 1.2, z, .46, .52, .56, .015)
    for (const y of [1.04, 1.36]) v.box(finish('#5d4730', .95), x, y, z, .48, .07, .58)
  }
  const rope = finish('#b7a577', 1)
  for (const u of ropes) {
    const line: [number, number, number][] = []
    for (let j = 0; j <= 24; j++) { const [x, y, z] = across(u, j / 12 - 1); line.push([x, y + .016, z * 1.012]) }
    for (let j = 0; j < 24; j++) v.rod(rope, line[j], line[j + 1], .013, 5)
    for (const [end, s] of [[0, -1], [24, 1]]) v.rod(rope, line[end], [line[end][0] + .06, .8, s * 1.06], .012, 5)
  }
}
