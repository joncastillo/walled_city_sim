// The small things that collect in a shared washroom, added in code round the Blender parts: a latch and coat hook on
// the door, cut newspaper on a nail, a pail handle, wet floor, soot webs at the vent. All inferred.
import * as T from 'three'
import { box, random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'

type Cell = { west: number, east: number, north: number, south: number }

let wet: T.MeshStandardMaterial | undefined, web: T.MeshBasicMaterial | undefined
function puddle() {
  return wet ??= new T.MeshStandardMaterial({ color: '#121410', roughness: .06, metalness: .2, transparent: true, depthWrite: false, alphaMap: canvasMap(128, 128, c => {
    const r = random(931)
    c.fillStyle = '#000'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 40; i++) {
      const a = r() * 6.3, far = r() * r() * 46, size = 5 + r() * 18
      c.fillStyle = 'rgba(255,255,255,.3)'
      c.beginPath()
      c.ellipse(64 + Math.cos(a) * far, 64 + Math.sin(a) * far, size, size * (.4 + r() * .6), a, 0, 7)
      c.fill()
    }
  }) })
}
function cobweb() {
  return web ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, opacity: .55, map: canvasMap(256, 256, c => {
    const r = random(77)
    c.strokeStyle = '#b8b2a2'
    c.lineWidth = .9
    for (let i = 0; i < 46; i++) {
      c.beginPath()
      c.moveTo(r() * 90, 0)
      c.quadraticCurveTo(r() * 120, r() * 120, 0, r() * 190)
      c.stroke()
    }
  }) })
}

export function toiletExtras(g: T.Object3D, t: Cell, floor: number, seed: number) {
  const made = new T.Group(), r = random(seed * 53 + 11), mid = (t.west + t.east) / 2
  const iron = aged('#5a3e2c'), tin = new T.MeshStandardMaterial({ color: '#9a9c94', metalness: .7, roughness: .4 })
  // Water lies round the drain and by the pail.
  for (const [x, z, wide] of [[mid + .06, t.south - .5, .5], [t.west + .24, t.south - .36, .34], [t.east - .28, t.north + .5, .38]] as const) {
    const pool = new T.Mesh(new T.PlaneGeometry(wide, wide * .8), puddle())
    pool.rotation.set(-Math.PI / 2, 0, r() * 6)
    pool.position.set(x, floor + .006 + r() * .001, z)
    made.add(pool)
  }
  // Squares cut from old newspaper, spiked on a nail beside the pan.
  const print = ['#cfc8b2', '#bfb69c', '#d8d2c0']
  for (let i = 0; i < 6; i++) {
    const sheet = box(made, [t.west + .045 + i * .0016, floor + .72 - i * .006, t.south - .5], [.0012, .13, .12], print[i % 3])
    sheet.rotation.x = (r() - .5) * .3
    for (let k = 0; k < 5; k++) box(made, [t.west + .047 + i * .0016, floor + .75 - k * .018, t.south - .5], [.0004, .004, .08], '#58544a').rotation.x = sheet.rotation.x
  }
  rod(made, [t.west + .02, floor + .775, t.south - .5], [t.west + .07, floor + .78, t.south - .5], .003, iron, 6)
  // A sliver of soap in a rusted wire rack under the shower rose.
  for (let k = 0; k < 5; k++) rod(made, [t.east - .12, floor + 1.05, t.south - .24 + k * .025], [t.east - .02, floor + 1.05, t.south - .24 + k * .025], .0025, iron, 5)
  rod(made, [t.east - .12, floor + 1.065, t.south - .245], [t.east - .12, floor + 1.065, t.south - .135], .003, iron, 5)
  box(made, [t.east - .07, floor + 1.066, t.south - .19], [.062, .024, .042], '#c9a43c').rotation.y = .3
  // A washcloth over a nail.
  const cloth = new T.PlaneGeometry(.16, .3, 8, 10), at = cloth.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), v = .15 - at.getY(i)
    at.setXYZ(i, u * (.45 + v * 2), at.getY(i), Math.sin(u * 80 + v * 7) * .013 * Math.min(1, v * 7))
  }
  cloth.computeVertexNormals()
  const towel = new T.Mesh(cloth, new T.MeshStandardMaterial({ color: ['#a89a88', '#7d8c8a', '#b08a7a'][seed % 3], roughness: 1, side: T.DoubleSide }))
  towel.position.set(t.west + .04, floor + 1.34, t.south - .7)
  towel.rotation.y = Math.PI / 2
  made.add(towel)
  rod(made, [t.west + .01, floor + 1.495, t.south - .7], [t.west + .065, floor + 1.5, t.south - .7], .004, iron, 6)
  // The pail's wire handle laid over its rim, with a wooden grip.
  wire(made, [[t.west + .2 - .14, floor + .27, t.south - .38], [t.west + .2 - .08, floor + .29, t.south - .25], [t.west + .2 + .08, floor + .29, t.south - .25], [t.west + .2 + .14, floor + .27, t.south - .38]], .004, '#6a6a62')
  rod(made, [t.west + .17, floor + .295, t.south - .245], [t.west + .23, floor + .295, t.south - .245], .011, '#7a5a34', 8)
  // Rusted angle brackets under the cistern and a knotted end on its pull.
  for (const x of [mid - .14, mid + .14]) {
    rod(made, [x, floor + 1.94, t.south - .14], [x, floor + 1.94, t.south], .007, iron, 6)
    rod(made, [x, floor + 1.94, t.south - .12], [x, floor + 1.82, t.south], .006, iron, 6)
  }
  rod(made, [mid + .17, floor + 1.14, t.south - .15], [mid + .17, floor + 1.21, t.south - .15], .014, '#6a4a2a', 10)
  // The waste pipe under the basin, with its bend.
  wire(made, [[t.east - .2, floor + .66, t.north + .36], [t.east - .2, floor + .52, t.north + .36], [t.east - .12, floor + .46, t.north + .36], [t.east - .01, floor + .47, t.north + .36]], .02, '#77796e')
  // A mug and a comb on a tin shelf above the basin.
  box(made, [t.east - .055, floor + 1.16, t.north + .36], [.09, .006, .26], tin)
  rod(made, [t.east - .06, floor + 1.163, t.north + .3], [t.east - .06, floor + 1.24, t.north + .3], .032, '#3a6a7a', 14)
  rod(made, [t.east - .065, floor + 1.2, t.north + .3], [t.east - .05, floor + 1.31, t.north + .288], .004, '#b8342a', 6)
  box(made, [t.east - .06, floor + 1.168, t.north + .42], [.03, .006, .11], '#241c16')
  // Soot and web gathered at the vent.
  for (const [x, flip] of [[mid - .16, 0], [mid + .16, 1]] as const) {
    const net = new T.Mesh(new T.PlaneGeometry(.2, .2), cobweb())
    net.position.set(x, floor + 2.46, t.south - .02)
    net.rotation.y = flip ? Math.PI : 0
    made.add(net)
  }
  // Flex tacked across the ceiling to a china block.
  wire(made, [[t.west + .02, floor + 2.6, t.north + .3], [mid - .2, floor + 2.585, t.north + .42], [mid, floor + 2.6, (t.north + t.south) / 2]], .005, '#201c18')
  made.traverse(o => { o.userData.excludeFromBake = true })
  g.add(made)
}
