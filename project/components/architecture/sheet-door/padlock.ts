import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Brass rubbed bright at the shoulders, with fine scratches from a bunch of keys.
function wornBrass(seed: number) {
  const r = random(seed)
  return canvasMap(256, 256, c => {
    const wash = c.createLinearGradient(0, 0, 0, 256)
    wash.addColorStop(0, '#d9b575')
    wash.addColorStop(.13, '#957139')
    wash.addColorStop(.72, '#ad854c')
    wash.addColorStop(.95, '#70502a')
    wash.addColorStop(1, '#d5a863')
    c.fillStyle = wash
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 500; i++) {
      const x = r() * 256, y = r() * 256, size = 1 + r() ** 4 * 38
      const spot = c.createRadialGradient(x, y, 0, x, y, size)
      spot.addColorStop(0, i % 3 ? 'rgba(48,39,24,.42)' : 'rgba(75,101,81,.52)')
      spot.addColorStop(1, 'rgba(50,48,31,0)')
      c.fillStyle = spot
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 280; i++) {
      const x = r() * 256, y = 256 - r() ** 2 * 210
      c.strokeStyle = i % 2 ? 'rgba(252,226,161,.45)' : 'rgba(50,35,15,.5)'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 62, y + r() ** 3 * 24)
      c.stroke()
    }
  })
}

// Origin at the front of the hasp in metres. The shackle passes behind the staple's outer bar.
export function hangPadlock(o: T.Object3D, x: number, y: number, z: number, rust: T.Material, dark: T.Material, seed: number) {
  const staple = new T.Group()
  staple.position.set(x, y, z)
  o.add(staple)
  wire(staple, [
    [0, .009, .0002], [0, .009, .008], [0, .007, .014], [0, 0, .016],
    [0, -.007, .014], [0, -.009, .008], [0, -.009, .0002]
  ], .003, rust)

  const lock = new T.Group()
  lock.position.set(0, .0025, .008)
  lock.rotation.z = -.085
  staple.add(lock)
  const steel = new T.MeshStandardMaterial({ color: '#aaa69a', roughness: .33, metalness: .69 })
  wire(lock, [
    [-.011, -.026, .005], [-.011, -.022, .005], [-.011, -.011, .002], [-.008, -.0036, .0006], [0, 0, 0],
    [.008, -.0036, .0006], [.011, -.011, .002], [.011, -.022, .005], [.011, -.026, .005]
  ], .0032, steel)
  const collar = new T.CylinderGeometry(.0049, .0049, .0019, 16)
  for (const side of [-.011, .011]) {
    const socket = new T.Mesh(collar, rust)
    socket.position.set(side, -.02705, .005)
    lock.add(socket)
  }

  const map = wornBrass(seed)
  const brass = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .16, roughness: .45, metalness: .51 })
  const body = new T.Mesh(new RoundedBoxGeometry(.041, .033, .021, 3, .005), brass)
  body.position.set(0, -.0446, .005)
  lock.add(body)

  // A dark recess behind the stepped opening in the plug.
  const plug = new T.Shape()
  plug.absarc(0, 0, .006, 0, 2 * Math.PI, false)
  const slot = new T.Path()
  slot.moveTo(-.001, .004)
  slot.lineTo(.0009, .004)
  slot.lineTo(.0009, .0008)
  slot.lineTo(.0016, .0008)
  slot.lineTo(.0016, -.004)
  slot.lineTo(-.0004, -.004)
  slot.lineTo(-.0004, -.0006)
  slot.lineTo(-.001, -.0006)
  slot.closePath()
  plug.holes.push(slot)
  const recess = new T.Mesh(new T.CylinderGeometry(.0067, .0067, .0006, 24), dark)
  recess.rotation.x = Math.PI / 2
  recess.position.set(0, -.047, .0159)
  lock.add(recess)
  const face = new T.ExtrudeGeometry(plug, { depth: .0008, bevelThickness: .00015, bevelSize: .00015, bevelSegments: 2 })
  const cylinder = new T.Mesh(face, steel)
  cylinder.position.set(0, -.047, .0165)
  lock.add(cylinder)
}
