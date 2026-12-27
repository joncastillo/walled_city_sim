import * as T from 'three'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../../engine/objects'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'

// How the bench meets the damp cement floor and the wall: shade under the shelf and tight under each foot plate,
// shade along the wall behind the top, rust bled into the floor round the feet and creeping up the front legs,
// and dust settled on the lower shelf. Stall frame.

// feet: [x, z] of every foot plate. face: z of the front legs' outer flange.
export function benchFooting(g: T.Group, feet: [number, number][], face: number) {
  const under = contactShadow(2.55, .82, .004)
  under.position.x = 3.4
  under.position.z = -4.97
  g.add(under)
  const bled = bleed(), creep = climb()
  for (const [i, [x, z]] of feet.entries()) {
    const stain = new T.Mesh(new T.PlaneGeometry(.17, .17).rotateX(-Math.PI / 2), bled)
    stain.position.set(x, .0032, z)
    stain.rotation.y = i * 2.3
    g.add(stain)
    const tight = contactShadow(.135, .135, .0046)
    tight.position.x = x
    tight.position.z = z
    g.add(tight)
  }
  for (const [x, z] of feet) if (z > -5) {
    const rust = new T.Mesh(new T.PlaneGeometry(.048, .15), creep)
    rust.position.set(x, .085, face + .0004)
    g.add(rust)
  }
  // Shade where the back of the top runs close to the wall.
  const wall = contactShadow(2.6, .15)
  wall.rotation.x = 0
  wall.position.set(3.4, .8, -5.3243)
  g.add(wall)
  const film = new T.Mesh(new T.PlaneGeometry(2.34, .53).rotateX(-Math.PI / 2), dust())
  film.position.set(3.4, .2556, -5.02)
  g.add(film)
}

const decal = (map: T.Texture, roughness: number) => new T.MeshStandardMaterial({ map, roughness, transparent: true,
  depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })

let bledRust: T.Material | undefined
function bleed() {
  return bledRust ??= decal(canvasMap(128, 128, c => {
    const r = random(4127)
    for (let i = 0; i < 150; i++) {
      // Thickest just past the plate's edge, breaking into specks further out.
      const a = r() * 6.3, d = 20 + r() * r() * 40
      c.fillStyle = `rgba(${i % 3 ? '98,48,18' : '44,26,14'},${.15 + r() * .35})`
      c.beginPath(); c.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1 + r() * 7, 1 + r() * 5, a, 0, 7); c.fill()
    }
  }), .7)
}

let climbed: T.Material | undefined
function climb() {
  return climbed ??= decal(canvasMap(64, 192, c => {
    const r = random(911)
    for (let i = 0; i < 260; i++) {
      // Canvas y 192 is the floor; the flecks thin out upward.
      const up = r() ** 2.2 * 180
      c.fillStyle = `rgba(${i % 4 ? '112,56,22' : '52,28,14'},${.25 + r() * .55})`
      c.beginPath(); c.ellipse(r() * 64, 192 - up, 1 + r() * 6, 1 + r() * 4, 0, 0, 7); c.fill()
    }
  }), .85)
}

let settled: T.Material | undefined
function dust() {
  return settled ??= decal(canvasMap(1024, 232, c => {
    const r = random(1549)
    // Grey fluff heaped toward the back where no sleeve reaches.
    for (let i = 0; i < 2600; i++) {
      const y = r() ** 1.7 * 232
      c.fillStyle = `rgba(160,150,132,${(.08 + r() * .2) * (1 - y / 300)})`
      c.fillRect(r() * 1024, y, 1 + r() * 5, 1 + r() * 3)
    }
    // Snips of wire and solder that fell through from the top.
    for (let i = 0; i < 70; i++) {
      const x = r() * 1024, y = 90 + r() * 135, a = r() * 6.3
      c.strokeStyle = ['#c9ccc4', '#a0602c', '#8a2a1e', '#24486a'][i % 4]
      c.lineWidth = 1.6
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * (3 + r() * 9), y + Math.sin(a) * (3 + r() * 9)); c.stroke()
    }
  }), 1)
}
