import * as T from 'three'
import { box, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// What lies in the chest: ribs, wings and brisket frozen in knotted plastic bags, and the frost crusted
// on the liner above them. In the freezer's own frame, front toward +Z.

function meat(ground: string, fat: string, seed: number) {
  const r = random(seed)
  const map = canvasMap(128, 128, c => {
    c.fillStyle = ground
    c.fillRect(0, 0, 128, 128)
    c.lineCap = 'round'
    // Streaks of fat, then a bloom of frost.
    for (let i = 0; i < 38; i++) {
      c.strokeStyle = fat; c.lineWidth = 1 + r() * r() * 7; c.globalAlpha = .35 + r() * .5
      const x = r() * 128, y = r() * 128
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + r() * 30 - 8, y + r() * 16 - 8, x + 18 + r() * 34, y + r() * 14 - 7); c.stroke()
    }
    c.fillStyle = '#eef4f6'
    for (let i = 0; i < 700; i++) { c.globalAlpha = .08 + r() * .35; c.fillRect(r() * 128, r() * 128, 1 + r() * 2, 1 + r() * 2) }
    c.globalAlpha = 1
  })
  return new T.MeshStandardMaterial({ map, roughness: .42, envMapIntensity: .4, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .09 })
}

// A lumpy solid: a sphere squared off a little and dented, so no two bags match.
function lump(size: [number, number, number], random: () => number, dent = .16) {
  const geometry = new T.SphereGeometry(.5, 14, 10), at = geometry.attributes.position
  const phase = [random() * 6, random() * 6, random() * 6]
  for (let i = 0; i < at.count; i++) {
    const p = [at.getX(i), at.getY(i), at.getZ(i)].map(v => Math.sign(v) * Math.abs(v * 2) ** .7 / 2)
    const k = 1 + dent * Math.sin(p[0] * 9 + phase[0]) * Math.sin(p[2] * 11 + phase[1]) + dent * .6 * Math.sin((p[0] + p[1]) * 17 + phase[2])
    at.setXYZ(i, p[0] * size[0] * k, p[1] * size[1] * k, p[2] * size[2] * k)
  }
  geometry.computeVertexNormals()
  return geometry
}

export function frozenCuts(g: T.Group) {
  const r = random(8813)
  const ribs = meat('#a4474a', '#e6cdbd', 31), wings = meat('#d3a58c', '#eeddc4', 47), brisket = meat('#73262a', '#d9b8a4', 59)
  const bone = new T.MeshStandardMaterial({ color: '#d8cbb0', roughness: .5 })
  const film = new T.MeshStandardMaterial({ color: '#cfe0e4', roughness: .16, metalness: 0, envMapIntensity: .9, transparent: true, opacity: .16, depthWrite: false })
  // The liner floor, and two tiers of bags piled on it.
  box(g, [0, .715, 0], [.682, .009, .498], '#c9d2d0')
  for (let i = 0; i < 17; i++) {
    const upper = i >= 11
    const bag = new T.Group()
    bag.rotation.y = (r() - .5) * .48
    const kind = (i * 7 + 3) % 3
    if (kind === 0) {
      // A rack of ribs, the bone ends showing along one side.
      for (let k = 0; k < 4; k++) {
        const strip = new T.Mesh(lump([.034, .044, .116], r, .1), ribs)
        strip.position.x = -.045 + k * .03
        const end = new T.Mesh(new T.CylinderGeometry(.006, .0075, .018, 8), bone)
        end.rotation.x = Math.PI / 2
        end.position.set(strip.position.x, .006, .062)
        bag.add(strip, end)
      }
    } else if (kind === 1) {
      for (let k = 0; k < 6; k++) {
        const wing = new T.Mesh(new T.CapsuleGeometry(.016 + r() * .006, .042, 4, 8), wings)
        wing.position.set(-.035 + (k % 3) * .035, k < 3 ? -.012 : .01, -.022 + Math.floor(k / 3) * .044)
        wing.rotation.set(Math.PI / 2, 0, (r() - .5) * 1.6)
        bag.add(wing)
      }
    } else bag.add(new T.Mesh(lump([.14, .062, .11], r), brisket))
    const skin = new T.Mesh(lump([.156, .074, .132], r, .1), film)
    bag.add(skin)
    // The twisted neck of the bag, tied off.
    const neck = new T.Mesh(new T.ConeGeometry(.016, .036, 7, 1, true), film)
    neck.position.set(.087, .004, 0)
    neck.rotation.z = Math.PI / 2
    const tie = new T.Mesh(new T.TorusGeometry(.005, .0018, 5, 10), bone)
    tie.position.set(.072, .004, 0)
    tie.rotation.y = Math.PI / 2
    bag.add(neck, tie)
    // Fit the turned parcels including their ties. The last lower row has only three.
    const slot = upper ? i - 11 : i
    const columns = upper || i >= 8 ? 3 : 4
    const row = upper ? Math.floor(slot / 3) : Math.floor(slot / 4)
    const column = !upper && i >= 8 ? i - 8 : slot % columns
    const pitch = .624 / columns
    const bounds = new T.Box3().setFromObject(bag, true)
    const size = bounds.getSize(new T.Vector3())
    const centre = bounds.getCenter(new T.Vector3())
    const scale = Math.min((pitch - .004) / size.x, (upper ? .198 : .143) / size.z, 1)
    bag.scale.set(scale, .075 / size.y, scale)
    bag.position.set(
      (column - (columns - 1) / 2) * pitch - centre.x * scale,
      (upper ? .7955 : .72) - bounds.min.y * bag.scale.y,
      (upper ? (row - .5) * .205 : (row - 1) * .149) - centre.z * scale,
    )
    g.add(bag)
  }

  // A crust of frost along the four walls of the liner, thickest under the lid.
  const frost = new T.MeshStandardMaterial({ color: '#dfeaee', roughness: .85, emissive: '#232d32' })
  for (const [long, side] of [[true, -1], [true, 1], [false, -1], [false, 1]] as const) {
    const length = long ? .682 : .448
    const strip = new T.BoxGeometry(long ? length : .014, .052, long ? .014 : length, long ? 48 : 2, 3, long ? 2 : 36)
    const at = strip.attributes.position
    for (let i = 0; i < at.count; i++) {
      const s = long ? at.getX(i) : at.getZ(i), low = at.getY(i) < -.02
      const wave = Math.sin(s * 61 + side) * Math.sin(s * 137 + 2), fine = Math.sin(s * 311 + at.getY(i) * 190)
      if (low) at.setY(i, at.getY(i) + wave * .016 + fine * .004)
      const bulge = (wave * .003 + fine * .002) * -side
      if (long) at.setZ(i, at.getZ(i) + bulge); else at.setX(i, at.getX(i) + bulge)
    }
    strip.computeVertexNormals()
    const crust = new T.Mesh(strip, frost)
    crust.position.set(long ? 0 : side * .329, .849, long ? side * .237 : 0)
    g.add(crust)
  }
}
