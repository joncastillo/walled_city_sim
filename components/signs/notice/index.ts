import * as T from 'three'
import { box, rod, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/surfaces'
import { sheetShadow } from '../pasted-paper'
import { aged } from '../../../materials/oxidation'

// Damp rings, paste marks, rust bleeding from pin heads and a torn corner.
function age(c: CanvasRenderingContext2D, height: number, r: () => number) {
  // Damp creeps up from the foot in ragged blots.
  for (let i = 0; i < 300; i++) {
    c.fillStyle = 'rgba(128,94,44,' + (.02 + r() * .035) + ')'
    c.beginPath()
    c.ellipse(r() * 512, height - r() ** 2.4 * height * .5, 5 + r() * 26, 3 + r() * 15, r() * 3, 0, 6.3)
    c.fill()
  }
  for (const [x, y] of [[26, 24], [486, 24], [26, height - 24], [486, height - 24]]) {
    c.fillStyle = 'rgba(112,52,20,.45)'
    c.fillRect(x - 3, y, 6, 30 + r() * 90)
    c.fillStyle = '#4c2f1d'
    c.beginPath()
    c.arc(x, y, 8, 0, 6.3)
    c.fill()
  }
  // Dirty water has run down the face and dried in narrow brown tracks.
  for (let i = 0; i < 9; i++) {
    const x = 20 + r() * 470, top = r() * height * .35, long = height * (.2 + r() * .5)
    const run = c.createLinearGradient(0, top, 0, top + long)
    run.addColorStop(0, 'rgba(118,82,34,0)')
    run.addColorStop(.75, 'rgba(118,82,34,' + (.1 + r() * .14) + ')')
    run.addColorStop(1, 'rgba(92,60,22,.3)')
    c.fillStyle = run
    c.fillRect(x, top, 3 + r() * 9, long)
  }
  // Two old fold creases.
  c.fillStyle = 'rgba(92,76,48,.2)'
  c.fillRect(0, height * .49, 512, 2)
  c.fillRect(254, 0, 2, height)
  c.globalCompositeOperation = 'destination-out'
  c.fillStyle = '#000'
  c.beginPath()
  c.moveTo(512, height)
  for (const [x, y] of [[512, 74], [494, 58], [488, 40], [462, 36], [450, 12], [428, 0]]) c.lineTo(x, height - y)
  c.fill()
  for (let x = 0; x < 512; x += 9) { c.fillRect(x, 0, 9, r() * 4); c.fillRect(x, height - r() * 4, 9, 4) }
  c.globalCompositeOperation = 'source-over'
}

// The paste has let go along one edge and at a lower corner.
function lift(plane: T.PlaneGeometry, side: number) {
  const at = plane.attributes.position, { width, height } = plane.parameters
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) / width, v = at.getY(i) / height
    const corner = Math.max(0, -u * side - v - .55)
    at.setZ(i, corner * corner * .14 + .0016 * Math.sin(u * 23 + v * 9) + .0012 * Math.sin(v * 31))
  }
  plane.computeVertexNormals()
}

