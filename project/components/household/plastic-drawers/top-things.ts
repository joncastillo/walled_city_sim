// What collects on top of a chest of drawers: a crocheted runner, a framed studio photograph, a jar of face
// cream, a tin of hair oil and a comb. Origin at the middle of the top, fronts to +z. All inferred.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { printed, solid, worn } from '../cloth/print'

// The runner lies on the top, rides over the raised front lip and hangs a short scalloped hem. Each row is
// [z, height]; the top of the chest is at height zero and its lip stands .01 above that.
const lie = [[-.178, .0025], [-.09, .003], [0, .0025], [.09, .0032], [.172, .0025], [.183, .0128], [.197, .0128], [.201, .005], [.204, -.028]]

function runner() {
  const cloth = new T.PlaneGeometry(.3, 1, 12, lie.length - 1)
  const at = cloth.attributes.position, uv = cloth.attributes.uv
  const run = lie.reduce((sums, [z, y], i) => i ? [...sums, sums[i - 1] + Math.hypot(z - lie[i - 1][0], y - lie[i - 1][1])] : sums, [0])
  for (let i = 0; i < at.count; i++) {
    const row = Math.floor(i / 13), x = at.getX(i), [z, y] = lie[row]
    const scallop = row === lie.length - 1 ? .007 * Math.abs(Math.sin(x * 63)) : 0
    at.setXYZ(i, x, y - scallop, z)
    uv.setY(i, 1 - run[row] / run[run.length - 1])
  }
  cloth.computeVertexNormals()
  return cloth
}

export function drawerTop() {
  const g = new T.Group()
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  const lace = printed('lace-runner', 256, 192, (c, r) => {
    c.clearRect(0, 0, 256, 192)
    c.strokeStyle = '#e4dcc4'; c.lineWidth = 2.2
    for (let x = 8; x < 256; x += 16) for (let y = 8; y < 192; y += 16) {
      c.beginPath(); c.arc(x, y, 7, 0, 7); c.stroke()
      c.beginPath(); c.moveTo(x - 8, y - 8); c.lineTo(x + 8, y + 8); c.moveTo(x + 8, y - 8); c.lineTo(x - 8, y + 8); c.stroke()
    }
    c.fillStyle = 'rgba(140,108,60,.25)'
    for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(r() * 256, r() * 192, 6 + r() * 20, 0, 7); c.fill() }
  }, .95)
  lace.alphaTest = .35
  add(runner(), lace, 0, 0, 0)

  const frame = new T.Group()
  frame.position.set(-.085, .004, -.06)
  frame.rotation.set(-.14, .2, 0)
  g.add(frame)
  const wood = solid('#6a4524', .4)
  for (const [w, h, x, y] of [[.13, .014, 0, .007], [.13, .014, 0, .163], [.014, .17, -.058, .085], [.014, .17, .058, .085]]) {
    const rail = new T.Mesh(new RoundedBoxGeometry(w, h, .018, 2, .005), wood)
    rail.position.set(x, y, 0)
    frame.add(rail)
  }
  const portrait = printed('studio-portrait', 128, 192, (c, r) => {
    const back = c.createLinearGradient(0, 0, 0, 192)
    back.addColorStop(0, '#b9b09a'); back.addColorStop(1, '#8f8570')
    c.fillStyle = back; c.fillRect(0, 0, 128, 192)
    // A couple and their small child, as a studio would pose them.
    for (const [x, y, s, coat] of [[44, 70, 1, '#3c3a36'], [86, 80, .92, '#6f675a'], [66, 122, .66, '#d8d0bc']] as const) {
      c.fillStyle = coat; c.beginPath(); c.ellipse(x, y + 62 * s, 30 * s, 48 * s, 0, 0, 7); c.fill()
      c.fillStyle = '#c4a98a'; c.beginPath(); c.ellipse(x, y, 13 * s, 17 * s, 0, 0, 7); c.fill()
      c.fillStyle = '#231e1a'; c.beginPath(); c.ellipse(x, y - 9 * s, 15 * s, 11 * s, 0, Math.PI * .9, Math.PI * 2.1); c.fill()
      c.fillRect(x - 6 * s, y - 2 * s, 3 * s, 2 * s); c.fillRect(x + 3 * s, y - 2 * s, 3 * s, 2 * s)
      c.fillStyle = 'rgba(110,60,50,.6)'; c.fillRect(x - 4 * s, y + 8 * s, 8 * s, 2 * s)
    }
    c.strokeStyle = '#e9e2cc'; c.lineWidth = 7; c.strokeRect(3, 3, 122, 186)
    worn(c, r, 128, 192, 1.6)
  }, .2)
  const picture = new T.Mesh(new T.PlaneGeometry(.104, .144), portrait)
  picture.position.set(0, .085, .004)
  const back = new T.Mesh(new T.BoxGeometry(.11, .15, .004), solid('#4a3624', .8))
  back.position.set(0, .085, -.005)
  const stay = new T.Mesh(new T.BoxGeometry(.03, .13, .004), solid('#4a3624', .8))
  stay.position.set(0, .062, -.035)
  stay.rotation.x = .42
  frame.add(picture, back, stay)

  // Vanishing cream in a white jar with a red lid, and a flat tin of hair oil.
  add(new T.CylinderGeometry(.032, .028, .055, 24), solid('#e8e4d8', .18), .07, .03, -.04)
  add(new T.CylinderGeometry(.034, .034, .016, 24), solid('#a3291f', .3, .2), .07, .066, -.04)
  const label = printed('cream-label', 256, 64, (c, r) => {
    c.fillStyle = '#d9788a'; c.fillRect(0, 0, 256, 64)
    c.fillStyle = '#fbf3e0'; c.textAlign = 'center'; c.font = 'bold 34px KaiTi,"AR PL UKai TW","Noto Serif CJK TC",serif'
    for (const x of [64, 192]) c.fillText('\u96ea\u82b1\u818f', x, 44, 110)
    worn(c, r, 256, 64)
  }, .4)
  add(new T.CylinderGeometry(.0315, .0296, .032, 24, 1, true), label, .07, .028, -.04).rotation.y = -1.6
  add(new T.CylinderGeometry(.038, .038, .022, 28), solid('#2f5f4c', .28, .5), .105, .014, .06)
  add(new T.TorusGeometry(.036, .0025, 6, 32).rotateX(Math.PI / 2), solid('#b59a58', .3, .8), .105, .025, .06)
  // A tortoiseshell comb, teeth and all.
  const comb = new T.Group()
  comb.position.set(-.02, .006, .11)
  comb.rotation.y = -.35
  g.add(comb)
  const shell = solid('#5a2f12', .22)
  const spine = new T.Mesh(new RoundedBoxGeometry(.13, .007, .014, 2, .003), shell)
  comb.add(spine)
  for (let i = 0; i < 30; i++) {
    const tooth = new T.Mesh(new T.BoxGeometry(.0022, .004, .022), shell)
    tooth.position.set(-.061 + i * .0042, -.001, .017)
    comb.add(tooth)
  }
  return g
}
