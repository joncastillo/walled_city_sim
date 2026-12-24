// The small things that collect in a painted shared washroom, added in code round the Blender parts: cut newspaper on a
// nail, a washcloth and tin shelf, wet floor, soot webs at the vent and, where no lamp is fitted, a bare bulb. All
// inferred.
import * as T from 'three'
import { box, glow, random, rod, wire } from '../../../../engine/objects'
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

export function toiletExtras(g: T.Object3D, t: Cell, floor: number, seed: number, unlit: boolean) {
  const made = new T.Group(), r = random(seed * 53 + 11), mid = (t.west + t.east) / 2
  const iron = aged('#5a3e2c'), tin = new T.MeshStandardMaterial({ color: '#9a9c94', metalness: .7, roughness: .4 })
  // The faces of the walls, which stand inside the toilet's own lines.
  const w = t.west + .055, e = t.east - .055
  // Water lies round the drain and by the pail, on the raised floor.
  for (const [x, z, wide] of [[mid + .06, t.south - .5, .5], [t.west + .24, t.south - .36, .34], [t.east - .28, t.north + .5, .38]] as const) {
    const pool = new T.Mesh(new T.PlaneGeometry(wide, wide * .8), puddle())
    pool.rotation.set(-Math.PI / 2, 0, r() * 6)
    pool.position.set(x, floor + .052 + r() * .001, z)
    made.add(pool)
  }
  // Squares cut from old newspaper, spiked on a nail beside the pan.
  const print = ['#aaa38c', '#9c9379', '#b3ac97']
  for (let i = 0; i < 6; i++) {
    const sheet = box(made, [w + .004 + i * .0016, floor + .72 - i * .006, t.south - .5], [.0012, .13, .12], print[i % 3])
    sheet.rotation.x = (r() - .5) * .3
    for (let k = 0; k < 5; k++) box(made, [w + .006 + i * .0016, floor + .75 - k * .018, t.south - .5], [.0004, .004, .08], '#46433a').rotation.x = sheet.rotation.x
  }
  rod(made, [w, floor + .775, t.south - .5], [w + .035, floor + .78, t.south - .5], .003, iron, 6)
  // A washcloth over a nail.
  const cloth = new T.PlaneGeometry(.16, .3, 8, 10), at = cloth.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), v = .15 - at.getY(i)
    at.setXYZ(i, u * (.45 + v * 2), at.getY(i), Math.sin(u * 80 + v * 7) * .013 * Math.min(1, v * 7))
  }
  cloth.computeVertexNormals()
  const towel = new T.Mesh(cloth, new T.MeshStandardMaterial({ color: ['#8d7f6c', '#5f7472', '#8e655a'][seed % 3], roughness: 1, side: T.DoubleSide }))
  towel.position.set(w + .022, floor + 1.34, t.south - .7)
  towel.rotation.y = Math.PI / 2
  made.add(towel)
  rod(made, [w, floor + 1.495, t.south - .7], [w + .045, floor + 1.5, t.south - .7], .004, iron, 6)
  // A mug and a comb on a tin shelf by the door end of the basin wall, on two wire stays.
  const shelf = t.north + .14
  box(made, [e - .045, floor + 1.2, shelf], [.09, .006, .16], tin)
  for (const s of [-1, 1]) rod(made, [e - .08, floor + 1.198, shelf + s * .06], [e, floor + 1.13, shelf + s * .06], .003, iron, 5)
  rod(made, [e - .05, floor + 1.203, shelf - .03], [e - .05, floor + 1.28, shelf - .03], .03, '#2f5260', 14)
  rod(made, [e - .052, floor + 1.24, shelf - .03], [e - .04, floor + 1.35, shelf - .045], .004, '#8e2c24', 6)
  box(made, [e - .048, floor + 1.208, shelf + .045], [.028, .006, .07], '#241c16')
  // Soot and web gathered at the vent.
  for (const [x, flip] of [[mid - .16, 0], [mid + .16, 1]] as const) {
    const net = new T.Mesh(new T.PlaneGeometry(.2, .2), cobweb())
    net.position.set(x, floor + 2.46, t.south - .02)
    net.rotation.y = flip ? Math.PI : 0
    made.add(net)
  }
  made.traverse(o => { o.userData.excludeFromBake = true })
  g.add(made)
  if (!unlit) return
  // A china rose, flex and bare bulb under the ceiling.
  const bare = new T.Group()
  const z = (t.north + t.south) / 2
  rod(bare, [mid, floor + 2.498, z], [mid, floor + 2.514, z], .036, '#b9b2a0', 16)
  wire(bare, [[mid, floor + 2.5, z], [mid + .01, floor + 2.38, z], [mid, floor + 2.27, z]], .004, '#201c18')
  rod(bare, [mid, floor + 2.232, z], [mid, floor + 2.28, z], .021, '#2c2118', 12)
  const bulb = new T.Mesh(new T.SphereGeometry(.033, 14, 12), glow('#ffdc9a', 1.6))
  bulb.position.set(mid, floor + 2.2, z)
  bare.add(bulb)
  bare.traverse(o => { o.userData.excludeFromBake = true })
  g.add(bare)
}
