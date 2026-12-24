import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, rod, wire } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Polished black bakelite, a little lifted from black so its shoulders catch the light.
let bakelite: T.Material, chrome: T.Material, dialCard: T.Material
function finishes() {
  bakelite ??= new T.MeshStandardMaterial({ color: '#3c423e', roughness: .26, metalness: .2, envMapIntensity: 1.1 })
  chrome ??= new T.MeshStandardMaterial({ color: '#b9b6a8', roughness: .3, metalness: .8 })
  dialCard ??= new T.MeshStandardMaterial({ roughness: .55, map: canvasMap(256, 256, c => {
    c.fillStyle = '#d9cfae'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#211c14'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 26px sans-serif'
    // The dial is read from the front, where the foot of this picture lies: every line is turned to suit.
    const upright = (text: string, x: number, y: number) => {
      c.save(); c.translate(x, y); c.rotate(Math.PI); c.fillText(text, 0, 0); c.restore()
    }
    for (let i = 0; i < 10; i++) {
      const a = .35 + i * .5
      upright(String((i + 1) % 10), 128 + Math.cos(a) * 95, 128 + Math.sin(a) * 95)
    }
    c.strokeStyle = '#7a2418'
    c.lineWidth = 3
    c.beginPath(); c.arc(128, 128, 46, 0, 7); c.stroke()
    c.font = '20px sans-serif'
    upright('3-821', 128, 138)
    upright('457', 128, 114)
  }) })
}

const moulded = new Map<string, T.Material>()
// A set moulded in a colour of its own, as the telephone company also lent them out.
function plastic(color: string) {
  if (!moulded.has(color)) moulded.set(color, new T.MeshStandardMaterial({ color, roughness: .34, envMapIntensity: .8 }))
  return moulded.get(color)!
}

