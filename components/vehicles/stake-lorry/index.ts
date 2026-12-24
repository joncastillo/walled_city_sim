import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../engine/objects'
import { drips, finish, paint, trim, vehicle, type Vehicle } from '../kit'
import { lorryCab, lorryFrame } from '../kit/cab'

// A 1980s stake-side lorry, 5.7 long, 2.05 wide: timber bed, stake posts and slats, a tarpaulin roped over the load.
export function stakeLorry(color = '#4a6a7c', number = 'CD 2937', sheet = '#5d6647') {
  const v = vehicle(), nose = 2.85, rear = -2.85
  const { back } = lorryCab(v, color, nose, number)
  const front = back - .12, long = front - rear, mid = (front + rear) / 2, axle = -1.65
  lorryFrame(v, rear, back + .5, axle, number)
  const skin = paint(color), plank = planks(v)
  for (let z = -.92; z < .95; z += .185) plank(mid, .9, z, long, .06, .175)
  for (const s of [-1, 1]) {
    v.box(skin, mid, .87, s * 1.0, long, .14, .05, .012)
    for (let x = rear + .04; x <= front; x += (long - .08) / 4) {
      v.box(trim(), x, 1.2, s * 1.03, .06, .72, .05, .008)
      v.box(finish('#6a4634', .7, .4), x, .88, s * 1.055, .1, .12, .012)
    }
    for (const y of [1.06, 1.27, 1.48]) {
      plank(mid, y, s * .998, long, .12, .03)
      // A bolt head through each board into every stake.
      for (let x = rear + .04; x <= front; x += (long - .08) / 4) v.add(new T.SphereGeometry(.014, 8, 5), finish('#4d3b2c', .6, .5), x, y, s * 1.057)
    }
    // Rope hooks along the bed edge.
    for (let x = rear + .3; x < front; x += .55) v.rod(trim(), [x, .82, s * 1.02], [x, .78, s * 1.07], .012, 5)
  }
  for (const y of [1.06, 1.27, 1.48]) plank(rear + .02, y, 0, 1.96, .12, .03, Math.PI / 2)
  for (const s of [-1, 1]) v.box(trim(), rear, 1.2, s * .5, .05, .72, .06, .008)
  // Headboard guard behind the cab.
  for (const s of [-1, 0, 1]) v.box(trim(), front + .05, 1.62, s * .94, .05, 1.5, .05)
  for (const y of [1.6, 2.0, 2.36]) v.box(trim(), front + .05, y, 0, .05, .05, 1.9)
  tarpaulin(v, rear + .42, front - .1, sheet)
  tailLoad(v, rear)
  drips(v, nose - .9, .08, .55)
  drips(v, .1, -.1, .3)
  return v.done(5.9, 2.1)
}

// Weathered boards: grain, knots, grey where the weather has had them and dark round the old fixings.
function planks(v: Vehicle) {
  const r = random(377)
  const map = canvasMap(1024, 128, c => {
    c.fillStyle = '#7a5d3c'; c.fillRect(0, 0, 1024, 128)
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = i % 4 ? 'rgba(48,30,14,' + (.12 + r() * .3) + ')' : 'rgba(214,190,150,.22)'
      c.lineWidth = .6 + r() * 2.2
      const y = r() * 128, x = r() * 1024, across = 80 + r() * 420
      c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + across * .3, y + r() * 5 - 2.5, x + across * .7, y + r() * 5 - 2.5, x + across, y); c.stroke()
    }
    for (let i = 0; i < 22; i++) {
      const x = r() * 1024, y = r() * 128
      c.fillStyle = 'rgba(40,24,12,.75)'; c.beginPath(); c.ellipse(x, y, 3 + r() * 7, 2 + r() * 3, 0, 0, Math.PI * 2); c.fill()
    }
    for (let i = 0; i < 60; i++) {
      const x = r() * 1024, y = r() * 128, size = 12 + r() * 60, fade = c.createRadialGradient(x, y, 0, x, y, size)
      fade.addColorStop(0, i % 3 ? 'rgba(148,142,128,.36)' : 'rgba(30,20,12,.4)'); fade.addColorStop(1, 'rgba(120,110,96,0)')
      c.fillStyle = fade; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  const wood = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: .92 })
  return (x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) => {
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, from = r() * .3
    for (let i = 0; i < uv.count; i++) uv.setX(i, from + uv.getX(i) * w / 6)
    g.userData.keepUV = true
    v.add(g, wood, x, y, z, 0, yaw)
  }
}

