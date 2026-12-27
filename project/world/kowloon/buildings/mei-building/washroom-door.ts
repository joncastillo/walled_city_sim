// The door of an upstairs wash room, standing open along its west jamb: tongued boards on two ledges and a brace,
// old green paint worn back to the timber, rotten at the foot, on strap hinges with a hook latch. Inferred.
import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { doorHead } from './rooms/module'

function paint(seed: number) {
  const r = random(seed)
  const map = canvasMap(128, 512, c => {
    c.fillStyle = ['#56715c', '#60766a', '#4f6a55', '#667a60'][seed % 4]
    c.fillRect(0, 0, 128, 512)
    for (let i = 0; i < 140; i++) {
      c.fillStyle = r() < .5 ? '#0e140e16' : '#dfe6c812'
      c.fillRect(r() * 128, r() * 512, 1 + r() * 5, 20 + r() * 160)
    }
    // Paint lifted along the grain, most at the foot and where hands pull.
    for (let i = 0; i < 70; i++) {
      const y = i % 3 === 0 ? 225 + r() * 90 : 512 - r() ** 2 * 190
      c.fillStyle = r() < .7 ? '#6e5334' : '#a48a63'
      c.beginPath(); c.ellipse(r() * 128, y, 1 + r() * 7, 3 + r() * 24, 0, 0, 7); c.fill()
    }
    const hand = c.createRadialGradient(100, 260, 4, 100, 260, 85)
    hand.addColorStop(0, '#1a120aa0'); hand.addColorStop(1, '#1a120a00')
    c.fillStyle = hand
    c.fillRect(0, 160, 128, 210)
    const rot = c.createLinearGradient(0, 512, 0, 420)
    rot.addColorStop(0, '#0d0905ee'); rot.addColorStop(1, '#0d090500')
    c.fillStyle = rot
    c.fillRect(0, 420, 128, 92)
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: .66 })
}

// 'x' is the leaf's middle plane, 'z' its hinge edge; it runs south from there and is seen from the east.
export function washDoor(g: T.Object3D, x: number, z: number, wide: number, floor: number, seed: number, framed: boolean) {
  const skins = [0, 1, 2, 3].map(i => paint(seed * 4 + i)), r = random(seed + 9)
  const iron = new T.MeshStandardMaterial({ color: '#3d2e22', roughness: .55, metalness: .65 })
  const add = (geometry: T.BufferGeometry, finish: T.Material, at: [number, number, number]) => {
    const mesh = new T.Mesh(geometry, finish)
    mesh.position.set(...at)
    mesh.userData.excludeFromBake = true
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
    return mesh
  }
  const tall = doorHead - .03, board = wide / 5
  for (let i = 0; i < 5; i++) {
    // Each board ends ragged where the wet has eaten it.
    const foot = .016 + r() ** 2 * .035
    add(new T.BoxGeometry(.026, tall - foot, board - .004), skins[i % 4], [x, floor + (tall + foot) / 2, z + (i + .5) * board])
  }
  for (const up of [.28, 1.02, 1.72]) add(new T.BoxGeometry(.02, .1, wide - .04), skins[1], [x + .022, floor + up, z + wide / 2])
  const span = wide - .12
  for (const [low, high] of [[.33, .97], [1.07, 1.67]]) {
    const brace = add(new T.BoxGeometry(.018, Math.hypot(high - low, span), .085), skins[2], [x + .021, floor + (low + high) / 2, z + wide / 2])
    brace.rotation.x = Math.atan2(span, high - low)
  }
  for (const up of [.28, 1.72]) {
    add(new T.BoxGeometry(.004, .035, wide * .55), iron, [x + .034, floor + up, z + wide * .275])
    add(new T.CylinderGeometry(.009, .009, .1, 8), iron, [x + .02, floor + up, z + .002])
    for (let k = 0; k < 3; k++) add(new T.SphereGeometry(.0052, 6, 4), iron, [x + .037, floor + up, z + .06 + k * wide * .2])
  }
  // Hook and eye, and the knob worn bright.
  add(new T.CylinderGeometry(.0035, .0035, .11, 6).rotateX(Math.PI / 2), iron, [x + .02, floor + 1.14, z + wide - .075])
  add(new T.TorusGeometry(.01, .0028, 5, 10).rotateY(Math.PI / 2), iron, [x + .018, floor + 1.14, z + wide - .022])
  add(new T.SphereGeometry(.022, 12, 8), new T.MeshStandardMaterial({ color: '#9a7b42', roughness: .28, metalness: .8 }), [x + .036, floor + .99, z + wide - .075])
  if (!framed) return
  const timber = skins[3], mid = x - .018 + (wide + .06) / 2
  for (const at of [x - .05, x + wide + .065]) add(new T.BoxGeometry(.06, doorHead, .022), timber, [at, floor + doorHead / 2, z - .062])
  add(new T.BoxGeometry(wide + .18, .065, .026), timber, [mid, floor + doorHead + .03, z - .063])
}
