import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { tag } from '../../../../../engine/tag'

// Big square biscuit tins with a round window in the face, stored on top of the shelves.
export function biscuitTins() {
  const g = new T.Group(), r = random(3301)
  const names = ['\u5609\u9813\u9905\u4e7e', '\u5408\u6843\u9165', '\u9df9\u724c\u593e\u5fc3', '\u96de\u86cb\u5377', '\u674f\u4ec1\u9905']
  const paints = ['#9c2a1e', '#1f5a44', '#b8862a', '#27476e', '#8a3a50']
  const face = (i: number) => new T.MeshPhongMaterial({ shininess: 45, emissive: '#ffffff', emissiveIntensity: .07, map: canvasMap(256, 256, c => {
    c.fillStyle = paints[i]
    c.fillRect(0, 0, 256, 256)
    c.strokeStyle = '#e8cf86'
    c.lineWidth = 6
    c.strokeRect(10, 10, 236, 236)
    c.fillStyle = '#f2e2ae'
    c.textAlign = 'center'
    c.font = 'bold 40px "KaiTi","Noto Serif CJK TC",serif'
    c.fillText(names[i], 128, 54)
    // The window, with the biscuits heaped behind the glass.
    c.save()
    c.beginPath(); c.arc(128, 152, 80, 0, 7); c.fillStyle = '#3a2512'; c.fill(); c.clip()
    for (let k = 0; k < 90; k++) {
      const x = 48 + r() * 160, y = 108 + r() * 130
      c.fillStyle = ['#d9a250', '#c4873a', '#e6b86a'][k % 3]
      c.beginPath(); c.ellipse(x, y, 17, 13, r() * 3, 0, 7); c.fill()
      c.strokeStyle = '#7a4a1c'; c.lineWidth = 2; c.stroke()
      c.fillStyle = '#7a4a1c'; c.fillRect(x - 4, y, 2, 2); c.fillRect(x + 3, y - 3, 2, 2)
    }
    c.fillStyle = '#ffffff26'
    c.beginPath(); c.moveTo(60, 130); c.lineTo(130, 74); c.lineTo(160, 82); c.lineTo(70, 170); c.fill()
    c.restore()
    c.strokeStyle = '#e8cf86'; c.lineWidth = 7
    c.beginPath(); c.arc(128, 152, 82, 0, 7); c.stroke()
    for (let k = 0; k < 130; k++) {
      c.fillStyle = k % 2 ? '#5a2c1066' : '#ffffff1c'
      c.fillRect(r() * 256, r() < .5 ? r() * 14 : 256 - r() * 26, 1 + r() * 6, 1 + r() * 4)
    }
  }) })
  const skins = paints.map(color => new T.MeshStandardMaterial({ color, roughness: .45, metalness: .35 }))
  const front = [0, 1, 2, 3, 4].map(face)
  for (const [n, x] of [1.95, 2.17, 2.62, 2.84, 3.06, 3.55, 3.99].entries()) {
    const i = n % 5, w = .185 + r() * .02, h = .165 + r() * .02
    const tin = new T.Group()
    const shell = new T.Mesh(new RoundedBoxGeometry(w, h, .17, 2, .012), skins[i])
    shell.position.y = h / 2
    tin.add(shell)
    const label = new T.Mesh(new T.PlaneGeometry(w - .016, h - .016), front[i])
    label.position.set(0, h / 2, .0855)
    tin.add(label)
    rod(tin, [0, h, 0], [0, h + .012, 0], .055, '#b5b2a4', 20)
    box(tin, [0, h + .002, 0], [w * .92, .006, .158], '#a8a596')
    tin.position.set(x, 2.432, .21 + r() * .03)
    tin.rotation.y = (r() - .5) * .18
    g.add(tin)
  }
  g.userData.excludeFromBake = true
  return tag(g, 'shop-biscuits')
}
