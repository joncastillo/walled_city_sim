import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../../../../../engine/objects'
import { canvasMap } from '../../../../../../../materials/canvas-map'
import { lightGraphics } from '../../../../../../../../engine/quality'

// Inferred fittings for 1B. Keep the shared top loader's centres and wording.
const centres = [-.171, 0, .171]
const step = 1.4 * Math.PI / 12

function scalePlate() {
  // Draw in millimetres, with the spindle 8 mm above the plate centre.
  const map = canvasMap(956, 220, c => {
    const rand = random(381)
    c.scale(2, 2)
    c.fillStyle = '#243936'
    c.fillRect(0, 0, 478, 110)
    c.font = 'bold 12px sans-serif'
    c.textAlign = 'center'
    for (const [i, x] of centres.entries()) {
      c.save()
      c.translate(239 + x * 1000, 47)
      c.fillStyle = '#e3dabe'
      c.fillText(['WASH', 'RINSE', 'SPIN'][i], 0, 53)
      // Fine arcs left by fingers turning the knob, strongest at the top.
      for (let j = 0; j < 50; j++) {
        const a = -3 + rand() * 2.5
        c.beginPath()
        c.arc(0, 0, 30 + rand() * 14, a, a + rand() * .8)
        c.strokeStyle = 'rgba(225,211,177,.07)'
        c.lineWidth = .25 + rand()
        c.stroke()
      }
      c.rotate(-6 * step)
      for (let j = 0; j <= 12; j++) {
        if (j % 3 === 0) c.fillRect(-1.2, -43, 2.4, 8)
        else c.fillRect(-.6, -39, 1.2, 4)
        c.rotate(step)
      }
      c.restore()
    }
  })
  const geo = new RoundedBoxGeometry(.478, .11, .005, 1, .002)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, .5 + position.getX(i) / .478, .5 + position.getY(i) / .11)
  return new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: .44 }))
}

function selector() {
  // One moulding, from the flared skirt through the fluted grip to the flat face.
  const profile = [
    [0, 0], [31, 0], [32, 1], [32, 3], [31, 4], [27, 5],
    [26, 7], [26, 27], [25, 29], [23, 31], [20, 32], [0, 32],
  ].map(([r, h]) => new T.Vector2(r / 1000, h / 1000))
  const segments = lightGraphics ? 32 : 64
  const geo = new T.LatheGeometry(profile, segments)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const row = i % profile.length
    if ((row === 6 || row === 7) && Math.floor(i / profile.length) % 2)
      p.setXYZ(i, p.getX(i) * .953, p.getY(i), p.getZ(i) * .953)
  }
  geo.computeVertexNormals()
  return geo.rotateX(Math.PI / 2)
}

export function washerControls(machine: T.Object3D) {
  // Leave a changed shared model intact if the panel or its hardware moves.
  const fittings = machine.children.filter((m): m is T.Mesh =>
    m instanceof T.Mesh && m.position.y === .927 && centres.includes(m.position.x) &&
    (m.geometry.parameters.radiusTop === .031 || m.geometry.parameters.width === .006))
  const plate = machine.children.find(m => m instanceof T.Mesh && m.position.y === .919 && m.geometry.parameters.width === .492)
  if (!plate || fittings.length !== 6) return
  machine.remove(plate, ...fittings)
  const panel = scalePlate()
  panel.position.set(0, .919, -.145)
  machine.add(panel)
  const knob = selector()
  const ivory = new T.MeshStandardMaterial({ color: '#ded5b6', roughness: .34 })
  const mark = new RoundedBoxGeometry(.003, .014, .0014, 1, .0006)
  const dark = new T.MeshStandardMaterial({ color: '#353d36', roughness: .56 })
  for (const [i, x] of centres.entries()) {
    const dial = new T.Mesh(knob, ivory)
    dial.position.set(x, .927, -.142)
    dial.rotation.z = [2, 0, -3][i] * step
    const pointer = new T.Mesh(mark, dark)
    pointer.position.set(0, .012, .033)
    dial.add(pointer)
    machine.add(dial)
  }
}
