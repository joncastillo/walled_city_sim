import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire } from '../../../../engine/objects'

// The hook pole, stood on the floor and leaning on the face of the far channel, at x = `face`.
export function poleHook(g: T.Group, face: number, to: number, floor: number, iron: T.Material) {
  const radius = .0095
  const foot = new T.Vector3(face - .11, floor + .004, to - .075), rest = new T.Vector3(face - radius - .0004, floor + 1.43, to - .034)
  rod(g, foot.toArray(), rest.toArray(), radius, iron, 12)
  const { x, y, z } = rest
  wire(g, [[x, y - .004, z], [x - .003, y + .08, z], [x - .032, y + .112, z], [x - .058, y + .078, z]], radius * .8, '#55524a')
  // A wooden grip worn smooth, between two iron ferrules.
  const along = rest.clone().sub(foot).normalize(), up = new T.Vector3(0, 1, 0)
  const grip = new T.Mesh(new RoundedBoxGeometry(.03, .24, .03, 3, .013), new T.MeshStandardMaterial({ color: '#6e4526', roughness: .5 }))
  grip.position.copy(foot).addScaledVector(along, .42)
  grip.quaternion.setFromUnitVectors(up, along)
  g.add(grip)
  for (const d of [.296, .544]) rod(g, foot.clone().addScaledVector(along, d - .009).toArray(), foot.clone().addScaledVector(along, d + .009).toArray(), .0135, iron, 12)
}

// What collects along the line where the rail comes down: the socket its bolt drops into and grit,
// thickest in the two corners.
export function floorSoil(g: T.Group, face: number, from: number, to: number, floor: number, r: () => number, iron: T.Material, rust: T.Material) {
  const mid = (from + to) / 2
  const plate = new T.Shape()
  plate.moveTo(-.025, -.035).lineTo(.025, -.035).lineTo(.025, .035).lineTo(-.025, .035).closePath()
  const socket = new T.Path()
  socket.moveTo(-.006, -.014).lineTo(-.006, .014).lineTo(.006, .014).lineTo(.006, -.014).closePath()
  plate.holes.push(socket)
  const keeper = new T.Mesh(new T.ExtrudeGeometry(plate, {
    depth: .0024, bevelSize: .0004, bevelThickness: .0004, bevelSegments: 2,
  }).rotateX(-Math.PI / 2), iron)
  keeper.position.set(face, floor + .0021, mid)
  g.add(keeper)
  box(g, [face, floor + .0018, mid], [.011, .0004, .027], '#0e0c09')
  const settled: { x: number, z: number, radius: number }[] = []
  const stone = new T.MeshStandardMaterial({ color: '#4c463b', roughness: .95 })
  const paper = new T.MeshStandardMaterial({ color: '#a79c7e', roughness: .9 })
  const chip = new T.DodecahedronGeometry(1, 0)
  for (let i = 0; i < 110; i++) {
    // Most of it has been swept or kicked into the corners, clear of the channel shoes.
    const near = r() ** 2.4 * (to - from - .14) / 2
    const z = i % 2 ? from + .052 + near : to - .052 - near
    const size = .0016 + r() ** 3 * .006, flat = .35 + r() * .3
    const bit = new T.Mesh(chip, i % 13 === 0 ? paper : i % 5 === 0 ? rust : stone)
    bit.scale.set(size * (1 + r()), size * flat, size)
    bit.rotation.y = r() * 6.3
    // The solid's lowest points are .93 of its radius down, so this rests it on the floor.
    bit.position.set(face + (r() - .5) * (.025 + .06 * r()), floor + size * flat * .94 + .0002, z)
    const radius = bit.scale.x
    if (Math.abs(z - mid) < .036 + radius) continue
    if (Math.min(z - from, to - z) < .045 + radius) continue
    if (settled.some(p => Math.hypot(p.x - bit.position.x, p.z - z) <= p.radius + radius)) continue
    settled.push({ x: bit.position.x, z, radius })
    g.add(bit)
  }
}
