import * as T from 'three'
import { random } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'

// What happens to a passage wall within reach: damp wicking up from the floor, green at the bottom and
// crusted with salt at its edge, and small bills pasted where there is bare render. Text is invented.
let shared: { damp: T.Material, bills: T.Material[] } | undefined

function pictures() {
  if (shared) return shared
  const r = random(7411)
  const decal = (map: T.Texture) => new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const damp = canvasMap(2048, 512, c => {
    c.clearRect(0, 0, 2048, 512)
    // Drawn on a 1024 by 256 plan at twice the size, so the grains stay round close up.
    c.scale(2, 2)
    const grain = (x: number, y: number, rx: number, ry: number) => {
      c.beginPath()
      c.ellipse(x, y, rx, ry, r() * 3, 0, 6.3)
      c.fill()
    }
    const edge: [number, number][] = []
    for (let x = 0; x <= 1024; x += 16) edge.push([x, 96 + 44 * Math.sin(x * .019) * Math.sin(x * .0067 + 2) + r() * 34])
    const fade = c.createLinearGradient(0, 60, 0, 256)
    fade.addColorStop(0, 'rgba(34,32,22,.34)')
    fade.addColorStop(.6, 'rgba(24,28,18,.62)')
    fade.addColorStop(1, 'rgba(12,14,9,.86)')
    c.fillStyle = fade
    c.beginPath()
    c.moveTo(0, 256)
    for (const [x, y] of edge) c.lineTo(x, y)
    c.lineTo(1024, 256)
    c.fill()
    // White salt left along the tide line, and moss low down.
    // Salt blooms in soft patches with a scatter of crystals, thick in places and missing in others.
    for (const [x, y] of edge) {
      const heavy = .25 + .75 * Math.abs(Math.sin(x * .013 + 1) * Math.sin(x * .041))
      for (let i = 0; i < 5; i++) {
        c.fillStyle = 'rgba(190,186,168,' + r() * .08 * heavy + ')'
        grain(x + r() * 26 - 13, y - 4 + r() * 16, 3 + r() * 9, 2 + r() * 5)
      }
      for (let i = 0; i < 34 * heavy; i++) {
        c.fillStyle = 'rgba(206,200,180,' + (.15 + r() * .4) + ')'
        grain(x + r() * 22 - 11, y - 9 + r() * r() * 24, .4 + r() * 1.5, .4 + r())
      }
    }
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = 'rgba(62,86,42,' + r() * .4 + ')'
      grain(r() * 1024, 256 - r() ** 2.2 * 110, .6 + r() * 3.4, .5 + r() * 2)
    }
  })
  damp.wrapS = T.RepeatWrapping
  const bills = [['\u{901a}\u{6e20}', '\u{5feb}\u{6377}\u{514d}\u{62c6}', '#e8dfc4', '#a3271d'], ['\u{62db}\u{79df}', '\u{5e8a}\u{4f4d}\u{51fa}\u{79df}', '#c9453a', '#1c140e'], ['\u{8dcc}\u{6253}', '\u{99c1}\u{9aa8}\u{91ab}\u{9928}', '#d9c265', '#27221a']]
    .map(([head, line, paper, ink], n) => decal(canvasMap(160, 256, c => {
      const s = random(91 + n)
      c.fillStyle = paper
      c.fillRect(0, 0, 160, 256)
      c.fillStyle = ink
      c.textAlign = 'center'
      c.font = 'bold 66px "KaiTi","Noto Serif CJK TC",serif'
      c.fillText(head, 80, 84, 150)
      c.font = 'bold 30px "KaiTi","Noto Serif CJK TC",serif'
      c.fillText(line, 80, 140, 150)
      c.font = 'bold 22px Arial'
      c.fillText('3-' + (821940 + n * 1377), 80, 214)
      c.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < 90; i++) c.fillRect(s() * 160, s() < .5 ? s() * 26 : 256 - s() * 46, 2 + s() * 16, 2 + s() * 10)
    })))
  return shared = { damp: decal(damp), bills }
}

// `face` looks along its own +Z with the wall's middle at its origin and its foot at y = 0.
export function wallWear(face: T.Object3D, length: number, bills: number[], seed: number,
  cuts: { left: number, right: number }[] = []) {
  const { damp, bills: paper } = pictures(), r = random(7507 + seed)
  const shift = r()
  const strip = (start: number, end: number) => {
    const foot = new T.PlaneGeometry(end - start, .78), uv = foot.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, (start + uv.getX(i) * (end - start)) / 3.2 + shift)
    const tide = new T.Mesh(foot, damp)
    tide.position.set((start + end - length) / 2, .39, .003)
    face.add(tide)
  }
  let cursor = 0
  for (const cut of cuts) {
    strip(cursor, length + cut.left)
    cursor = length + cut.right
  }
  strip(cursor, length)
  for (const u of bills) for (let i = 0, n = 1 + Math.floor(r() * 3); i < n; i++) {
    const bill = new T.Mesh(new T.PlaneGeometry(.14, .224), paper[Math.floor(r() * 3)])
    bill.position.set(u + (i - (n - 1) / 2) * .15, 1.42 + (r() - .5) * .22, .005 + i * .0005)
    bill.rotation.z = (r() - .5) * .14
    const z = bill.position.x - length / 2
    if (cuts.every(cut => z + .09 <= cut.left || z - .09 >= cut.right)) face.add(bill)
  }
}