// What the sheet leaves bare at the tail: an oil drum, a tied sack and a coil of spare rope.
function tailLoad(v: Vehicle, rear: number) {
  const steel = paint('#7a3a2a'), band = finish('#4c3128', .6, .5), rope = finish('#a89468', 1)
  const x = rear + .3, z = -.48
  v.rod(steel, [x, .93, z], [x, 1.66, z], .24, 24)
  for (const y of [.95, 1.18, 1.42, 1.65]) v.add(new T.TorusGeometry(.242, .013, 6, 28), band, x, y, z, Math.PI / 2)
  v.rod(band, [x + .08, 1.66, z], [x + .08, 1.685, z], .035, 10)
  const sack = new T.SphereGeometry(.26, 20, 14), p = sack.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 1 + .09 * Math.sin(a * 23 + b * 9) * Math.sin(c * 19)
    p.setXYZ(i, a * k, Math.max(-.13, b * .7) * k, c * 1.25 * k)
  }
  sack.computeVertexNormals()
  v.add(sack, finish('#8d7a57', 1), x + .02, 1.06, .42)
  for (let i = 0; i < 4; i++) v.add(new T.TorusGeometry(.14 - i * .012, .016, 5, 28), rope, x, 1.25 + i * .024, .4, Math.PI / 2 + (i % 2 ? .05 : -.04))
}

