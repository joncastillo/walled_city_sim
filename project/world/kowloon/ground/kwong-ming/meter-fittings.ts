import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'

// The printed face behind a meter's glass: yellowed card, the register wheels and thirty years of dirt.
// Kowloon's supplier was China Light and Power; the ratings are inferred.
function dial(id: number) {
  const reading = String((386 + id * 3917) % 10000).padStart(4, '0'), r = random(id * 131 + 17)
  const map = canvasMap(512, 300, c => {
    c.scale(2, 2)
    c.fillStyle = ['#c9c19c', '#bdb89a', '#c4b48c'][id % 3]
    c.fillRect(0, 0, 256, 150)
    c.fillStyle = '#2c261e'
    c.textAlign = 'center'
    c.font = 'bold 14px serif'
    c.fillText('\u{4e2d}\u{83ef}\u{96fb}\u{529b}  CHINA LIGHT & POWER', 128, 17, 236)
    c.fillStyle = '#201b16'
    c.fillRect(36, 24, 184, 43)
    // Each wheel is rounded off top and bottom, and the last one is caught between two figures.
    reading.split('').forEach((digit, i) => {
      const x = 42 + i * 44, last = i === 3
      const drum = c.createLinearGradient(0, 27, 0, 64)
      for (const [t, col] of [[0, '#2a251d'], [.45, last ? '#a5301f' : '#e2dbbb'], [.55, last ? '#a5301f' : '#e2dbbb'], [1, '#2a251d']] as const) drum.addColorStop(t, col)
      c.fillStyle = drum
      c.fillRect(x, 27, 39, 37)
      c.save()
      c.beginPath(); c.rect(x, 27, 39, 37); c.clip()
      c.fillStyle = last ? '#f0e8cc' : '#1c1813'
      c.font = 'bold 32px monospace'
      c.fillText(digit, x + 20, last ? 51 : 57)
      if (last) c.fillText(String((+digit + 1) % 10), x + 20, 80)
      c.restore()
    })
    c.fillStyle = '#41342a'
    c.font = 'bold 20px serif'
    c.fillText('kWh', 46, 88)
    c.font = '13px monospace'
    c.fillText('No.' + (7400 + id), 162, 84)
    c.fillText('240V 50Hz 10(40)A', 172, 101, 130)
    c.fillText('600 r/kWh', 50, 105, 80)
    // The slot for the edge of the disc.
    c.fillStyle = '#1a1712'
    c.fillRect(30, 117, 196, 17)
    c.fillStyle = '#8d8a80'
    c.fillRect(34, 122, 188, 7)
    c.fillStyle = '#b3271b'
    c.fillRect(70 + r() * 110, 122, 9, 7)
    for (let i = 0; i < 39; i++) { c.fillStyle = '#51473a'; c.fillRect(34 + i * 4.9, 137, 1, i % 5 ? 4 : 8) }
    // Water has crept in under the glass and dried brown.
    const tide = c.createLinearGradient(0, 150, 0, 96 + r() * 30)
    tide.addColorStop(0, '#5d3d1cb0')
    tide.addColorStop(1, '#5d3d1c00')
    c.fillStyle = tide
    c.fillRect(0, 90, 256, 60)
    for (const [x, y] of [[0, 0], [256, 0], [0, 150], [256, 150]]) {
      const dirt = c.createRadialGradient(x, y, 4, x, y, 90 + r() * 40)
      dirt.addColorStop(0, '#1d150cc0')
      dirt.addColorStop(1, '#1d150c00')
      c.fillStyle = dirt
      c.fillRect(0, 0, 256, 150)
    }
    for (let i = 0; i < 520; i++) {
      c.fillStyle = i % 3 ? '#261c1050' : '#e9e4cc40'
      c.fillRect(r() * 256, r() * 150, .5 + r() * 1.8, .5 + r() * 1.8)
    }
    c.strokeStyle = '#f2eedb55'
    c.lineWidth = .7
    for (let i = 0; i < 7; i++) {
      const x = r() * 256, y = r() * 150
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10 + r() * 34, y - 6 + r() * 12); c.stroke()
    }
  })
  return new T.MeshLambertMaterial({ map })
}

