import * as T from 'three'
import { rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The tin runs on a pulley: its cord comes down to a wooden toggle by the keeper's hand, and notes stick out of it.
export function moneyPulley(g: T.Group) {
  const x = 3.04, y = 2.5, z = 1.5
  const wheel = new T.Mesh(new T.TorusGeometry(.028, .008, 8, 24), new T.MeshStandardMaterial({ color: '#8a8478', metalness: .7, roughness: .4 }))
  wheel.position.set(x, y - .012, z + .012)
  g.add(wheel)
  rod(g, [x, y - .012, z - .004], [x, y - .012, z + .028], .006, '#4a443a', 8)
  wire(g, [[x, y + .016, z + .012], [x + .06, y - .02, z + .03], [x + .2, y - .42, z + .09], [x + .24, y - .98, z + .12]], .0022, '#c3b48f')
  rod(g, [x + .24, y - 1.04, z + .12], [x + .24, y - .98, z + .12], .011, '#7a5530', 10)
  const notes = ['#7a9a6a', '#b0704a', '#8a86a8'].map((tone, i) => new T.MeshLambertMaterial({ side: T.DoubleSide, emissive: '#1a1a12', map: canvasMap(128, 64, c => {
    c.fillStyle = '#d8d0b4'; c.fillRect(0, 0, 128, 64)
    c.fillStyle = tone; c.fillRect(5, 5, 118, 54)
    c.fillStyle = '#e4dcc0'; c.beginPath(); c.arc(34, 32, 18, 0, 7); c.fill()
    c.font = 'bold 30px serif'; c.fillText(['\u62fe', '\u4f0d', '\u58f9'][i], 76, 42)
  }) }))
  for (const [i, material] of notes.entries()) {
    const note = new T.Mesh(new T.PlaneGeometry(.075, .038, 4, 1), material), p = note.geometry.attributes.position
    for (let v = 0; v < p.count; v++) p.setZ(v, Math.sin(p.getX(v) * 40 + i) * .006)
    note.position.set(x - .025 + i * .026, y - .357, z - .02 + i * .018)
    note.rotation.set(0, i * .6 - .5, Math.PI / 2 - .2 + i * .22)
    g.add(note)
  }
}