// A sheet thrown over crates and drums: it humps over the load, hollows between, folds down past the top rail and
// is pulled tight where the ropes cross.
function tarpaulin(v: Vehicle, x0: number, x1: number, color: string) {
  const nx = 96, nz = 64, long = x1 - x0, r = random(911)
  const map = canvasMap(1024, 512, c => {
    c.fillStyle = color; c.fillRect(0, 0, 1024, 512)
    for (let i = 0; i < 80; i++) {
      const x = r() * 1024, y = r() * 512, s = 20 + r() * 90, fade = c.createRadialGradient(x, y, 0, x, y, s)
      fade.addColorStop(0, i % 3 ? 'rgba(64,52,32,.34)' : 'rgba(196,196,160,.3)'); fade.addColorStop(1, 'rgba(90,74,48,0)')
      c.fillStyle = fade; c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    // The weave of the canvas, both ways.
    for (let x = 0; x < 1024; x += 3) { c.fillStyle = x % 2 ? 'rgba(10,12,6,.06)' : 'rgba(255,250,225,.035)'; c.fillRect(x, 0, 1, 512) }
    for (let y = 0; y < 512; y += 3) { c.fillStyle = y % 2 ? 'rgba(10,12,6,.06)' : 'rgba(255,250,225,.035)'; c.fillRect(0, y, 1024, 1) }
    // Creases left from being folded, worn pale along the ridge.
    for (let i = 0; i < 70; i++) {
      const x = r() * 1024, y = r() * 512, a = r() * Math.PI, far = 30 + r() * 120
      c.lineWidth = 1 + r() * 2
      for (const [shift, ink] of [[0, 'rgba(214,214,180,.3)'], [3, 'rgba(8,10,4,.32)']] as const) {
        c.strokeStyle = ink; c.beginPath(); c.moveTo(x, y + shift); c.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far + shift); c.stroke()
      }
    }
    // Stitched seams and two patches.
    c.setLineDash([7, 5]); c.lineWidth = 2; c.strokeStyle = 'rgba(206,196,160,.6)'
    for (let x = 250; x < 1024; x += 256) { c.fillStyle = 'rgba(20,22,12,.3)'; c.fillRect(x, 0, 9, 512); for (const d of [2, 7]) { c.beginPath(); c.moveTo(x + d, 0); c.lineTo(x + d, 512); c.stroke() } }
    for (const [x, y, w, h, ink] of [[330, 200, 90, 70, '#6f6a46'], [720, 330, 62, 84, '#4d5c4c']] as const) {
      c.fillStyle = ink; c.fillRect(x, y, w, h); c.strokeRect(x + 5, y + 5, w - 10, h - 10)
    }
    c.setLineDash([])
    // The hems, doubled over, with their brass eyelets.
    for (const y of [0, 496]) {
      c.fillStyle = 'rgba(16,18,10,.35)'; c.fillRect(0, y, 1024, 16)
      for (let x = 20; x < 1024; x += 64) { c.fillStyle = '#8f7b45'; c.beginPath(); c.arc(x, y + 8, 5, 0, Math.PI * 2); c.fill(); c.fillStyle = '#15160f'; c.beginPath(); c.arc(x, y + 8, 2.4, 0, Math.PI * 2); c.fill() }
    }
  })
  const cloth = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.5, roughness: .78, side: T.DoubleSide })
  const ropes = [.16, .5, .83]
  // Crates and drums under the sheet: along, across, half length, half width and height above the hem line.
  const load = [[.13, -.36, .24, .28, .3], [.31, .3, .34, .36, .46], [.5, -.2, .26, .4, .6], [.67, .34, .3, .24, .34], [.84, -.18, .3, .44, .5]]
  const height = (u: number, z: number) => {
    let h = .66
    // The canvas runs in flat slopes from each corner of what it covers.
    for (const [hu, hz, hl, hw, hh] of load) {
      const out = Math.hypot(Math.max(0, Math.abs(u - hu) * long - hl * .8), Math.max(0, Math.abs(z - hz) - hw * .8))
      h = Math.max(h, .66 + hh - out * .95)
    }
    const tight = Math.max(...ropes.map(k => Math.exp(-(((u - k) * long / .07) ** 2))))
    const pull = Math.max(...ropes.map(k => Math.exp(-(((u - k) * long / .3) ** 2))))
    // Small folds everywhere, deeper ones running off each rope.
    const folds = .012 * Math.sin(u * 71 + z * 13) * Math.sin(z * 9 - u * 29) + .026 * pull * Math.sin(z * 31 + u * 17)
    return h - tight * .06 + folds * (1 - tight)
  }
  const pos: number[] = [], uv: number[] = [], index: number[] = []
  // v runs from the hem on one side, over the top, to the hem on the other.
  const across = (u: number, t: number): [number, number, number] => {
    const s = t < 0 ? -1 : 1, a = Math.abs(t), edge = .9
    const end = Math.min(1, Math.min(u, 1 - u) / .05), drop = (1 - end) * .4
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
    v.box(finish('#8a6c46', .95), x, 1.12, z, .46, .36, .5, .015)
    for (const y of [1.02, 1.22]) v.box(finish('#5d4730', .95), x, y, z, .48, .05, .52)
  }
  const rope = finish('#b7a577', 1)
  for (const u of ropes) {
    const line: [number, number, number][] = []
    for (let j = 0; j <= 24; j++) { const [x, y, z] = across(u, j / 12 - 1); line.push([x, y + .016, z * 1.012]) }
    for (let j = 0; j < 24; j++) v.rod(rope, line[j], line[j + 1], .013, 5)
    for (const [end, s] of [[0, -1], [24, 1]]) v.rod(rope, line[end], [line[end][0] + .06, .8, s * 1.06], .012, 5)
  }
}
