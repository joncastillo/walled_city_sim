import * as T from 'three'
import { stool } from '../../../../components/props/stool'
import { contactShadow } from '../../../../components/vehicles/contact-shadow'
import { box, random, rod, wire } from '../../../../engine/objects'
import { reclaimed } from '../../../../materials/reclaimed'

// The repairer's stool before the bench: the shared padded stool, its vinyl split and taped up, the foam
// showing, a folded cloth left on it and the leg that was once mended with a wired splint. Stall frame.
export function repairStool(g: T.Group) {
  const r = random(2741), x = 3.2, z = -4.38, height = .52
  const seat = stool(reclaimed(3), height, .165)
  seat.position.set(x, 0, z)
  seat.rotation.y = .5
  g.add(seat)
  const shade = contactShadow(.46, .46, .004)
  shade.position.x = x
  shade.position.z = z
  g.add(shade)
  // The split runs across the front of the cushion: ragged lips with yellowed foam between.
  const top = height - .0005
  let px = x - .085, pz = z + .045
  for (let i = 0; i < 11; i++) {
    const nx = px + .0095, nz = pz + (r() - .5) * .014, open = Math.sin((i + .5) / 11 * Math.PI) * .011 + .002
    const turn = -Math.atan2(nz - pz, nx - px), long = Math.hypot(nx - px, nz - pz) + .003
    box(g, [(px + nx) / 2, top, (pz + nz) / 2], [long, .0014, open * 1.9 + .004], '#2a0f09').rotation.y = turn
    // Tufts of crumbling foam push up out of the split.
    for (let k = 0; k < 4; k++) {
      const tuft = new T.Mesh(new T.IcosahedronGeometry(.0028 + r() * open * .34, 0), new T.MeshStandardMaterial({ color: k % 2 ? '#a8884a' : '#8c6c34', roughness: 1, flatShading: true }))
      tuft.position.set(px + r() * (nx - px), top, (pz + nz) / 2 + (r() - .5) * open)
      tuft.scale.y = .5
      tuft.rotation.set(r() * 3, r() * 3, r() * 3)
      g.add(tuft)
    }
    // The vinyl's torn lip curls up pale along the far side.
    box(g, [(px + nx) / 2, top + .0012, (pz + nz) / 2 - open * .95 - .002], [long, .0022, .0022], '#8c4a3a').rotation.y = turn
    px = nx
    pz = nz
  }
  // Two crossed lengths of parcel tape over an older tear.
  const tape = new T.MeshStandardMaterial({ color: '#8f7446', roughness: .28 })
  box(g, [x + .066, top + .0004, z - .05], [.075, .0012, .024], tape).rotation.y = .5
  box(g, [x + .07, top + .0014, z - .052], [.062, .0012, .024], tape).rotation.y = -.7
  duster(g, x - .045, top + .002, z - .075, r)
  // A splint of wood bound to one front leg with tie wire.
  const a = Math.PI * .75 - .5, leg = (y: number): [number, number, number] => {
    const k = (.165 * (.8 - .24 * y / (height - .07))) * Math.SQRT2
    return [x + Math.cos(a) * k, y, z + Math.sin(a) * k]
  }
  const [ax, ay, az] = leg(.2), [bx, by, bz] = leg(.36)
  rod(g, [ax, ay, az + .022], [bx, by, bz + .022], .009, '#8a6a44', 8)
  for (const y of [.215, .235, .325, .345]) {
    const [cx, cy, cz] = leg(y)
    const loop = new T.Mesh(new T.TorusGeometry(.026, .0018, 5, 16).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#77746a', metalness: .7, roughness: .5 }))
    loop.position.set(cx, cy, cz + .008)
    g.add(loop)
  }
  wire(g, [[bx + .024, .345, bz + .016], [bx + .044, .33, bz + .024], [bx + .04, .31, bz + .026]], .0015, '#77746a')
}

// A duster flung down on the back of the seat, rumpled, one corner hanging over the edge.
function duster(g: T.Group, x: number, y: number, z: number, r: () => number) {
  const geo = new T.PlaneGeometry(.15, .14, 18, 18).rotateX(-Math.PI / 2), at = geo.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), v = at.getZ(i), over = Math.max(0, -v - .02 - u * .3)
    const fold = Math.abs(Math.sin(u * 62 + v * 34)) * .008 + Math.abs(Math.sin(v * 80 - u * 25)) * .005
    at.setXYZ(i, u * (1 - fold * 6), fold * Math.max(0, 1 - over * 30) - over * 1.3 + r() * .0012, v * (1 - fold * 5) + over * .55)
  }
  geo.computeVertexNormals()
  const cloth = new T.Mesh(geo, new T.MeshStandardMaterial({ color: '#8c7a4c', roughness: 1, side: T.DoubleSide }))
  cloth.position.set(x, y, z)
  cloth.rotation.y = .5
  g.add(cloth)
}
