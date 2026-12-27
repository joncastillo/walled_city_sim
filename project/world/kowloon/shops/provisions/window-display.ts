import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { jarLid } from '../../../../components/retail/jar-lid'

// What the window has gathered: dust banked in the corners of the pane, a taped crack, and a few dusty
// lines set out on the sill between the glass and the bars. In the front's frame, street toward -X.
export function windowDisplay(g: T.Group) {
  const r = random(6173)
  const grime = canvasMap(512, 512, c => {
    const veil = c.createLinearGradient(0, 512, 0, 0)
    veil.addColorStop(0, '#b8a67ac0'); veil.addColorStop(.3, '#a8967040'); veil.addColorStop(1, '#8a806828')
    c.fillStyle = veil; c.fillRect(0, 0, 512, 512)
    for (const [x, y] of [[0, 512], [512, 512], [0, 0], [512, 0]]) {
      const corner = c.createRadialGradient(x, y, 4, x, y, 190)
      corner.addColorStop(0, '#8a7450c8'); corner.addColorStop(1, '#8a745000')
      c.fillStyle = corner; c.fillRect(0, 0, 512, 512)
    }
    // One lazy wipe of a rag at chest height.
    c.globalCompositeOperation = 'destination-out'
    c.strokeStyle = '#00000090'; c.lineCap = 'round'; c.lineWidth = 74
    c.beginPath(); c.moveTo(90, 300); c.bezierCurveTo(180, 190, 300, 340, 410, 240); c.stroke()
    c.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 46; i++) {
      c.strokeStyle = '#c8bc9a50'; c.lineWidth = 1 + r() * 2.5
      const x = r() * 512, y = r() * 380
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + r() * 4 - 2, y + 20 + r() * 110); c.stroke()
    }
    for (let i = 0; i < 1400; i++) { c.fillStyle = i % 4 ? '#3a2c1860' : '#e8e0c850'; c.fillRect(r() * 512, 512 - r() ** 2 * 512, 1 + r() * 2, 1 + r() * 2) }
    // A crack from the lower corner, held with yellowed tape.
    c.strokeStyle = '#e6eee8c0'; c.lineWidth = 2
    c.beginPath(); c.moveTo(512, 400); c.lineTo(452, 372); c.lineTo(420, 318); c.lineTo(356, 300); c.lineTo(330, 250); c.stroke()
    c.beginPath(); c.moveTo(420, 318); c.lineTo(428, 262); c.stroke()
    for (const [x, y, turn] of [[436, 346, -.9], [343, 276, -.3]]) {
      c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = '#c8a85a90'; c.fillRect(-42, -13, 84, 26); c.restore()
    }
  })
  const pane = new T.Mesh(new T.PlaneGeometry(1.156, 1.45),
    new T.MeshLambertMaterial({ map: grime, transparent: true, depthWrite: false }))
  pane.position.set(1.502, 1.574, 1.765)
  pane.rotation.y = -Math.PI / 2
  g.add(pane)

  const sill = .848
  const clear = new T.MeshPhongMaterial({ color: '#cfdcd2', transparent: true, opacity: .26, depthWrite: false, shininess: 90 })
  // Preserved plums, salted lemons and dried tangerine peel in screw jars.
  for (const [z, tone, height] of [[1.27, '#6a2a1c', .13], [1.36, '#b98a2a', .11], [1.452, '#8a5a24', .125]] as const) {
    const fill = new T.MeshStandardMaterial({ color: tone, roughness: .6, emissive: tone, emissiveIntensity: .08 })
    for (let i = 0; i < 60; i++) {
      const piece = new T.Mesh(new T.SphereGeometry(.0085, 6, 5), fill)
      const a = r() * 6.3, d = Math.sqrt(r()) * .028
      piece.position.set(1.458 + Math.cos(a) * d, sill + .008 + r() * height * .62, z + Math.sin(a) * d)
      piece.scale.y = .7
      g.add(piece)
    }
    rod(g, [1.458, sill, z], [1.458, sill + height, z], .039, clear, 20)
    const lid = jarLid(.036)
    lid.position.set(1.458, sill + height - .002, z)
    g.add(lid)
  }
  // Matches sold by the packet of ten, stacked to show their ends.
  const printed = canvasMap(128, 64, c => {
    c.fillStyle = '#e8d9a8'; c.fillRect(0, 0, 128, 64)
    c.strokeStyle = '#8e2418'; c.lineWidth = 5; c.strokeRect(5, 5, 118, 54)
    c.fillStyle = '#8e2418'; c.textAlign = 'center'; c.font = 'bold 34px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText('\u706b\u67f4', 64, 44)
  })
  const label = new T.MeshLambertMaterial({ map: printed, emissive: '#ffffff', emissiveMap: printed, emissiveIntensity: .1 })
  const wrap = ['#b3372a', '#c9a23c'].map(color => new T.MeshStandardMaterial({ color, roughness: .8, emissive: color, emissiveIntensity: .07 }))
  for (let row = 0; row < 3; row++) for (let i = 0; i < 3 - row; i++) {
    const z = 1.72 + (i + row * .5) * .078
    box(g, [1.462, sill + .021 + row * .042, z], [.05, .04, .074], wrap[(row + i) % 2]).rotation.y = (r() - .5) * .14
    const end = new T.Mesh(new T.PlaneGeometry(.066, .032), label)
    end.position.set(1.4355, sill + .021 + row * .042, z)
    end.rotation.y = -Math.PI / 2
    g.add(end)
  }
  // Joss sticks in their red paper, and a dead fly or two in the dust.
  for (let i = 0; i < 7; i++) {
    const z = 2.08 + i * .021, lift = i % 2 * .014
    rod(g, [1.475, sill + .011 + lift, z], [1.425, sill + .011 + lift, z + .008], .0095, wrap[0], 9)
    rod(g, [1.425, sill + .011 + lift, z + .008], [1.408, sill + .011 + lift, z + .011], .006, '#c9a25a', 7)
  }
  wire(g, [[1.45, sill + .022, 2.07], [1.45, sill + .034, 2.15], [1.45, sill + .022, 2.23]], .0016, '#d8c690')
  for (let i = 0; i < 9; i++) box(g, [1.41 + r() * .07, sill + .002, 1.5 + r() * .8], [.006, .003, .004], '#1a140e')
}
