import * as T from 'three'
import { random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A patched canvas sheet stretched from the shop front over the pavement on rafters, held up at its lip by two thin
// poles with raking struts, as at the right of the road photographs (public/references/city4.jpg, study-5.jpg).
// Origin at the wall foot, the sheet reaching toward +z. high is where it is nailed up, lip where it ends.
function canvas(seed: number) {
  const r = random(seed * 71 + 3)
  const map = canvasMap(512, 384, c => {
    c.fillStyle = '#877f6d'; c.fillRect(0, 0, 512, 384)
    // The weave, then sewn widths, patches, mildew and runs from the rain.
    for (let y = 0; y < 384; y += 3) { c.fillStyle = y % 6 ? '#ffffff10' : '#00000018'; c.fillRect(0, y, 512, 1) }
    for (let x = 0; x < 512; x += 3) { c.fillStyle = '#0000000e'; c.fillRect(x, 0, 1, 384) }
    for (const x of [128, 260, 388]) {
      c.fillStyle = '#4a433470'; c.fillRect(x, 0, 6, 384)
      c.strokeStyle = '#c9c0a8a0'; c.setLineDash([7, 5]); c.lineWidth = 1.5
      c.beginPath(); c.moveTo(x + 3, 0); c.lineTo(x + 3, 384); c.stroke()
    }
    c.setLineDash([])
    for (const [x, y, w, h, tone] of [[40, 60, 70, 56, '#6c7360'], [300, 180, 96, 70, '#9a8b6a'], [190, 300, 60, 44, '#70685a']] as const) {
      c.fillStyle = tone; c.fillRect(x, y, w, h)
      c.strokeStyle = '#3a3428'; c.setLineDash([5, 4]); c.strokeRect(x + 3, y + 3, w - 6, h - 6); c.setLineDash([])
    }
    for (let i = 0; i < 90; i++) {
      const x = r() * 512, y = r() * 300, long = 30 + r() * 140, run = c.createLinearGradient(0, y, 0, y + long)
      run.addColorStop(0, i % 3 ? '#3a32205c' : '#c9c0a040'); run.addColorStop(1, '#3a322000')
      c.fillStyle = run; c.fillRect(x, y, 2 + r() * 9, long)
    }
    for (let i = 0; i < 1400; i++) { c.fillStyle = r() < .65 ? '#1e1a1040' : '#d8d0b830'; c.fillRect(r() * 512, 260 + r() * r() * 124 * (r() < .5 ? -2 : 1), 1 + r() * 4, 1 + r() * 4) }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: .95, side: T.DoubleSide })
}

export function canvasAwning({ width = 1.8, depth = 1.3, high = 2.55, lip = 2.14, seed = 1 } = {}) {
  const g = new T.Group(), r = random(seed * 13 + 5), cloth = canvas(seed)
  const wood = new T.MeshStandardMaterial({ color: '#6a5636', roughness: .85 })
  const iron = new T.MeshStandardMaterial({ color: '#4a5044', roughness: .6, metalness: .4 })
  const bays = 3
  // The sheet sags between rafters and along the slope.
  const sheet = new T.PlaneGeometry(width, 1, 36, 12), at = sheet.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / width + .5, v = .5 - at.getY(i)
    const sag = Math.abs(Math.sin(u * Math.PI * bays)) * .045 * Math.sin(v * Math.PI * .85 + .25) + .006 * Math.sin(u * 41 + v * 17)
    at.setXYZ(i, (u - .5) * width, high + (lip - high) * v - sag, v * depth)
  }
  sheet.computeVertexNormals()
  g.add(new T.Mesh(sheet, cloth))
  // The loose edge hanging off the lip, its hem uneven.
  const hem = new T.PlaneGeometry(width, .16, 36, 2), p = hem.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / width + .5, down = .08 - p.getY(i)
    p.setXYZ(i, p.getX(i), lip - down * (.85 + .3 * Math.abs(Math.sin(u * 23 + seed))), depth + .02 * Math.sin(u * 31) * down / .16)
  }
  hem.computeVertexNormals()
  g.add(new T.Mesh(hem, cloth))
  for (let i = 0; i <= bays; i++) {
    const x = (i / bays - .5) * (width - .03)
    rod(g, [x, high + .012, .02], [x, lip + .012, depth - .02], .016, wood, 8)
    rod(g, [x, high - .34, 0], [x, (high + lip) / 2 - .02, depth * .5], .012, iron, 6)
  }
  rod(g, [-width / 2 - .03, lip - .012, depth - .012], [width / 2 + .03, lip - .012, depth - .012], .022, wood, 8)
  rod(g, [-width / 2, high + .02, .025], [width / 2, high + .02, .025], .025, wood, 8)
  for (const s of [-1, 1]) {
    const x = s * (width / 2 - .03), lean = s * .03 + (r() - .5) * .04
    rod(g, [x + lean, 0, depth - .02], [x, lip - .02, depth - .02], .021, iron, 10)
    rod(g, [x - s * .34, 0, depth - .1], [x, lip * .72, depth - .03], .014, iron, 8)
    // The pole stands in a tin of concrete, lashed at the head with cord.
    rod(g, [x + lean, 0, depth - .02], [x + lean, .13, depth - .02], .075, new T.MeshStandardMaterial({ color: '#6c655a', roughness: 1 }), 14)
    for (let k = 0; k < 4; k++) rod(g, [x, lip - .1 + k * .016, depth - .02], [x, lip - .09 + k * .016, depth - .02], .026, '#b9a878', 10)
  }
  return g
}