export function paper(warning: boolean) {
  const map = canvasMap(512, warning ? 310 : 586, (c) => {
    const height = c.canvas.height
    c.fillStyle = '#e5dfc9'
    c.fillRect(0, 0, 512, height)
    function line(text: string, y: number, size: number, red = false) {
      c.textAlign = 'center'
      c.font = 'bold ' + size + 'px Arial'
      c.fillStyle = red ? '#a23622' : '#252720'
      c.fillText(text, 256, y, 474)
    }
    if (warning) {
      line('URBAN SERVICES DEPARTMENT', 45, 24)
      line('WARNING', 97, 53, true)
      line('POISONOUS RAT-BAIT', 129, 28)
      line('IS BEING LAID IN THIS VICINITY', 157, 22)
      line('\u5e02  \u653f  \u7e3d  \u7f72', 208, 28)
      line('\u8b66   \u544a', 246, 34, true)
      line('\u6b64 \u8655 \u9644 \u8fd1 \u5df2 \u653e \u7f6e \u6bd2 \u9f20 \u990c', 286, 23)
    } else {
      line('\u4e0d \u5f97 \u9032 \u5165', 89, 52, true)
      line('\u79c1 \u4eba \u5730 \u65b9', 166, 33)
      line('\u672a \u7d93 \u8a31 \u53ef', 214, 32)
      line('\u7981 \u6b62 \u9032 \u5165', 266, 32)
      line('NO TRESPASSING', 378, 47, true)
      line('PRIVATE PROPERTY', 480, 28)
    }
    const r = random(249)
    for (let i = 0; i < 4200; i++) {
      c.fillStyle = r() > 0.5 ? '#68593b26' : '#fff8df30'
      c.fillRect(r() * 512, r() * height, 1 + r() * 4, 1 + r() * 5)
    }
    age(c, height, random(warning ? 41 : 77))
  })
  const plane = warning ? new T.PlaneGeometry(0.46, 0.28, 16, 10) : new T.PlaneGeometry(0.29, 0.346, 14, 16)
  lift(plane, warning ? -1 : 1)
  const sheet = new T.Mesh(plane, new T.MeshLambertMaterial({ map, side: T.DoubleSide, alphaTest: .5 }))
  sheetShadow(sheet, plane.parameters.width, plane.parameters.height, -.0032)
  if (!warning) {
    // Rusted drawing pins at the top and a browned strip of tape over one foot corner.
    for (const x of [-.122, .122]) {
      const pin = new T.Mesh(new T.SphereGeometry(.0085, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), aged('#8a5a34'))
      pin.position.set(x, .15, .002)
      pin.rotation.x = Math.PI / 2
      sheet.add(pin)
    }
    const strip = new T.Mesh(new T.PlaneGeometry(.085, .03), new T.MeshStandardMaterial({ color: '#a8844a', roughness: .28, transparent: true, opacity: .66, depthWrite: false }))
    strip.position.set(-.118, -.148, .006)
    strip.rotation.z = -.72
    sheet.add(strip)
    return sheet
  }
  // Rusted tacks at the top and two yellowed strips of tape still holding the foot.
  for (const x of [-.213, .213]) rod(sheet, [x, .124, .003], [x, .124, .009], .0075, aged('#6e4a30'), 9)
  const tape = new T.MeshStandardMaterial({ color: '#b9985a', roughness: .3, transparent: true, opacity: .6, depthWrite: false })
  for (const x of [-.22, .22]) {
    const strip = new T.Mesh(new T.PlaneGeometry(.075, .026), tape)
    strip.position.set(x, -.132, .012)
    strip.rotation.z = x > 0 ? .75 : -.75
    sheet.add(strip)
  }
  return sheet
}

export function notice() {
  const g = new T.Group()
  box(g, [0, 0, 0], [0.64, 0.94, 0.07], aged('#595f68'))
  const upper = paper(true)
  upper.position.set(0.013, 0.268, 0.037)
  upper.rotation.z = 0.017
  const lower = paper(false)
  lower.position.set(0.026, -0.173, 0.038)
  lower.rotation.z = -0.102
  g.add(upper, lower)
  // Angle iron round the panel, a folded tin drip cap and dome headed screws on washers.
  const iron = aged('#3d3a36'), screw = aged('#8d7c5a')
  for (const s of [-1, 1]) {
    box(g, [s * 0.317, 0, 0.022], [0.028, 0.95, 0.052], iron)
    box(g, [0, s * 0.467, 0.022], [0.662, 0.028, 0.052], iron)
  }
  const cap = box(g, [0, 0.497, 0.03], [0.7, 0.008, 0.11], aged('#5d6266'))
  cap.rotation.x = 0.3
  for (const y of [-0.43, 0.43]) for (const x of [-0.27, 0.27]) {
    rod(g, [x, y, 0.034], [x, y, 0.039], 0.017, iron, 14)
    const head = new T.Mesh(new T.SphereGeometry(0.011, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), screw)
    head.rotation.x = Math.PI / 2
    head.position.set(x, y, 0.039)
    g.add(head)
  }
  // Corners of older notices still stuck to the paint.
  const r = random(63), scrap = new T.MeshLambertMaterial({ color: '#b3a88a' })
  for (const [x, y] of [[-0.2, 0.09], [-0.23, -0.34], [0.22, 0.02], [0.2, -0.38], [-0.16, -0.02]]) {
    const shape = new T.Shape(Array.from({ length: 7 }, (_, i) => new T.Vector2(Math.cos(i * 0.9) * (0.006 + r() * 0.03), Math.sin(i * 0.9) * (0.004 + r() * 0.022))))
    const bit = new T.Mesh(new T.ShapeGeometry(shape), scrap)
    bit.position.set(x, y, 0.0362)
    g.add(bit)
  }
  return g
}
