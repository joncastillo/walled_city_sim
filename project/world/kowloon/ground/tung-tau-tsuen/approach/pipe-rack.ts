import * as T from 'three'
import { box, rod, wire } from '../../../../../../engine/objects'
import { aged } from '../../../../../materials/oxidation'
import { gateHalfWidth as half } from '../shops/plan'
import { canvasMap } from '../../../../../materials/canvas-map'

let weep: T.Material | undefined
function rustRun() {
  return weep ??= new T.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(64, 256, c => {
    for (let i = 0; i < 26; i++) {
      const x = 16 + Math.sin(i * 37) * 14 + 16, long = 60 + (i * 53) % 190, f = c.createLinearGradient(0, 0, 0, long)
      f.addColorStop(0, 'rgba(124,60,24,.6)'); f.addColorStop(1, 'rgba(124,60,24,0)')
      c.fillStyle = f; c.fillRect(x, 0, 1.5 + (i % 4), long)
    }
  }) })
}

// A welded hanger carrying the low pipe bundle, fixed back to the wall with a bolted plate and a stay.
export function pipeRack(group: T.Group, z: number) {
  const metal = aged('#7a6b5d'), wireTie = aged('#615344'), rust = aged('#7c4228')
  const wall = -half
  const arm = -.43 - wall
  box(group, [wall + arm / 2, 2.562, z], [arm, .044, .05], metal)
  for (const [y, tall] of [[2.562, .17], [2.86, .11]]) {
    box(group, [wall + .006, y, z], [.012, tall, .12], rust)
    for (const dy of [-1, 1]) for (const dz of [-.04, .04])
      rod(group, [wall + .012, y + dy * (tall / 2 - .022), z + dz], [wall + .026, y + dy * (tall / 2 - .022), z + dz], .009, wireTie, 6)
  }
  rod(group, [wall + .012, 2.86, z], [-.52, 2.57, z], .009, wireTie)
  // Gussets where the hanger legs meet the arm and the shelf bar.
  for (const x of [-1.04, -.46]) {
    rod(group, [x, 1.91, z], [x, 2.55, z], .016, metal)
    rod(group, [x, 1.9, z], [x, 1.942, z], .029, wireTie, 6)
    rod(group, [x, 2.585, z], [x, 2.605, z], .022, wireTie, 6)
    const inward = x < -.7 ? .1 : -.1
    rod(group, [x, 2.44, z], [x + inward, 2.545, z], .008, rust)
    rod(group, [x, 2.01, z], [x + inward, 1.91, z], .008, rust)
    for (const e of [-.028, .028]) rod(group, [x + e - .005, 1.9, z], [x + e + .005, 1.9, z], .033, rust, 12)
  }
  rod(group, [-1.12, 1.90, z], [-.43, 1.90, z], .025, metal)
  for (let i = 0; i < 5; i++) {
    const x = -.96 + i * .108
    wire(group, [[x, 2.31, z - .03], [x + .013, 1.88, z - .04],
      [x, 1.88, z + .042], [x + .02, 2.31, z + .037]], .005, wireTie)
  }
  // Rust has run down the render from both bolted plates, and a hank of spare flex hangs off the arm.
  const run = new T.Mesh(new T.PlaneGeometry(.16, .72), rustRun())
  run.rotation.y = Math.PI / 2
  run.position.set(wall + .004, 2.14, z)
  group.add(run)
  const black = aged('#2c2a26')
  for (let k = 0; k < 4; k++) {
    const loop = new T.Mesh(new T.TorusGeometry(.075 + k * .006, .0065, 6, 28), k % 3 ? black : wireTie)
    loop.position.set(-.55 + k * .006, 2.45 - k * .004, z + .034 + k * .008)
    loop.scale.y = 1.25
    loop.rotation.y = (k - 1.5) * .12
    group.add(loop)
  }
  // Each pipe is held down on the shelf bar by a saddle clip with its two nuts.
  for (let i = 0; i < 5; i++) {
    const x = -.96 + i * .108
    const clip = new T.Mesh(new T.TorusGeometry(.038, .006, 6, 14, Math.PI), rust)
    clip.position.set(x, 1.925, z)
    group.add(clip)
    for (const s of [-1, 1]) rod(group, [x + s * .038, 1.875, z], [x + s * .038, 1.868, z], .012, wireTie, 6)
  }
}
