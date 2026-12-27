import * as T from 'three'
import { random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// What flies gather on: a wet smear of kitchen waste with orange peel, a fish frame, spilt rice and greens.
// About 26 cm across, flat on y = 0.
export function scraps(seed: number) {
  const r = random(seed), g = new T.Group()
  const smear = canvasMap(256, 256, c => {
    for (let i = 0; i < 60; i++) {
      const a = r() * 6.3, far = r() * r() * 96, x = 128 + Math.cos(a) * far, y = 128 + Math.sin(a) * far, R = 6 + r() * 26
      const soft = c.createRadialGradient(x, y, 0, x, y, R)
      soft.addColorStop(.6, i % 3 ? 'rgba(46,32,14,.6)' : 'rgba(96,66,22,.45)'); soft.addColorStop(1, 'rgba(46,32,14,0)')
      c.fillStyle = soft; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
  })
  const wet = new T.Mesh(new T.PlaneGeometry(.34, .34).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ map: smear, transparent: true, depthWrite: false, roughness: .22 }))
  wet.position.y = .003
  g.add(wet)
  const solid = (color: string, roughness = .6) => new T.MeshStandardMaterial({ color, roughness, side: T.DoubleSide })
  const rind = solid('#9c5414'), pith = solid('#a08a54'), bone = solid('#94866a', .45), rice = solid('#aaa48e', .4)
  // Torn peel: shallow cups, rind out and pith showing at the edge.
  for (let i = 0; i < 3; i++) {
    const piece = new T.Group()
    for (const [mat, size] of [[rind, 1], [pith, .9]] as const) {
      const cup = new T.Mesh(new T.SphereGeometry(.028 * size, 14, 6, 0, 2 + r() * 2.4, Math.PI * .62, Math.PI * .38), mat)
      cup.position.y = .028 * size
      piece.add(cup)
    }
    piece.position.set((r() - .5) * .18, .002, (r() - .5) * .18)
    piece.rotation.set((r() - .5) * .5, r() * 6.3, (r() - .5) * .5)
    g.add(piece)
  }
  // Fish frame: backbone, ribs, head and tail fin.
  const fish = new T.Group(); fish.position.set((r() - .5) * .08, .006, (r() - .5) * .08); fish.rotation.y = r() * 6.3; g.add(fish)
  rod(fish, [-.07, 0, 0], [.06, 0, 0], .0022, bone, 6)
  for (let x = -.05; x < .05; x += .012) for (const s of [-1, 1]) wire(fish, [[x, 0, 0], [x + .006, .003, s * .012], [x + .016, -.003, s * (.02 - Math.abs(x) * .14)]], .0007, bone)
  const head = new T.Mesh(new T.ConeGeometry(.015, .032, 8), bone); head.position.x = -.084; head.rotation.z = Math.PI / 2; head.scale.z = .5; fish.add(head)
  for (const s of [-1, 0, 1]) wire(fish, [[.06, 0, 0], [.08, .001, s * .008], [.092, -.003, s * .02]], .0011, bone)
  const grain = new T.InstancedMesh(new T.SphereGeometry(.0026, 6, 4), rice, 70), pose = new T.Object3D()
  const cx = (r() - .5) * .14, cz = (r() - .5) * .14
  for (let i = 0; i < 70; i++) {
    const a = r() * 6.3, far = r() * r() * .08
    pose.position.set(cx + Math.cos(a) * far, .004 + (r() < .2 ? .003 : 0), cz + Math.sin(a) * far)
    pose.rotation.set(0, r() * 3, 0); pose.scale.set(1.7, .7, .8); pose.updateMatrix()
    grain.setMatrixAt(i, pose.matrix)
  }
  g.add(grain)
  // Outer leaves trimmed off choy sum: ragged, curled at the edges, yellowing, each with its pale rib.
  const veins = canvasMap(128, 128, c => {
    c.fillStyle = '#47591f'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 70; i++) { c.fillStyle = i % 3 ? 'rgba(130,112,30,.3)' : 'rgba(48,30,10,.45)'; c.beginPath(); c.arc(r() * 128, r() * 128, 2 + r() * r() * 18, 0, 7); c.fill() }
    c.strokeStyle = 'rgba(170,176,120,.55)'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 64); c.lineTo(122, 64); c.stroke()
    c.lineWidth = 1.5
    for (let x = 16; x < 100; x += 17) for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, 64); c.quadraticCurveTo(x + 14, 64 + s * 14, x + 30, 64 + s * 44); c.stroke() }
  })
  const green = new T.MeshStandardMaterial({ map: veins, color: '#9a9684', roughness: .5, side: T.DoubleSide })
  for (let i = 0; i < 4; i++) {
    const long = .085 + r() * .045, wide = long * (.45 + r() * .2), curl = r() * 6
    const blade = new T.PlaneGeometry(long, wide, 16, 8).rotateX(-Math.PI / 2), at = blade.attributes.position
    for (let k = 0; k < at.count; k++) {
      const u = at.getX(k) / long + .5, v = at.getZ(k) / wide * 2
      const half = Math.sin(Math.PI * Math.min(.98, u * .88 + .08)) * (1 - .14 * Math.abs(Math.sin(u * 23 + curl)))
      at.setXYZ(k, at.getX(k), .002 + .008 * v * v * half + .0025 * Math.sin(u * 11 + v * 3 + curl), at.getZ(k) * half)
    }
    blade.computeVertexNormals()
    const leaf = new T.Mesh(blade, green)
    const a = i * 1.9 + r() * 1.4
    leaf.position.set(Math.cos(a) * .09, i * .0008, Math.sin(a) * .09)
    leaf.rotation.y = -a + (r() - .5)
    g.add(leaf)
    rod(g, [Math.cos(a) * .045, .005, Math.sin(a) * .045], [Math.cos(a) * .02, .004, Math.sin(a) * .02], .0028, '#8c9462', 6)
  }
  return g
}