// Keep the card flat behind a shallow crown. The perimeter sits on the gasket.
const glass = new T.MeshPhongMaterial({
  color: 0xb9c6b9, specular: 0xf1eee2, shininess: 95, transparent: true, opacity: .12, depthWrite: false,
})
export function meterWindow(unit: T.Group, id: number, w: number, h: number, y: number, z: number) {
  const card = new T.Mesh(new T.PlaneGeometry(w, h), dial(id))
  card.position.set(0, y, z + .0006)
  unit.add(card)
  const pane = new T.PlaneGeometry(w + .004, h + .004, 10, 6)
  const pos = pane.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = 2 * pos.getX(i) / (w + .004), v = 2 * pos.getY(i) / (h + .004)
    pos.setZ(i, .005 * (1 - u * u) * (1 - v * v))
  }
  pane.computeVertexNormals()
  const lens = new T.Mesh(pane, glass)
  lens.position.set(0, y, z + .002)
  unit.add(lens)
}

// A lead seal on its twist of wire, threaded through two screw heads.
export function leadSeal(unit: T.Group, x: number, y: number, z: number) {
  const lead = aged('#77786f')
  wire(unit, [[x - .012, y, z], [x - .004, y - .024, z + .006], [x + .002, y - .034, z + .004], [x + .011, y, z]], .0013, '#8b8a82')
  rod(unit, [x + .001, y - .038, z - .001], [x + .001, y - .038, z + .009], .008, lead, 10)
}

// The cast back every case is bolted through: a lipped plate with a hanging lug above and two screwed feet below.
// seat is the z of the board's face. The plate stands 1 mm clear of it.
export function castBack(unit: T.Group, hw: number, hh: number, corner: number, seat: number, paint: T.Material) {
  const lug = .024, foot = .018, drop = .028, at = hw - Math.max(corner, .018) - foot
  const s = new T.Shape()
  s.moveTo(-hw + corner, -hh)
  for (const x of [-at, at]) {
    s.lineTo(x - foot, -hh)
    s.lineTo(x - foot, -hh - drop + foot)
    s.absarc(x, -hh - drop + foot, foot, Math.PI, Math.PI * 2, false)
    s.lineTo(x + foot, -hh)
  }
  s.lineTo(hw - corner, -hh)
  s.quadraticCurveTo(hw, -hh, hw, -hh + corner)
  s.lineTo(hw, hh - corner)
  s.quadraticCurveTo(hw, hh, hw - corner, hh)
  s.lineTo(lug, hh)
  s.absarc(0, hh + .008, lug, 0, Math.PI, false)
  s.lineTo(-lug, hh)
  s.lineTo(-hw + corner, hh)
  s.quadraticCurveTo(-hw, hh, -hw, hh - corner)
  s.lineTo(-hw, -hh + corner)
  s.quadraticCurveTo(-hw, -hh, -hw + corner, -hh)
  const plate = new T.Mesh(new T.ExtrudeGeometry(s, {
    depth: .007, bevelThickness: .0015, bevelSize: .0015, bevelOffset: -.0015, bevelSegments: 1, curveSegments: 6,
  }), paint)
  plate.position.z = seat + .0025
  unit.add(plate)
  const face = seat + .011
  const steel = aged('#897866'), washer = aged('#594637')
  for (const [i, [x, y]] of [[0, hh + .016], [-at, -hh - .012], [at, -hh - .012]].entries()) {
    rod(unit, [x, y, face + .0003], [x, y, face + .0023], .011, washer, 16)
    rod(unit, [x, y, face + .0026], [x, y, face + .007], .0075, steel, 6)
    box(unit, [x, y, face + .0075], [.011, .0016, .0005], '#211c17').rotation.z = i * 2.3 + hw * 40
  }
  return face
}

