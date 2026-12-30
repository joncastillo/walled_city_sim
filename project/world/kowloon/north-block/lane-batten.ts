import * as T from 'three'
import { random } from '../../../../engine/objects'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'

// The tube ends darken unevenly under the ferrules. Keep the shading when the starter cuts out.
function phosphor() {
  return canvasMap(64, 512, c => {
    const ends = c.createLinearGradient(0, 0, 0, 512)
    for (const [at, colour] of [
      [0, '#584e42'], [.018, '#aca497'], [.055, '#f6f5ed'], [.12, '#ffffff'],
      [.92, '#ffffff'], [.959, '#ebe9dc'], [.978, '#999083'], [1, '#584e42'],
    ] as const) ends.addColorStop(at, colour)
    c.fillStyle = ends
    c.fillRect(0, 0, 64, 512)
    for (let i = 0; i < 64; i++) {
      const top = (1 - Math.sin((i + .5) * Math.PI / 32)) / 2
      c.fillStyle = `rgba(62,50,35,${.32 * top ** 2 + .12 * (1 - top) ** 5})`
      c.fillRect(i, 0, 1, 512)
    }
  })
}

function enamel() {
  const map = canvasMap(512, 64, c => {
    c.fillStyle = '#b6b299'
    c.fillRect(0, 0, 512, 64)
    const sample = random(714)
    for (let i = 0; i < 1900; i++) {
      const x = sample() * 512, y = sample() * 64
      c.fillStyle = y < 4 || y > 59 ? 'rgba(97,49,22,.6)' : 'rgba(51,42,30,.14)'
      c.fillRect(x, y, 1 + sample() * 5, 1 + sample())
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .68, metalness: .19 })
}

// Provisional dimensions in metres. Local +Z faces the lane. The origin is on the wall at tube height.
export function laneBatten(parent: T.Object3D, contact: T.Vector3, yaw: number, colour: string) {
  const frame = new T.Group()
  frame.position.copy(contact)
  frame.rotation.y = yaw
  parent.add(frame)
  const axis = .154
  const map = phosphor()
  const tube = new T.MeshStandardMaterial({
    color: '#393d39', map, roughness: .29, emissive: colour, emissiveMap: map,
  })
  const glass = new T.CylinderGeometry(.018, .018, .58, 20, 1, true)
  glass.rotateZ(-Math.PI / 2).translate(0, 0, axis)
  frame.add(new T.Mesh(glass, tube))

  const iron = new T.MeshStandardMaterial({ color: '#514639', metalness: .55, roughness: .72 })
  const alloy = new T.MeshStandardMaterial({ color: '#aaa699', metalness: .68, roughness: .38 })
  const socket = new T.MeshStandardMaterial({ color: '#d8cba7', roughness: .51 })
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  function add(material: T.Material, geometry: T.BufferGeometry, x: number, y: number, z: number) {
    if (!parts.has(material)) parts.set(material, [])
    parts.get(material)!.push(geometry.translate(x, y, z))
  }

  // Folded channel, open underneath. Its rear edge is at z = .118.
  const paint = enamel()
  add(paint, new T.BoxGeometry(.68, .016, .072), 0, .043, axis)
  for (const side of [-1, 1]) {
    add(paint, new T.BoxGeometry(.68, .012, .003), 0, .0285, axis + side * .0345)
    const ferrule = new T.CylinderGeometry(.019, .019, .019, 20).rotateZ(Math.PI / 2)
    add(alloy, ferrule, side * .3, 0, axis)
    // Half-round lampholder with a flat seat under the channel.
    const profile = new T.Shape()
    profile.moveTo(-.025, .034)
    profile.lineTo(-.025, 0)
    profile.absarc(0, 0, .025, Math.PI, Math.PI * 2, false)
    profile.lineTo(.025, .034)
    profile.closePath()
    const holder = new T.ExtrudeGeometry(profile, { depth: .028, bevelEnabled: false, curveSegments: 12 })
    add(socket, holder.rotateY(Math.PI / 2), side * .3245 - .014, 0, axis)

    const x = side * .24
    add(iron, new T.BoxGeometry(.046, .078, .006), x, .043, .005)
    add(iron, new T.BoxGeometry(.016, .012, .108), x, .043, .063)
    for (const y of [.017, .069]) {
      add(alloy, new T.CylinderGeometry(.005, .005, .004, 6).rotateX(Math.PI / 2), x, y, .011)
    }
  }
  for (const [material, pieces] of parts) {
    frame.add(new T.Mesh(mergeGeometries(pieces), material))
  }
  return tube
}
