// The stacked rice behind the freezers, after P39: jute sacks with printed eight kilo bags laid on them,
// all on a slatted pallet off the damp floor. P39 shows the sacks and red print. The wording, stitching
// and pallet are inferred.
import { T, box, rod, place, random, canvasMap, wire } from './kit'
import { sack } from '../../../../components/props/sack'
import { reclaimed } from '../../../../materials/reclaimed'

// Woven white sacking, with a red panel and rows of print on the face, or plain for the sides.
function sacking(seed: number, printed: boolean) {
  const paint = (relief: boolean) => canvasMap(512, 320, c => {
    const r = random(seed * 71 + 3)
    c.fillStyle = relief ? '#808080' : ['#d9d5c6', '#d4cebb', '#dcd7c4'][seed % 3]
    c.fillRect(0, 0, 512, 320)
    if (printed && !relief) {
      c.fillStyle = '#a5281e'
      c.fillRect(46 + seed % 3 * 14, 54, 116, 140)
      // The photo shows print but its words cannot be read, so these are the usual wording of a rice sack.
      const mark = ['\u{91d1}\u{8c61}', '\u{5bcc}\u{8cb4}', '\u{5927}\u{7c73}'][seed % 3]
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillStyle = '#efe6c8'
      c.font = '900 56px "Microsoft JhengHei", "PingFang TC", sans-serif'
      Array.from(mark).forEach((ch, i) => c.fillText(ch, 104 + seed % 3 * 14, 92 + i * 64))
      c.fillStyle = '#1c1812'
      c.font = '900 62px "Microsoft JhengHei", "PingFang TC", serif'
      c.fillText('\u{6cf0}\u{570b}\u{9999}\u{7c73}', 330, 92, 262)
      c.font = 'bold 36px "Microsoft JhengHei", "PingFang TC", serif'
      c.fillText('\u{9802}\u{4e0a}\u{7d72}\u{82d7}', 330, 164, 262)
      c.font = 'bold 31px Georgia, serif'
      c.fillText('THAI FRAGRANT RICE', 256, 232, 410)
      c.fillStyle = '#a5281e'
      c.fillText('\u{6de8}\u{91cd} 8 \u{516c}\u{65a4}  NET 8 KG', 256, 270, 410)
    }
    // The weave: warp and weft threads crossing.
    for (let x = 0; x < 512; x += 5) {
      c.fillStyle = relief ? '#c0c0c070' : '#6a604a1c'
      c.fillRect(x, 0, 2, 320)
    }
    for (let y = 0; y < 320; y += 5) {
      c.fillStyle = relief ? '#30303070' : '#fffaf02c'
      c.fillRect(0, y, 512, 2)
    }
    if (relief) return
    // Handling grime, gathered towards the edges.
    for (let i = 0; i < 260; i++) {
      const x = r() * 512, y = r() < .5 ? r() ** 2 * 90 : 320 - r() ** 2 * 90
      c.fillStyle = '#5a48281a'
      c.beginPath()
      c.ellipse(x, y, 3 + r() * 20, 2 + r() * 10, r() * 3, 0, Math.PI * 2)
      c.fill()
    }
  })
  const bumpMap = paint(true)
  bumpMap.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map: paint(false), bumpMap, bumpScale: .8, roughness: .66 })
}

// A filled bag lying flat, its underside at y 0: plump in the middle, pinched to the sewn ends.
function filledBag(g: T.Object3D, seed: number, x: number, y: number, z: number, yaw: number) {
  const face = sacking(seed, true), plain = sacking(seed, false)
  const shape = new T.BoxGeometry(.32, .1, .22, 36, 6, 24), at = shape.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), u = px / .16, w = pz / .11
    const full = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 4)) * Math.sqrt(Math.max(0, 1 - Math.abs(w) ** 4))
    const crease = .0025 * Math.sin(px * 34 + pz * 21 + seed) * Math.sin(pz * 40 - seed)
    const up = (py + .05) * (.14 + .86 * full)
    at.setXYZ(i, px * (1 - .05 * w * w), up + crease * full + .007 * (1 - full), pz * (1 - .07 * u * u))
  }
  shape.computeVertexNormals()
  const made = place(g, new T.Group(), x, y, z, yaw)
  made.add(new T.Mesh(shape, [plain, plain, face, plain, plain, plain]))
  // Each mouth is folded over and sewn shut, with the twine's tail left loose.
  for (const e of [-1, 1]) {
    box(made, [e * .166, .011, 0], [.022, .009, .2], plain)
    for (let k = 0; k < 10; k++) rod(made, [e * .16, .017, -.09 + k * .02], [e * .174, .017, -.079 + k * .02], .0016, '#7a2a1e', 4)
  }
  wire(made, [[.168, .017, .099], [.186, .01, .113], [.19, -.022, .118]], .0016, '#7a2a1e')
}

export function riceSacks(g: T.Group, r: () => number) {
  const wood = reclaimed(1)
  // The pallet: three bearers and their slats.
  for (const x of [.68, 1.07, 1.46]) box(g, [x, .014, -.8], [.05, .028, .3], wood)
  for (let i = 0; i < 4; i++) box(g, [1.07, .037, -.915 + i * .077], [.84, .018, .062], wood)

  for (const [i, [x, y, z]] of ([[.86, .17, -.8], [1.25, .165, -.81], [1.05, .37, -.81]] as const).entries())
    sack(g, [x, y, z], [.15, .22, .12], [Math.PI / 2, 0, Math.PI / 2 + (r() - .5) * .2], i + 1)
  for (const [i, [x, y, z, yaw]] of ([[.8, .28, -.775, .12], [.815, .36, -.785, -.08], [1.04, .47, -.79, -.05], [1.07, .552, -.8, .14]] as const).entries())
    filledBag(g, i, x, y, z, yaw)

  // Grain that has leaked from a seam on to the pallet and the floor.
  const spill = new T.InstancedMesh(new T.OctahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: '#e2dcc4', roughness: .7 }), 260)
  const spot = new T.Object3D(), q = random(4021)
  for (let i = 0; i < 260; i++) {
    const near = q() * q()
    spot.position.set(.7 + (q() - .5) * near * .34, i % 2 ? .048 : .004, -.66 + (q() - .5) * near * .12 + (i % 2 ? -.04 : .05))
    spot.rotation.set(0, q() * 6.3, 0)
    spot.scale.set(.0042, .0016, .0017)
    spot.updateMatrix()
    spill.setMatrixAt(i, spot.matrix)
  }
  spill.raycast = () => {}
  g.add(spill)
}