// Origin on the surface under the middle of the body. About 0.22 x 0.17 x 0.22 m. Black unless a colour is given.
export function telephone(g: T.Group, x: number, y: number, z: number, keypad=false, color?: string) {
  finishes()
  const body = color ? plastic(color) : bakelite
  const base = new T.Group()
  g.add(base)
  base.position.set(x, y, z)
  base.rotation.y = Math.PI - .42
  const add = (geometry: T.BufferGeometry, material: T.Material, px: number, py: number, pz: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(px, py, pz)
    base.add(mesh)
    return mesh
  }
  // The body narrows towards the top and its front slopes down to the dial.
  const shell = new RoundedBoxGeometry(.205, .09, .209, 5, .026), at = shell.attributes.position
  for (let i = 0; i < at.count; i++) {
    const up = at.getY(i) / .09 + .5, pz = at.getZ(i)
    const front = Math.max(0, -pz / .1045)
    at.setXYZ(i, at.getX(i) * (1 - .17 * up), at.getY(i) - up * front * .026, pz * (1 - .1 * up))
  }
  shell.computeVertexNormals()
  add(shell, body, 0, .052, 0)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod(base, [sx * .08, 0, sz * .082], [sx * .08, .008, sz * .082], .011, '#171512', 10)
  const face = new T.Group()
  face.position.set(0, .0855, -.03)
  face.rotation.x = -.27
  base.add(face)
  if (keypad) {
    box(face, [0, .004, 0], [.11, .008, .12], chrome)
    for (let i = 0; i < 12; i++) {
      const key = new T.Mesh(new RoundedBoxGeometry(.022, .012, .02, 2, .004), dialCard)
      key.position.set((i % 3 - 1) * .029, .012, Math.floor(i / 3) * .027 - .04)
      face.add(key)
    }
  } else {
    rod(face, [0, 0, 0], [0, .006, 0], .072, chrome, 40)
    const card = new T.Mesh(new T.CircleGeometry(.067, 40).rotateX(-Math.PI / 2), dialCard)
    card.position.y = .0068
    face.add(card)
    // The finger wheel is a ring with ten holes, so the figures show through.
    const wheel = new T.Shape().absarc(0, 0, .064, 0, Math.PI * 2, false)
    wheel.holes.push(new T.Path().absarc(0, 0, .033, 0, Math.PI * 2, true))
    for (let i = 0; i < 10; i++) {
      const a = .35 + i * .5
      wheel.holes.push(new T.Path().absarc(Math.cos(a) * .049, -Math.sin(a) * .049, .0105, 0, Math.PI * 2, true))
    }
    const plate = new T.ExtrudeGeometry(wheel, { depth: .004, bevelEnabled: true, bevelSize: .0012, bevelThickness: .0012, curveSegments: 14 }).rotateX(-Math.PI / 2)
    const finger = new T.Mesh(plate, chrome)
    finger.position.y = .0095
    face.add(finger)
    rod(face, [.058, .013, .033], [.038, .016, .022], .0028, chrome, 8)
  }
  // Two forked rests carry the handset, whose cups hang over them.
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) rod(base, [s * .055, .09, .06 + k * .016], [s * .062, .135, .06 + k * .025], .008, body, 10)
    const cup = new T.LatheGeometry([[0, 0], [.036, .001], [.04, .008], [.037, .018], [.024, .03], [.018, .046], [0, .05]].map(([a, b]) => new T.Vector2(a, b)), 28)
    add(cup, body, s * .1, .118, .066).rotation.z = s * .22
    add(new T.TorusGeometry(.026, .0022, 6, 28).rotateX(Math.PI / 2), chrome, s * .1, .119, .066)
  }
  // Ear and mouth pieces are screwed caps pierced with holes.
  for (const s of [-1, 1]) {
    const cap = new T.Group()
    cap.position.set(s * .1, .1178, .066)
    cap.rotation.z = s * .22
    base.add(cap)
    rod(cap, [0, -.0022, 0], [0, 0, 0], .0225, body, 24)
    for (let i = 0; i < 7; i++) {
      const a = i / 6 * Math.PI * 2, out = i < 6 ? .012 : 0
      rod(cap, [Math.cos(a) * out, -.0026, Math.sin(a) * out], [Math.cos(a) * out, -.0021, Math.sin(a) * out], .0028, '#0d0c0b', 8)
    }
  }
  const bar = new T.CatmullRomCurve3([[-.102, .158, .066], [-.07, .182, .066], [0, .19, .066], [.07, .182, .066], [.102, .158, .066]].map(p => new T.Vector3(...p as [number, number, number])))
  add(new T.TubeGeometry(bar, 30, .018, 14), body, 0, 0, 0)
  for (const s of [-1, 1]) add(new T.SphereGeometry(.0195, 14, 10), body, s * .102, .158, .066)
  // Coiled handset cord, lying in a loop beside the body.
  const path = new T.CatmullRomCurve3([[.112, .14, .07], [.155, .07, .085], [.165, .012, .11], [.12, .009, .158], [.06, .009, .148], [.045, .03, .11]]
    .map(p => new T.Vector3(...p as [number, number, number])))
  const coil: [number, number, number][] = []
  const turns = 46, steps = turns * 8
  for (let i = 0; i <= steps; i++) {
    const u = i / steps, p = path.getPointAt(u), t = path.getTangentAt(u), a = u * turns * Math.PI * 2
    const side = new T.Vector3(0, 1, 0).cross(t).normalize(), up = t.clone().cross(side)
    const r = .0075 * Math.min(1, Math.min(u, 1 - u) * 14 + .25)
    p.addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r)
    coil.push([p.x, Math.max(.003, p.y), p.z])
  }
  const cord = new T.TubeGeometry(new T.CatmullRomCurve3(coil.map(p => new T.Vector3(...p))), steps, .0021, 5)
  add(cord, body, 0, 0, 0)
  wire(base, [[0, .03, .1], [-.02, .006, .14], [-.07, .004, .15]], .0035, '#231e1a')
  return base
}
