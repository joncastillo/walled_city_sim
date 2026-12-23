import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { wallFinish } from '../../../../materials/wall-finish'

// P26: the rendered block the tap rail passes through, on its plinth. Centred on x = 0, stands on y = 0.
export function standpipePost(z: number) {
  const g = new T.Group(), r = random(34)
  const render = wallFinish('cement', 93, '#e4ded0', 1.1)
  const shoulders = new RoundedBoxGeometry(.4, .74, .34, 6, .05)
  const bites = Array.from({ length: 26 }, () => ({
    at: new T.Vector3((r() > .5 ? .2 : -.2), (r() - .5) * .76, (r() > .5 ? .17 : -.17)), size: .045 + .06 * r() * r() }))
  for (let i = 0; i < 6; i++) bites.push({ at: new T.Vector3((r() - .5) * .4, .37, (r() > .5 ? .17 : -.17)), size: .04 + .03 * r() })
  const p = shoulders.attributes.position, v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    let knocked = 0
    for (const bite of bites) knocked = Math.max(knocked, 1 - v.distanceTo(bite.at) / bite.size)
    // Knocked arrises, on a trowelled face that is not quite flat.
    const lumpy = .0025 * Math.sin(v.y * 31 + v.x * 17) * Math.sin(v.z * 29 + v.y * 13)
    v.multiplyScalar(1 - knocked * .2).addScalar(lumpy)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  shoulders.computeVertexNormals()
  const block = new T.Mesh(shoulders, render)
  block.position.set(0, .47, z)
  g.add(block)
  const cement = wallFinish('cement', 91, '#b7afa0', 1.4)
  const plinth = new T.Mesh(new RoundedBoxGeometry(.49, .104, .486, 3, .016), cement)
  plinth.position.set(0, .052, z + .007)
  g.add(plinth)
  // A mortar fillet where the block was bedded.
  for (const [x, dz, w, turn] of [[0, -.17, .4, 0], [0, .17, .4, 0], [-.2, 0, .34, 1], [.2, 0, .34, 1]]) {
    const fillet = new T.Mesh(new T.CylinderGeometry(.018, .018, w, 8), cement)
    fillet.position.set(x, .106, z + dz)
    fillet.rotation.set(turn ? Math.PI / 2 : 0, 0, turn ? 0 : Math.PI / 2)
    g.add(fillet)
  }
  // Iron collars where the rail enters, with the rust they shed down both faces.
  const rust = new T.MeshStandardMaterial({ color: '#6b4128', roughness: .7, metalness: .4 })
  const stain = canvasMap(64, 256, c => {
    for (let i = 0; i < 70; i++) {
      const x = 32 + (r() - .5) * 34 * r(), length = 30 + r() * r() * 220
      const run = c.createLinearGradient(0, 0, 0, length)
      run.addColorStop(0, '#3f2a1a78'); run.addColorStop(1, '#3f2a1a00')
      c.fillStyle = run; c.fillRect(x, 0, 1 + r() * 3, length)
    }
  })
  const weep = new T.MeshStandardMaterial({ map: stain, transparent: true, depthWrite: false, roughness: .9 })
  for (const side of [-1, 1]) {
    rod(g, [side * .196, .765, z - .003], [side * .216, .765, z - .003], .052, rust, 20)
    rod(g, [side * .212, .765, z - .003], [side * .235, .765, z - .003], .037, rust, 8)
    const run = new T.Mesh(new T.PlaneGeometry(.11, .5), weep)
    run.position.set(side * .205, .49, z - .003)
    run.rotation.y = side * Math.PI / 2
    g.add(run)
  }
  // The same water has run down the front from the top.
  const front = new T.Mesh(new T.PlaneGeometry(.2, .42), weep)
  front.position.set(.04, .6, z - .175)
  front.rotation.y = Math.PI
  g.add(front)
  // A capping screed, cracked across.
  box(g, [-.01, .842, z], [.3, .012, .24], cement)
  box(g, [.03, .849, z], [.006, .003, .24], '#4a453c')
  return g
}
