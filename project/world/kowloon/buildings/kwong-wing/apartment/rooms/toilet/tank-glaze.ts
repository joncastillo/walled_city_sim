import * as T from 'three'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'

let china: T.MeshPhongMaterial

// A thin deposit gathers at the lip and lower return. Leave the centre
// clear enough to read the reflected light on the old glazed surface.
export function tankGlaze() {
  if (china) return china
  const map = canvasMap(512, 320, c => {
    const r = random(151)
    c.fillStyle = '#d9d6c9'
    c.fillRect(0, 0, 512, 320)
    const edge = c.createLinearGradient(0, 0, 0, 320)
    edge.addColorStop(0, '#69502259')
    edge.addColorStop(.07, '#69502200')
    edge.addColorStop(.86, '#69502200')
    edge.addColorStop(1, '#97743e4a')
    c.fillStyle = edge
    c.fillRect(0, 0, 512, 320)
    for (let i = 0; i < 3200; i++) {
      const x = r() * 512
      const y = i % 3 ? 320 * r() : 320 - 42 * r() ** 2
      c.fillStyle = i % 2 ? '#6a4a291c' : '#fff7e526'
      c.fillRect(x, y, 1 + r(), 1 + r())
    }
  })
  china = new T.MeshPhongMaterial({ map, shininess: 52, specular: '#766f60' })
  return china
}

let collar: T.MeshPhongMaterial

// Let the deposit wander around the lower edge of the outlet sleeve.
export function outletGlaze() {
  if (collar) return collar
  const map = canvasMap(256, 64, c => {
    const r = random(98)
    c.fillStyle = '#d3cfc1'
    c.fillRect(0, 0, 256, 64)
    for (let x = 0; x < 256; x++) {
      const t = Math.PI * x / 128
      const h = 6 + Math.sin(3 * t) * 2 + Math.sin(11 * t) + r() * 3
      c.fillStyle = '#9876444a'
      c.fillRect(x, 64 - h * 1.7, 1, h * 1.7)
      c.fillStyle = '#64462498'
      c.fillRect(x, 64 - h, 1, h)
      c.fillStyle = '#e9dfbe99'
      c.fillRect(x, 63 - h, 1, r() * 3)
    }
  })
  map.wrapT = T.ClampToEdgeWrapping
  collar = new T.MeshPhongMaterial({ map, shininess: 31, specular: '#615943' })
  return collar
}

let stamp: T.MeshLambertMaterial

// U15 resolves a faded red mark, but the lettering cannot be read.
export function makerMark() {
  if (stamp) return stamp
  const map = canvasMap(128, 32, c => {
    const r = random(15)
    c.fillStyle = '#a85e51'
    c.beginPath()
    c.roundRect(2, 2, 124, 28, 10)
    c.fill()
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 520; i++) {
      c.fillStyle = i % 5 ? '#0006' : '#000e'
      c.fillRect(r() * 128, r() * 32, 1 + r() * 6, r() * 4)
    }
  })
  stamp = new T.MeshLambertMaterial({ map, alphaTest: .48 })
  return stamp
}
