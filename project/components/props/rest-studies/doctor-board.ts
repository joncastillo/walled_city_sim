import * as T from 'three'
import { random } from '../../../../engine/objects'
import { softBox } from '../../household/worn-kit'
import { canvasMap } from '../../../materials/canvas-map'
import { scan } from '../../../materials/scans'
import { lettering } from './doctor-lettering'

// P45 study. One millimetre per pixel, shared across all three planks.
function paint() {
  const r = random(45)
  const face = canvasMap(1600, 300, c => {
    c.fillStyle = '#d9d4c4'
    c.fillRect(0, 0, 1600, 300)
    for (let i = 0; i < 240; i++) {
      const x = r() * 1600, y = r() * 300, size = 8 + r() * r() * 110, fade = c.createRadialGradient(x, y, 0, x, y, size)
      const tone = i % 3 ? '150,118,62' : '246,243,232'
      fade.addColorStop(0, `rgba(${tone},${.05 + r() * .12})`); fade.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = fade; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    lettering(c)
    // Crazing and long grain cracks over paint and lettering alike.
    for (let i = 0; i < 150; i++) {
      let x = r() * 1600, y = r() * 300
      c.strokeStyle = 'rgba(92,76,54,.35)'; c.lineWidth = .8
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 4; k++) { x += 8 + r() * 14; y += (r() - .5) * 7; c.lineTo(x, y) }
      c.stroke()
    }
    // Flakes gone to bare grey wood, mostly along the edges and joints.
    for (let i = 0; i < 260; i++) {
      const x = r() * 1600, edge = [r() * r() * 24, 300 - r() * r() * 34, 101, 202, r() * 300][i % 5], y = edge + (r() - .5) * 6
      c.fillStyle = i % 4 ? '#8a7a62' : '#6a5a46'
      c.beginPath()
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * 6.28, reach = (.5 + r()) * (i % 17 ? 2 : 6)
        c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * reach * 1.6, y + Math.sin(a) * reach * .7)
      }
      c.fill()
    }
    // Rain darkens the sheltered edges and collects around the heads.
    const edge = c.createLinearGradient(0, 0, 0, 300)
    edge.addColorStop(0, 'rgba(53,39,20,.42)')
    edge.addColorStop(.12, 'rgba(53,39,20,0)')
    edge.addColorStop(.94, 'rgba(53,39,20,0)')
    edge.addColorStop(1, 'rgba(53,39,20,.31)')
    c.fillStyle = edge
    c.fillRect(0, 0, 1600, 300)
    function drip(x: number, y: number, length: number, width: number, tone: string) {
      const run = c.createLinearGradient(0, y, 0, y + length)
      run.addColorStop(0, tone)
      run.addColorStop(1, 'transparent')
      c.fillStyle = run
      c.beginPath()
      c.moveTo(x - width, y)
      c.quadraticCurveTo(x + r() * 5 - 5, y + length / 3, x + 1, y + length)
      c.quadraticCurveTo(x + r() * 6, y + length / 2, x + width, y)
      c.fill()
    }
    for (let i = 0; i < 60; i++) drip(r() * 1600, 0, 30 + r() * r() * 240, 1 + r() * 6, 'rgba(78,66,48,.23)')
    for (const x of [25, 1575]) for (const y of [25, 275]) {
      const halo = c.createRadialGradient(x, y, 7, x, y + 3, 18)
      halo.addColorStop(0, 'rgba(113,51,17,.83)')
      halo.addColorStop(1, 'rgba(113,51,17,0)')
      c.fillStyle = halo
      c.fillRect(x - 20, y - 20, 40, 44)
      for (let i = 0; i < 5; i++) drip(x + r() * 10 - 5, y, 22 + r() * 90, 2 + r() * 3, 'rgba(132,66,20,.38)')
    }
  })
  face.wrapS = face.wrapT = T.ClampToEdgeWrapping
  face.anisotropy = 8
  // Grain follows the timber. The black strokes are paint, not deep cuts.
  const grain = canvasMap(800, 150, c => {
    c.fillStyle = '#808080'
    c.fillRect(0, 0, 800, 150)
    for (let i = 0; i < 4200; i++) {
      c.strokeStyle = r() < .5 ? 'rgba(255,255,255,.11)' : 'rgba(0,0,0,.14)'
      const x = r() * 800, y = r() * 150
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + 14, y + r() * 2 - 1, x + 6 + r() * 46, y)
      c.stroke()
    }
  })
  grain.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({
    map: face, bumpMap: grain, bumpScale: .055, roughnessMap: grain, roughness: 1, envMapIntensity: .28,
  })
}

// A single folded sheet, including the downturned drip edge. Profile in (z,y).
function hood(g: T.Group, tin: T.Material) {
  const profile = new T.Shape()
  profile.moveTo(-.018, .361)
  profile.lineTo(.086, .326)
  profile.lineTo(.086, .304)
  profile.lineTo(.083, .304)
  profile.lineTo(.083, .324)
  profile.lineTo(-.018, .358)
  profile.closePath()
  const sheet = new T.ExtrudeGeometry(profile, { depth: 1.72, bevelEnabled: false })
  sheet.translate(0, 0, -.86).rotateY(-Math.PI / 2)
  g.add(new T.Mesh(sheet, tin))
  for (const x of [-.71, 0, .71]) softBox(g, [x, .337, -.003], [.026, .029, .006], tin, .001)
}

// Metres, facing +Z. The two rear arms stop just short of the bay 2 window uprights.
export function doctorBoard() {
  const g = new T.Group(), enamel = paint()
  const iron = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color: '#695442', roughness: .86, metalness: .26 })
  const tin = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color: '#918e83', roughness: .68, metalness: .45 })
  softBox(g, [0, .15, -.016], [1.64, .342, .01], iron)
  for (const x of [.621, -.651]) softBox(g, [x, .026, -.3565], [.032, .056, .669], iron, .002)
  for (const side of [-1, 1]) {
    softBox(g, [0, .15 + side * .162, .003], [1.644, .02, .026], iron, .002)
    softBox(g, [side * .812, .15, .003], [.02, .302, .026], iron, .002)
  }
  // Register the painting by position, even where the edges roll into the open joints.
  const cuts = [0, .098, .199, .3]
  for (const [i, front] of [.002, 0, .001].entries()) {
    const y = (cuts[i] + cuts[i + 1]) / 2
    const plank = softBox(g, [0, y, (front - .01) / 2], [1.6, cuts[i + 1] - cuts[i] - .0016, front + .01], enamel, .0018)
    const { position, uv } = plank.geometry.attributes
    for (let j = 0; j < position.count; j++) {
      uv.setXY(j, .5 + position.getX(j) / 1.6, (y + position.getY(j)) / .3)
    }
  }
  const slot = new T.MeshStandardMaterial({ color: '#201911' })
  for (const x of [-.775, .775]) for (const y of [.025, .275]) {
    const z = y < .15 ? .0025 : .0015
    const head = new T.Mesh(new T.CylinderGeometry(.006, .009, .004, 16), iron)
    head.rotation.x = Math.PI / 2
    head.position.set(x, y, z + .002)
    g.add(head)
    softBox(g, [x, y, z + .0043], [.011, .0017, .0004], slot).rotation.z = x + y * 5
  }
  hood(g, tin)
  return g
}
