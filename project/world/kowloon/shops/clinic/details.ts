import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

const brass = '#b08c4c'
const paperFinish = () => new T.MeshLambertMaterial({ map: canvasMap(128, 160, c => {
  c.fillStyle = '#e3d6ad'
  c.fillRect(0, 0, 128, 160)
  c.fillStyle = '#a3301f'
  c.fillRect(14, 10, 100, 9)
  const r = random(63)
  c.fillStyle = '#2a2018'
  for (let x = 104; x > 20; x -= 17) for (let y = 30; y < 140; y += 11 + r() * 4) c.fillRect(x + r() * 2, y, 5 + r() * 4, 5 + r() * 3)
}) })

const sheet = (g: T.Object3D, finish: T.Material, at: [number, number, number], size: [number, number], yaw: number) => {
  const mesh = new T.Mesh(new T.PlaneGeometry(...size), finish)
  mesh.rotation.set(-Math.PI / 2, 0, yaw)
  mesh.position.set(...at)
  g.add(mesh)
}

// An abacus, a hand steelyard with its pan and weight, and folded paper doses on the counter.
export function counterTools(g: T.Object3D) {
  const y = .846, x = -1.03, wood = '#4b2c17'
  for (const s of [-1, 1]) {
    box(g, [x + s * .085, y + .016, 2.02], [.016, .032, .36], wood)
    box(g, [x, y + .016, 2.02 + s * .18], [.186, .032, .016], wood)
  }
  box(g, [x + .033, y + .022, 2.02], [.008, .02, .346], wood)
  for (let i = 0; i < 11; i++) {
    const z = 1.865 + i * .031
    rod(g, [x - .08, y + .017, z], [x + .08, y + .017, z], .0022, brass, 6)
    for (const u of [-.066, -.048, -.03, -.012, .056]) rod(g, [x + u + (i * 7 % 3) * .002, y + .017, z - .008], [x + u + (i * 7 % 3) * .002, y + .017, z + .008], .0095, '#22150c', 8)
  }
  // Steelyard laid down: a marked beam, three cords to a shallow pan and the sliding weight.
  rod(g, [-1.1, y + .012, 2.3], [-.93, y + .012, 2.62], .006, '#d8cba6', 8)
  const pan = new T.Mesh(new T.LatheGeometry([[0, 0], [.055, .004], [.072, .018], [.069, .02], [.052, .008], [0, .005]].map(([a, b]) => new T.Vector2(a, b)), 24), new T.MeshStandardMaterial({ color: brass, metalness: .6, roughness: .45, side: T.DoubleSide }))
  pan.position.set(-1.13, y, 2.24)
  g.add(pan)
  for (let i = 0; i < 3; i++) wire(g, [[-1.13 + .065 * Math.cos(i * 2.09), y + .02, 2.24 + .065 * Math.sin(i * 2.09)], [-1.1, y + .014, 2.3]], .0012, '#7a2a1c')
  wire(g, [[-.97, y + .016, 2.545], [-.93, y + .006, 2.52], [-.9, y + .003, 2.49]], .0012, '#2c241c')
  rod(g, [-.9, y, 2.49], [-.9, y + .032, 2.49], .018, '#4a4238', 10)
  const paper = new T.MeshLambertMaterial({ color: '#d9c89a' })
  for (const [i, [px, pz]] of [[-1.08, 2.76], [-.96, 2.8], [-1.03, 2.9]].entries()) {
    const packet = new T.Mesh(new T.ConeGeometry(.066, .046, 4), paper)
    packet.position.set(px, y + .023, pz)
    packet.rotation.y = .4 + i * .5
    g.add(packet)
    wire(g, [[px - .04, y + .012, pz], [px, y + .048, pz], [px + .04, y + .012, pz]], .0014, '#a0311f')
  }
  sheet(g, paperFinish(), [-.93, y + .001, 1.74], [.11, .15], .25)
}

