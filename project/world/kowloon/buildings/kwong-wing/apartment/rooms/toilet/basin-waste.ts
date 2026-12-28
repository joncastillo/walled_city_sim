import * as T from 'three'
import { metal } from '../../../../../../../components/household/fittings'

// Dimensions in mm about the rim datum. The coupling stops just above
// the pipe and the flange turns down into the open porcelain seat.
export function basinWaste(g: T.Group, x: number, y: number, z: number) {
  const plated = metal('#918976')
  function place(name: string, geometry: T.BufferGeometry, material: T.Material) {
    geometry.scale(.001, .001, .001)
    const mesh = new T.Mesh(geometry, material)
    mesh.name = name
    mesh.position.set(x, y, z)
    g.add(mesh)
  }
  function turn(name: string, section: number[][], material: T.Material) {
    const points = section.map(([r, h]) => new T.Vector2(r, h))
    place(name, new T.LatheGeometry(points, 48), material)
  }

  turn('Waste coupling', [
    [14, -148.9], [21, -148.9], [23, -147], [23, -141], [21, -139],
    [21, -125], [24, -123], [24, -118], [23, -117], [18.2, -117],
    [18.2, -108], [25, -107.9], [25.5, -107.5], [25, -106.6],
    [23, -106.2], [20, -106.5], [18, -107.6], [16.8, -109], [16.8, -112],
  ], plated)
  turn('Waste throat', [
    [16.8, -112], [15.3, -112], [14, -117], [14, -148.9], [0, -148.9],
  ], new T.MeshPhongMaterial({ color: '#28241c', specular: '#161410' }))

  const plate = new T.Shape()
  plate.absarc(0, 0, 16.3, 0, Math.PI * 2, false)
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    const slot = new T.Path()
    slot.absellipse(10.7 * Math.cos(a), 10.7 * Math.sin(a), 4.1, 2.5, 0, Math.PI * 2, true, a)
    plate.holes.push(slot)
  }
  const strainer = new T.ExtrudeGeometry(plate, {
    depth: 1.2, curveSegments: 8, bevelSegments: 1, bevelSize: .3, bevelThickness: .25,
  })
  const uv = strainer.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + uv.getX(i) / 34, .5 + uv.getY(i) / 34)
  strainer.rotateX(-Math.PI / 2)
  strainer.translate(0, -111.7, 0)
  place('Perforated waste strainer', strainer, metal('#746e60'))
  turn('Strainer screw', [
    [4, -110.15], [4, -109.6], [3.5, -109], [2, -108.7], [0, -108.6],
  ], plated)
}
