import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// The black bakelite call box a store hung over its own sign (after P28): a waisted case with a raised face, a round
// badge, a line of small characters and the line's number, and the cords it hangs by. Invented wear: dust, rubbed edges.
// The back of the case sits on z = 0, the middle of the case at the origin, the front towards +z.

// The case outline, wider at the shoulders than at the foot.
function outline(width: number, height: number) {
  const w = width / 2, h = height / 2, s = new T.Shape(), r = width * .16
  s.moveTo(-w * .88 + r, -h)
  s.lineTo(w * .88 - r, -h)
  s.quadraticCurveTo(w * .88, -h, w * .89, -h + r)
  s.lineTo(w, h - r)
  s.quadraticCurveTo(w, h, w - r, h)
  s.lineTo(-w + r, h)
  s.quadraticCurveTo(-w, h, -w, h - r)
  s.lineTo(-w * .89, -h + r)
  s.quadraticCurveTo(-w * .88, -h, -w * .88 + r, -h)
  return s
}

function slab(shape: T.Shape, depth: number, bevel: number, material: T.Material) {
  return new T.Mesh(new T.ExtrudeGeometry(shape, { depth, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 8 }), material)
}

// White paint filled into the moulding, chipped, with finger wear round it.
function lettering(number: string) {
  const map = canvasMap(256, 448, c => {
    const r = random(5138)
    c.clearRect(0, 0, 256, 448)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    // A round pale badge in the middle and one line of small gold-white characters under it.
    c.fillStyle = '#b9ae92'
    c.beginPath()
    c.arc(128, 196, 22, 0, 6.3)
    c.fill()
    c.fillStyle = '#17130f'
    c.beginPath()
    c.arc(128, 196, 14, 0, 6.3)
    c.fill()
    c.fillStyle = '#d8cfae'
    c.font = '700 48px "Noto Serif CJK TC","PMingLiU",serif'
    c.fillText('公用電話', 128, 330, 210)
    c.font = '700 30px "Courier New",monospace'
    c.fillText([...number].join(' '), 128, 384, 200)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 900; i++) c.fillRect(r() * 256, r() * 448, 1 + r() * 3, 1 + r() * 3)
    c.globalCompositeOperation = 'source-over'
    for (let i = 0; i < 260; i++) {
      c.fillStyle = '#b8a88a24'
      c.fillRect(r() * 256, r() ** 3 * 448, 1 + r() * 2, 1 + r() * 2)
    }
  })
  return new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .6, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .12 })
}

// `drop` is how far above the case its cords are fixed.
export function callBox(number = '5138', width = .21, height = .36, drop = .17) {
  const g = new T.Group()
  const bake = new T.MeshPhongMaterial({ color: '#040404', specular: '#0a0a09', shininess: 60 })
  const face = new T.MeshPhongMaterial({ color: '#070706', specular: '#060605', shininess: 25 })
  const steel = new T.MeshStandardMaterial({ color: '#6a6458', roughness: .4, metalness: .8 })
  const flex = new T.MeshStandardMaterial({ color: '#100e0c', roughness: .7 })
  const add = (mesh: T.Mesh, x = 0, y = 0, z = 0) => {
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    g.add(mesh)
    return mesh
  }
  const back = .008, deep = .052
  add(slab(outline(width - back * 2, height - back * 2), deep, back, bake), 0, 0, back)
  const front = deep + back * 2
  add(slab(outline(width * .76, height * .84), .006, .004, face), 0, 0, front)
  add(new T.Mesh(new T.PlaneGeometry(width * .74, width * .74 * 448 / 256), lettering(number)), 0, 0, front + .0105).castShadow = false
  // The small round maker's badge above the lettering.
  add(new T.Mesh(new T.CylinderGeometry(width * .09, width * .09, .004, 18).rotateX(Math.PI / 2), steel), 0, height * .33, front + .012)
  add(new T.Mesh(new T.TorusGeometry(width * .062, .0016, 6, 18), bake), 0, height * .33, front + .0142)
  for (const y of [height * .462, -height * .462]) add(new T.Mesh(new T.CylinderGeometry(.006, .006, .006, 10).rotateX(Math.PI / 2), steel), 0, y, front)
  // A strap eye on top, the cord it hangs by and the line that loops away beside it.
  add(new T.Mesh(new T.TorusGeometry(.012, .0032, 8, 16), steel), 0, height / 2 + .01, deep / 2)
  const cord = (points: [number, number, number][], radius: number) =>
    add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), 24, radius, 6), flex))
  const top = height / 2
  cord([[-.004, top + .02, deep / 2], [-.008, top + drop * .5, .022], [-.012, top + drop, .012]], .0028)
  cord([[.004, top + .02, deep / 2], [.008, top + drop * .5, .022], [.01, top + drop, .012]], .0028)
  cord([[width * .26, top - .006, deep * .6], [width * .42, top + .05, .05], [width * .6, top + drop * .55, .03], [width * .5, top + drop, .012]], .0045)
  // The nail the cords are tied off on.
  add(new T.Mesh(new T.CylinderGeometry(.009, .009, .03, 10).rotateX(Math.PI / 2), steel), 0, top + drop, .015)
  return g
}
