import * as T from 'three'
import { random } from '../../../../engine/objects'
import { sail } from './pinwheel-sail'
import { canvasMap } from '../../../materials/canvas-map'

// Paper pinwheels on split bamboo, each tied by its own thread to a rail. The group's origin is the axis of the
// rail, which runs along X; the wheels face +Z. Safe to batch.

// Each sheet is printed one colour on the face and another on the back, so the folded corners show the second.
const sheets: [string, string][] = [['#bd2a35', '#e6bd38'], ['#2b6c9e', '#e4dbc4'], ['#d99a22', '#2f7c55'], ['#c4497c', '#4c98a8']]
let looks: ReturnType<typeof makeLooks> | undefined

function makeLooks() {
  // One picture holds all eight sides. A tile covers one quarter of a sheet: half a side across, a whole side down.
  const paper = canvasMap(1024, 1024, c => {
    const r = random(911)
    sheets.forEach((tones, i) => tones.forEach((tone, side) => {
      c.save()
      c.translate(i * 256, side * 512)
      c.beginPath(); c.rect(0, 0, 256, 512); c.clip()
      c.fillStyle = tone
      c.fillRect(0, 0, 256, 512)
      // Uneven dye and paper fibre.
      for (let k = 0; k < 90; k++) {
        c.fillStyle = r() < .5 ? '#ffffff0a' : '#2a160a0a'
        c.beginPath(); c.arc(r() * 256, r() * 512, 8 + r() * 34, 0, 7); c.fill()
      }
      for (let k = 0; k < 1100; k++) {
        c.strokeStyle = r() < .5 ? '#ffffff2c' : '#3a241424'
        c.lineWidth = .7 + r()
        const x = r() * 256, y = r() * 512, a = r() * 6.3, n = 2 + r() * 7
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * n, y + Math.sin(a) * n); c.stroke()
      }
      // Cheap print, a little out of register: blossoms on the face, pin stripes on the back.
      if (side === 0) {
        for (let row = 0; row < 8; row++) for (let col = 0; col < 3; col++) {
          const x = 40 + col * 94 + (row % 2) * 47 + r() * 6, y = 30 + row * 66 + r() * 6, turn = r()
          c.fillStyle = '#f6e9c8b8'
          for (let p = 0; p < 5; p++) {
            const a = turn + p * Math.PI * .4
            c.beginPath(); c.ellipse(x + Math.cos(a) * 11, y + Math.sin(a) * 11, 10, 6.5, a, 0, 7); c.fill()
          }
          c.fillStyle = '#d8a02acc'
          c.beginPath(); c.arc(x + 2, y + 1, 5, 0, 7); c.fill()
        }
      } else {
        c.fillStyle = '#ffffff30'
        for (let y = -256; y < 512; y += 38) {
          c.beginPath(); c.moveTo(0, y); c.lineTo(256, y + 150); c.lineTo(256, y + 159); c.lineTo(0, y + 9); c.fill()
        }
      }
      // Light has taken the colour out of the outer edge.
      const fade = c.createLinearGradient(120, 0, 256, 0)
      fade.addColorStop(0, '#efe2bc00'); fade.addColorStop(1, '#efe2bc3c')
      c.fillStyle = fade
      c.fillRect(120, 0, 136, 512)
      // The pale cut edge, the two diagonal cuts and creases from folding and handling.
      c.strokeStyle = '#f4ead090'; c.lineWidth = 3
      c.beginPath(); c.moveTo(0, 256); c.lineTo(254.5, 1); c.lineTo(254.5, 511); c.lineTo(0, 256); c.stroke()
      for (let k = 0; k < 7; k++) {
        const x = 40 + r() * 190, y = 90 + r() * 330, dx = (r() - .5) * 90, dy = (r() - .5) * 90
        for (const [offset, shade] of [[0, '#28140828'], [2.5, '#fff6e030']] as const) {
          c.strokeStyle = shade; c.lineWidth = 1.6
          c.beginPath(); c.moveTo(x, y + offset); c.lineTo(x + dx, y + dy + offset); c.stroke()
        }
      }
      for (let k = 0; k < 45; k++) {
        c.fillStyle = '#4a301a50'
        c.beginPath(); c.arc(r() * 256, r() * 512, .6 + r() * 2.2, 0, 7); c.fill()
      }
      // The inside of the roll sees less light. The washer shades the folded corner.
      const shade = side === 0
        ? c.createRadialGradient(145, 254, 10, 145, 254, 146)
        : c.createRadialGradient(256, 0, 18, 256, 0, 75)
      shade.addColorStop(0, '#28170870')
      shade.addColorStop(1, '#28170800')
      c.fillStyle = shade
      c.fillRect(0, 0, 256, 512)
      c.restore()
    }))
  }, false, 1024)
  const cane = canvasMap(64, 512, c => {
    const r = random(233)
    c.fillStyle = '#b8995c'
    c.fillRect(0, 0, 64, 512)
    for (let i = 0; i < 160; i++) {
      c.fillStyle = r() < .55 ? '#6e522850' : '#e8d39a50'
      c.fillRect(r() * 64, r() * 512 - 60, .6 + r() * 1.8, 30 + r() * 200)
    }
    for (const y of [120, 390]) {
      c.fillStyle = '#6a4a22a0'; c.fillRect(0, y, 64, 5)
      c.fillStyle = '#e6d09890'; c.fillRect(0, y + 5, 64, 4)
    }
    // Darkened where hands have held it.
    const grip = c.createLinearGradient(0, 330, 0, 512)
    grip.addColorStop(0, '#3c280e00'); grip.addColorStop(1, '#3c280e58')
    c.fillStyle = grip
    c.fillRect(0, 330, 64, 182)
  })
  return {
    paper: new T.MeshStandardMaterial({ map: paper, roughness: .64, envMapIntensity: .45 }),
    cane: new T.MeshStandardMaterial({ map: cane, roughness: .5, envMapIntensity: .4 }),
    thread: new T.MeshStandardMaterial({ color: '#b9aa84', roughness: .85 }),
    wire: new T.MeshStandardMaterial({ color: '#8f8a7e', roughness: .34, metalness: .8 }),
    bead: new T.MeshStandardMaterial({ color: '#d2a624', roughness: .28, envMapIntensity: .6 })
  }
}

