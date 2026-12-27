import { lightGraphics } from '../../../../../../engine/quality'
import * as T from 'three'
import { box, random, rod, wire } from '../../../../../../engine/objects'
import { litter } from './lane-bin-litter'
import { dampRing, hoops, lidSkin, rustMaterial, zincMaterial, zincSkin } from './lane-bin-skin'

// A tapered wall in rings at the given heights, its radius free to vary for hoops and dents.
// The sheet's texture starts `slide` of the way round.
function drum(rings: number[], height: number, radius: (a: number, y: number) => number, slide: number) {
  const around = 96, position: number[] = [], uv: number[] = [], index: number[] = []
  for (const y of rings) for (let i = 0; i <= around; i++) {
    const a = Math.PI / 2 - i / around * Math.PI * 2, k = radius(a, y)
    position.push(Math.cos(a) * k, (y - .5) * height, Math.sin(a) * k)
    uv.push(i / around + slide, y)
  }
  for (let j = 0; j + 1 < rings.length; j++) for (let i = 0; i < around; i++) {
    const a = j * (around + 1) + i, b = a + around + 1
    index.push(a, a + 1, b, b, a + 1, b + 1)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(index)
  shape.computeVertexNormals()
  // The first and last columns are one line on the bin: light them as one.
  const n = shape.attributes.normal
  for (let j = 0; j < rings.length; j++) {
    const a = j * (around + 1), b = a + around
    const join = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize()
    for (const i of [a, b]) n.setXYZ(i, join.x, join.y, join.z)
  }
  return shape
}

// A dented galvanised refuse bin with pressed hoops, a rusty foot ring, drop handles in wire ears and a lid. `tip` lifts the lid on rubbish.
export function laneBin(g: T.Group, x: number, z: number, height: number, seed: number, tip = 0) {
  const r = random(seed)
  const skin = zincMaterial(zincSkin(seed), lightGraphics), rust = rustMaterial()
  const lidSheet = zincMaterial(lidSkin(seed), lightGraphics)
  const iron = new T.MeshStandardMaterial({ map: rust.map, color: '#8b9089', roughness: .55, metalness: .65 })
  const dent = r() * 6, kick = r() * 6
  // Small knocks all over, and two places where the mouth has been struck in.
  const knocks = Array.from({ length: 9 }, () => ({ a: r() * 6.28, y: .08 + r() * .84, deep: .012 + r() * .022, wide: .12 + r() * .25 }))
  const struck = [r() * 6.28, r() * 6.28]
  const bent = (a: number) => 1 - struck.reduce((sum, at) => sum + .028 * Math.max(0, Math.cos(a - at)) ** 40, 0)
  // How far the wall is pushed out or in at an angle and a height share, so hoops and handles sit on it.
  const shape = (a: number, y: number) => {
    const rib = 1 + hoops.reduce((sum, at) => sum + .04 * Math.max(0, 1 - ((y - at) / .03) ** 2) ** 1.5, 0)
    const knock = 1 - .11 * Math.max(0, Math.cos(a - dent)) ** 9 * Math.sin(Math.min(1, y * 1.6) * Math.PI)
    const low = 1 - .07 * Math.max(0, Math.cos(a - kick)) ** 24 * Math.max(0, 1 - Math.abs(y - .26) / .2)
    const small = knocks.reduce((sum, k) => {
      const turn = Math.atan2(Math.sin(a - k.a), Math.cos(a - k.a))
      return sum + k.deep * Math.exp(-((turn / k.wide) ** 2) - ((y - k.y) / (k.wide * .35)) ** 2)
    }, 0)
    return rib * knock * low * (1 - small) * (1 - (1 - bent(a)) * Math.max(0, (y - .86) / .14))
  }
  const radius = (a: number, y: number) => (.155 + .02 * y) * shape(a, y)
  // Even rings for the dents, and close ones across each hoop so that its round section holds.
  const rings = [...new Set([
    ...Array.from({ length: 25 }, (_, i) => i / 24),
    ...hoops.flatMap(at => [-1, -.85, -.6, -.3, 0, .3, .6, .85, 1].map(d => at + d * .03)),
  ])].sort((a, b) => a - b)
  // The word is at the middle of the sheet: turn that to the street.
  const slide = .5 + (r() - .5) * .12
  const can = new T.Mesh(drum(rings, height, radius, slide), skin)
  can.position.set(x, height / 2 + .012, z)
  g.add(can)
  // Inside: the same wall seen from within, dents and all, dark with old slop, and a floor.
  const inner = new T.MeshStandardMaterial({ map: rust.map, color: '#4a4c44', roughness: .8, metalness: .25, side: T.BackSide })
  const lining = new T.Mesh(drum(rings, height, (a, y) => radius(a, y) - .006, 0), inner)
  lining.position.set(x, height / 2 + .012, z)
  g.add(lining)
  const bottom = new T.Mesh(new T.CircleGeometry(.155, 32), new T.MeshStandardMaterial({ color: '#17140e', roughness: .5 }))
  bottom.rotation.x = -Math.PI / 2
  bottom.position.set(x, .03, z)
  g.add(bottom)
  // Rims and seam take their metal from a strip of the sheet clear of the word and the floor's dirt.
  const plain = <G extends T.BufferGeometry>(geometry: G) => {
    const at = geometry.attributes.uv
    for (let i = 0; i < at.count; i++) at.setXY(i, at.getX(i) * .4, .56 + at.getY(i) * .2)
    return geometry
  }
  const ring = (size: number, y: number, tube: number, material: T.Material, dented = false) => {
    const shape = new T.TorusGeometry(size, tube, 10, 96).rotateX(Math.PI / 2)
    const at = shape.attributes.position
    if (dented) {
      for (let i = 0; i < at.count; i++) {
        const k = bent(Math.atan2(at.getZ(i), at.getX(i)))
        at.setXYZ(i, at.getX(i) * k, at.getY(i), at.getZ(i) * k)
      }
      shape.computeVertexNormals()
    }
    const mesh = new T.Mesh(material === skin ? plain(shape) : shape, material)
    mesh.position.set(x, y, z)
    g.add(mesh)
  }
  // The rolled rim at the mouth.
  ring(.175, height + .012, .009, skin, true)
  // The foot ring is a separate band that takes the knocks and the wet, rolled under to stand on.
  const foot = new T.Mesh(new T.CylinderGeometry(.1595, .1605, .028, 72, 1, true), rust)
  foot.position.set(x, .019, z)
  g.add(foot)
  ring(.1575, .006, .006, rust)
  ring(.1585, .033, .0032, rust)
  // The folded seam where the sheet was joined, round the back, riding over each hoop.
  const back = -Math.PI / 2 + .35
  const seam = new T.CatmullRomCurve3(rings.map(y =>
    new T.Vector3(x + Math.cos(back) * radius(back, y), .012 + y * height, z + Math.sin(back) * radius(back, y))))
  g.add(new T.Mesh(plain(new T.TubeGeometry(seam, rings.length * 2, .0035, 6)), skin))
  // A drop handle each side: a wire bail hung in two wire ears, each on a riveted patch.
  for (const s of [-1, 1]) {
    const y = height * .74, share = (y - .012) / height
    // A point on the dented wall, `dz` along from the middle of the handle and `out` proud of it.
    const on = (dz: number, up: number, out: number): [number, number, number] => {
      const near = radius(Math.atan2(dz, s * .17), share + up / height)
      return [x + s * (Math.sqrt(near * near - dz * dz) + out), y + up, z + dz]
    }
    for (const dz of [-.046, .046]) {
      const a = Math.atan2(dz, s * .17)
      box(g, on(dz, .004, .0015), [.004, .046, .026], iron).rotation.y = -a
      for (const up of [-.013, .021]) rod(g, on(dz, up, .002), on(dz, up, .0065), .0042, iron, 8)
      const ear = new T.Mesh(new T.TorusGeometry(.0095, .0032, 8, 20), iron)
      ear.position.set(...on(dz, 0, .011))
      g.add(ear)
    }
    // Bent in at the ends so it cannot slip out, and hanging against the wall.
    wire(g, [on(-.03, 0, .012), on(-.046, 0, .011), on(-.058, -.004, .013), on(-.052, -.038, .012), on(-.034, -.058, .01),
      on(0, -.062, .01), on(.034, -.058, .01), on(.052, -.038, .012), on(.058, -.004, .013), on(.046, 0, .011), on(.03, 0, .012)], .0055, iron)
  }
  const lid = new T.Group()
  // A boot or a falling thing has left one hollow in the lid. Every part of the lid follows it.
  const hollow = r() * 6.28
  const pressed = <G extends T.BufferGeometry>(geometry: G) => {
    const at = geometry.attributes.position, uv = geometry.attributes.uv
    for (let i = 0; i < at.count; i++) {
      const dx = at.getX(i) - Math.cos(hollow) * .095, dz = at.getZ(i) - Math.sin(hollow) * .095
      at.setY(i, at.getY(i) - .011 * Math.exp(-(dx * dx + dz * dz) / .0016))
      // Its paint is laid on from above, unrolled outwards down the skirt so it does not smear there.
      const far = Math.hypot(at.getX(i), at.getZ(i)) || 1, out = far > .17 ? 1 + Math.max(0, .018 - at.getY(i)) / far : 1
      uv.setXY(i, at.getX(i) * out / .44 + .5, .5 - at.getZ(i) * out / .44)
    }
    geometry.computeVertexNormals()
    return geometry
  }
  // Turned from the edge inwards, so the faces look up and out. Close rings let the hollow bend it smoothly.
  const profile = [[.183, -.016], [.192, -.012], [.19, .012], [.178, .018], [.164, .024], [.15, .03], [.135, .033], [.12, .036],
    [.1, .0435], [.08, .051], [.06, .053], [.04, .0548], [.02, .057], [0, .058]]
  const dome = pressed(new T.LatheGeometry(profile.map(([a, b]) => new T.Vector2(a, b)), 72))
  lid.add(new T.Mesh(dome, lidSheet))
  const under = new T.Mesh(dome, inner)
  under.position.y = -.003
  lid.add(under)
  for (const [radius, y] of [[.19, .013], [.12, .037], [.062, .054]])
    lid.add(new T.Mesh(pressed(new T.TorusGeometry(radius, .0045, 8, 72).rotateX(Math.PI / 2).translate(0, y, 0)), lidSheet))
  // Riveted feet where the handle is fixed.
  for (const s of [-1, 1]) box(lid, [s * .045, .056, 0], [.024, .005, .02], iron)
  wire(lid, [[-.045, .054, 0], [-.035, .088, 0], [.035, .088, 0], [.045, .054, 0]], .008, iron)
  lid.position.set(x + tip * .2, height + .026 + tip * .16, z)
  lid.rotation.set(0, r() * 3, -tip)
  g.add(lid)
  const wet = new T.Mesh(new T.PlaneGeometry(.62, .62), dampRing())
  wet.rotation.x = -Math.PI / 2
  wet.position.set(x, .007, z)
  g.add(wet)
  litter(g, x, z, tip ? height : 0, seed)
}