// The writing things on the doctor's table: a brush pot, an ink stone, a pad and folded spectacles.
export function deskThings(g: T.Object3D) {
  const y = .793
  rod(g, [1.3, y, 2.04], [1.3, y + .1, 2.04], .036, '#31584f', 14)
  for (let i = 0; i < 5; i++) {
    const dx = (i - 2) * .013, dz = (i * 3 % 5 - 2) * .009
    rod(g, [1.3 + dx, y + .03, 2.04 + dz], [1.3 + dx * 2.6, y + .22 + i % 2 * .025, 2.04 + dz * 2.6], .0046, '#a5804a', 6)
    rod(g, [1.3 + dx * 2.6, y + .22 + i % 2 * .025, 2.04 + dz * 2.6], [1.3 + dx * 2.9, y + .25 + i % 2 * .025, 2.04 + dz * 2.9], .006, '#d9d0bc', 6)
  }
  box(g, [1.29, y + .011, 1.6], [.09, .022, .125], '#26282a')
  box(g, [1.29, y + .023, 1.62], [.062, .003, .062], '#08090c')
  sheet(g, paperFinish(), [.93, y + .001, 1.58], [.15, .2], -1.35)
  rod(g, [.86, y + .006, 1.66], [1.02, y + .006, 1.7], .005, '#6b1f16', 8)
  for (const s of [-1, 1]) {
    const rim = new T.Mesh(new T.TorusGeometry(.024, .0022, 6, 20), new T.MeshStandardMaterial({ color: '#3a2a14', roughness: .4 }))
    rim.rotation.x = -Math.PI / 2
    rim.position.set(.95, y + .004, 2.02 + s * .03)
    g.add(rim)
  }
  wire(g, [[.95, y + .004, 1.966], [1.04, y + .005, 1.975], [1.07, y + .003, 2]], .0018, '#3a2a14')
  wire(g, [[.95, y + .004, 2.074], [1.04, y + .009, 2.04], [1.065, y + .003, 2.01]], .0018, '#3a2a14')
}

// A tied cotton cushion on the far stool, rubbed pale in the middle.
export function stoolCushion(g: T.Object3D) {
  const cloth = new T.MeshLambertMaterial({ map: canvasMap(128, 128, c => {
    c.fillStyle = '#33465a'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 9) {
      c.fillStyle = '#d8d2bc30'
      c.fillRect(i, 0, 2, 128)
      c.fillRect(0, i, 128, 2)
    }
    const worn = c.createRadialGradient(64, 64, 4, 64, 64, 52)
    worn.addColorStop(0, '#c9c0a880')
    worn.addColorStop(1, '#c9c0a800')
    c.fillStyle = worn
    c.fillRect(0, 0, 128, 128)
  }) })
  const pad = new T.Mesh(new T.SphereGeometry(.19, 24, 10), cloth)
  pad.scale.set(1, .13, 1)
  pad.position.set(.989, .496, 2.52)
  g.add(pad)
  for (const s of [-1, 1]) wire(g, [[.989 + s * .13, .49, 2.65], [.989 + s * .19, .45, 2.7], [.989 + s * .18, .36, 2.71]], .004, '#33465a')
}

// Slips pinned by the chart and a spike of filled prescriptions on the counter.
export function slips(g: T.Object3D) {
  const paper = paperFinish()
  rod(g, [-1.16, .844, 1.12], [-1.16, .86, 1.12], .035, '#4b2c17', 14)
  rod(g, [-1.16, .85, 1.12], [-1.16, 1.02, 1.12], .0025, '#8d8f86', 6)
  for (let i = 0; i < 6; i++) sheet(g, paper, [-1.16, .868 + i * .009, 1.12], [.085, .11], i * .9)
  for (const [i, z] of [.78, .9].entries()) {
    const slip = new T.Mesh(new T.PlaneGeometry(.1, .14), paper)
    slip.position.set(1.436, 1.42 - i * .05, z)
    slip.rotation.set(0, -Math.PI / 2, 0)
    slip.rotateZ(i ? -.09 : .06)
    g.add(slip)
    rod(g, [1.438, 1.485 - i * .05, z], [1.428, 1.485 - i * .05, z], .006, '#8a2a1c', 8)
  }
}