export function pinwheels(count = 4, rail = .008) {
  const g = new T.Group(), r = random(419)
  const { paper, cane, thread, wire, bead } = looks ??= makeLooks()
  const up = new T.Vector3(0, 1, 0)
  function add(parent: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  function line(parent: T.Object3D, from: T.Vector3, to: T.Vector3, radius: number, material: T.Material) {
    const run = to.clone().sub(from)
    const mesh = add(parent, new T.CylinderGeometry(radius, radius, run.length(), 5, 1, true), material)
    mesh.position.copy(from).addScaledVector(run, .5)
    mesh.quaternion.setFromUnitVectors(up, run.normalize())
  }
  // A turn of thread or wire in the plane across the given axis.
  function loop(parent: T.Object3D, at: T.Vector3, radius: number, gauge: number, axis: 'x' | 'y' | 'z', material: T.Material) {
    const mesh = add(parent, new T.TorusGeometry(radius, gauge, 5, 16), material, at.x, at.y, at.z)
    if (axis === 'x') mesh.rotation.y = Math.PI / 2
    if (axis === 'y') mesh.rotation.x = Math.PI / 2
    return mesh
  }
  const pinAt = .024, stand = .012
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * .122, y = -.12 - (i % 2) * .095
    const top = new T.Vector3(x, y + .06, 0), foot = new T.Vector3(x + (r() - .5) * .022, y - .17, -.002)
    // The thread goes round the rail, drops to the cane and is wound on below its tip.
    loop(g, new T.Vector3(x, -.0003, 0), rail + .0012, .0009, 'x', thread)
    const tie = top.clone().lerp(foot, .006 / (top.y - foot.y))
    line(g, new T.Vector3(x, -rail - .0024, 0), tie.clone().add(new T.Vector3(0, .0008, -.0036)), .00075, thread)
    for (const drop of [.006, .0085]) {
      const centre = top.clone().lerp(foot, drop / (top.y - foot.y))
      loop(g, centre, .00365, .0008, 'y', thread).scale.y = .8
    }
    // A split cane: flattened, thicker at the foot and swollen at its joints.
    const length = top.distanceTo(foot)
    const stick = new T.CylinderGeometry(.0027, .0036, length, 8, 16)
    const at = stick.attributes.position
    for (let v = 0; v < at.count; v++) {
      const joint = Math.abs(at.getY(v) / length + .26) < .035 ? 1.18 : 1
      at.setXYZ(v, at.getX(v) * joint, at.getY(v), at.getZ(v) * joint * .68)
    }
    stick.computeVertexNormals()
    const handle = add(g, stick, cane)
    handle.position.copy(top).lerp(foot, .5)
    handle.quaternion.setFromUnitVectors(up, top.clone().sub(foot).normalize())
    // Where the cane passes the hub.
    const hub = foot.clone().lerp(top, (y - foot.y) / (top.y - foot.y))
    // The pin runs through the cane, a spacer bead, all the sail tips, a card washer and a bead.
    const wheel = new T.Group()
    wheel.position.set(hub.x, y, stand)
    wheel.rotation.z = r() * Math.PI / 2
    for (let k = 0; k < 4; k++) {
      const piece = add(wheel, sail(i % sheets.length, pinAt, 71 + i * 13 + k, i === 2 && k === 1, i === 3 && k === 2), paper)
      piece.rotation.z = k * Math.PI / 2
    }
    g.add(wheel)
    // Only the exposed length of wire between the two stops is visible.
    const back = -.00032, face = pinAt + .00032
    line(wheel, new T.Vector3(0, 0, back), new T.Vector3(0, 0, face), .0007, wire)
    loop(g, new T.Vector3(hub.x, y + .0017, -.00325), .0017, .0006, 'z', wire)
    const base = .0016 - stand
    const spacer = add(wheel, new T.CylinderGeometry(.0032, .0032, back - base, 12), bead, 0, 0, (back + base) / 2)
    spacer.rotation.x = Math.PI / 2
    const washer = add(wheel, new T.CylinderGeometry(.0062, .0062, .001, 20), thread, 0, 0, face + .0005)
    washer.rotation.x = Math.PI / 2
    add(wheel, new T.SphereGeometry(.0043, 16, 10), bead, 0, 0, face + .00446).scale.z = .8
    loop(wheel, new T.Vector3(0, .0016, face + .00853), .0016, .0006, 'z', wire)
  }
  return g
}