// The boards a bank hangs on: old grey-green paint over upright planks, pale enough to read in a dim lane,
// flaking to the timber, streaked under each meter and black along the foot.
export function boardFace(width: number, height: number, meters: [number, number][], seed: number) {
  const w = 1024, h = Math.round(w * height / width), ppm = w / width, r = random(seed)
  const map = canvasMap(w, h, c => {
    c.fillStyle = '#b4af99'
    c.fillRect(0, 0, w, h)
    for (let x = 0; x < w;) {
      const plank = (.13 + r() * .06) * ppm
      c.fillStyle = r() > .5 ? '#c4bca022' : '#3a352822'
      c.fillRect(x, 0, plank, h)
      c.fillStyle = '#2a241a'
      c.fillRect(x, 0, 3, h)
      c.fillStyle = '#d2cbb060'
      c.fillRect(x + 3, 0, 2, h)
      x += plank
    }
    // Brush drag and the grain showing through.
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 2 ? '#4a43322c' : '#d6cfb42c'
      c.fillRect(r() * w, r() * h, 1 + r(), 8 + r() * 46)
    }
    // Flakes, thickest along the foot and the joints.
    for (let i = 0; i < 90; i++) {
      const x = r() * w, y = i % 3 ? h - r() ** 2 * h * .4 : r() * h, size = 3 + r() ** 3 * 22
      c.beginPath()
      for (let k = 0; k < 9; k++) {
        const a = k / 9 * Math.PI * 2, far = size * (.4 + r() * .7)
        c.lineTo(x + Math.cos(a) * far * .7, y + Math.sin(a) * far)
      }
      c.closePath()
      c.fillStyle = i % 4 ? '#6b5238' : '#4d3a28'
      c.fill()
      c.strokeStyle = '#d8d1b670'
      c.lineWidth = 1.5
      c.stroke()
    }
    // Rust and damp run down from each case's feet.
    for (const [x, y] of meters)
      for (let i = 0; i < 14; i++) {
        const px = (x + width / 2 + (r() - .5) * .22) * ppm, py = (height / 2 - y + .12) * ppm, long = (.04 + r() ** 2 * .22) * ppm
        const run = c.createLinearGradient(0, py, 0, py + long)
        run.addColorStop(0, i % 3 ? '#5a3416a0' : '#2c241890')
        run.addColorStop(1, '#5a341600')
        c.fillStyle = run
        c.fillRect(px, py, 1.5 + r() * 5, long)
      }
    for (const [from, to] of [[0, h * .14], [h, h * .72]]) {
      const soot = c.createLinearGradient(0, from, 0, to)
      soot.addColorStop(0, '#17120bb0')
      soot.addColorStop(1, '#17120b00')
      c.fillStyle = soot
      c.fillRect(0, Math.min(from, to), w, Math.abs(to - from))
    }
    // Old screw holes from meters moved or taken away.
    for (let i = 0; i < 46; i++) {
      c.fillStyle = '#1c1710'
      c.beginPath(); c.arc(r() * w, r() * h, 1.5 + r() * 2.5, 0, Math.PI * 2); c.fill()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .035, roughness: .82, metalness: 0, envMapIntensity: .15 })
}

// What a lone meter is fixed to and feeds: a tarred board, its shade on the wall and a porcelain fuse cut-out below.
// back is the z of the meter's back face.
export function mounting(unit: T.Group, id: number, back: number) {
  const r = random(id * 53 + 5)
  const iron = aged('#3c342d')
  // Tall enough to take the screw through the cast back's hanging lug.
  for (const [i, x] of [-.122, 0, .122].entries()) {
    const wood = reclaimed((id + i) % 3)
    box(unit, [x, -.046 + (r() - .5) * .008, back + .0095], [.119, .6, .017], wood)
  }
  for (const x of [-.155, .155]) for (const y of [.232, -.325]) rod(unit, [x, y, back + .0185], [x, y, back + .025], .008, iron, 8)
  const shade = canvasMap(128, 192, c => {
    c.filter = 'blur(9px)'
    c.fillStyle = '#060403b0'
    c.fillRect(19, 33, 90, 130)
    c.filter = 'none'
    for (let i = 0; i < 26; i++) {
      c.fillStyle = i % 2 ? '#2a1c1040' : '#6a361650'
      c.fillRect(22 + r() * 84, 156, 1 + r() * 3, 6 + r() ** 2 * 26)
    }
  })
  const cast = new T.Mesh(new T.PlaneGeometry(.52, .9), new T.MeshLambertMaterial({ map: shade, transparent: true, depthWrite: false }))
  cast.position.set(0, -.11, back + .0005)
  unit.add(cast)
  const porcelain = aged('#b8b4a2')
  const base = new T.Mesh(new RoundedBoxGeometry(.17, .1, .03, 2, .008), aged('#2c2823'))
  base.position.set(0, -.275, back + .0335)
  unit.add(base)
  for (const x of [-.042, .042]) {
    const carrier = new T.Mesh(new RoundedBoxGeometry(.058, .078, .042, 3, .016), porcelain)
    carrier.position.set(x, -.275, back + .070)
    unit.add(carrier)
    box(unit, [x, -.275, back + .0955], [.022, .04, .008], porcelain)
    // Tails from the meter into the top of each fuse, and on down the wall from the bottom.
    wire(unit, [[x * 1.6, -.201, back + .05], [x * 1.4, -.215, back + .05], [x, -.224, back + .041]], .007, '#211f1c')
    wire(unit, [[x, -.318, back + .047], [x * 1.4, -.34, back + .038], [x * 2.6 + .02 * (r() - .5), -.355, back + .02], [x * 3.4, -.36, back]], .007, x < 0 ? '#211f1c' : '#5a1f19')
  }
}
