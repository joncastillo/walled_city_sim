import * as T from 'three'
import { box, random, rod, wire } from '../../../engine/objects'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'

// Small lived-in things added to Mei's pieces, each placed from the piece's own size. Back is -Z.
export function meiExtras(kind: string, piece: T.Object3D) {
  const add = extras[kind]
  if (add) add(piece, new T.Box3().setFromObject(piece))
}

const ball = (g: T.Object3D, r: number, color: string, x: number, y: number, z: number) => {
  const mesh = new T.Mesh(new T.SphereGeometry(r, 10, 8), new T.MeshLambertMaterial({ color }))
  mesh.position.set(x, y, z)
  g.add(mesh)
  return mesh
}

function slippers(g: T.Object3D, x: number, z: number, strap: string, yaw: number) {
  for (const s of [-1, 1]) {
    const pair = new T.Group()
    pair.position.set(x + s * .065, 0, z + s * .012)
    pair.rotation.y = yaw + s * .16
    g.add(pair)
    ball(pair, 1, '#c9b48a', 0, .012, 0).scale.set(.047, .012, .115)
    wire(pair, [[-.04, .018, .035], [0, .05, .025], [.04, .018, .035]], .008, strap)
  }
}

// A school satchel of blue vinyl hung by its strap from a nail on the end post: rounded body, stitched flap,
// two buckled tabs and a name card.
function satchel(g: T.Object3D, x: number, z: number) {
  const vinyl = new T.MeshStandardMaterial({ color: '#2b476a', roughness: .42, map: scuffed() })
  const flap = new T.MeshStandardMaterial({ color: '#243a57', roughness: .38, map: scuffed() })
  const metal = new T.MeshStandardMaterial({ color: '#c0a768', metalness: .85, roughness: .32 })
  const thread = new T.MeshStandardMaterial({ color: '#b9b4a0', roughness: .8 })
  const put = (geometry: T.BufferGeometry, material: T.Material, px: number, py: number, pz: number) => {
    const m = new T.Mesh(geometry, material)
    m.position.set(px, py, pz)
    g.add(m)
    return m
  }
  put(new RoundedBoxGeometry(.26, .2, .085, 3, .028), vinyl, x, .79, z)
  // The flap folds over the top and hangs with rounded corners.
  const shape = new T.Shape()
  shape.moveTo(-.132, .062)
  shape.lineTo(.132, .062)
  shape.lineTo(.132, -.028)
  shape.quadraticCurveTo(.132, -.055, .1, -.057)
  shape.quadraticCurveTo(0, -.066, -.1, -.057)
  shape.quadraticCurveTo(-.132, -.055, -.132, -.028)
  put(new T.ExtrudeGeometry(shape, { depth: .008, bevelThickness: .004, bevelSize: .004, bevelSegments: 2 }), flap, x, .83, z + .042)
  put(new RoundedBoxGeometry(.264, .016, .092, 2, .007), flap, x, .892, z + .006)
  for (let i = 0; i < 24; i++) put(new T.BoxGeometry(.006, .0016, .001), thread, x - .115 + i * .01, .783 + .006 * ((i - 11.5) / 11.5) ** 2, z + .055)
  for (const s of [-1, 1]) {
    put(new RoundedBoxGeometry(.024, .085, .006, 2, .0028), vinyl, x + s * .068, .79, z + .058)
    put(new T.TorusGeometry(.013, .0028, 6, 4).rotateZ(Math.PI / 4), metal, x + s * .068, .771, z + .063)
    put(new T.CylinderGeometry(.0018, .0018, .024, 6), metal, x + s * .068, .776, z + .064)
    put(new T.TorusGeometry(.011, .0025, 6, 12).rotateY(Math.PI / 2), metal, x + s * .1, .9, z)
  }
  put(new T.BoxGeometry(.06, .032, .002), thread, x, .835, z + .056)
  put(new T.BoxGeometry(.04, .003, .001), flap, x, .838, z + .0575)
  const strap = new T.CatmullRomCurve3([[-.1, .9, 0], [-.07, 1.02, -.012], [-.012, 1.136, -.02], [0, 1.144, -.02], [.012, 1.136, -.02], [.07, 1.02, -.012], [.1, .9, 0]].map(([px, py, pz]) => new T.Vector3(x + px, py, z + pz)))
  put(new T.TubeGeometry(strap, 40, .0065, 6), flap, 0, 0, 0)
  put(new T.CylinderGeometry(.006, .006, .05, 8).rotateX(Math.PI / 2), metal, x, 1.134, z - .035)
}
let scuffs: T.Texture | undefined
function scuffed() {
  return scuffs ??= canvasMap(128, 128, c => {
    const r = random(311)
    c.fillStyle = '#e8e8e8'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 260; i++) { c.fillStyle = r() < .5 ? 'rgba(20,16,12,.18)' : 'rgba(255,255,255,.4)'; c.fillRect(r() * 128, r() * 128, 1 + r() * 9, 1) }
    for (let i = 0; i < 20; i++) { c.fillStyle = 'rgba(40,30,20,.12)'; c.beginPath(); c.ellipse(r() * 128, r() * 128, 3 + r() * 14, 2 + r() * 9, r() * 3, 0, 7); c.fill() }
  })
}

const extras: Record<string, (g: T.Object3D, at: T.Box3) => void> = {
  'mei-bed': (g, at) => slippers(g, -.3, at.max.z + .08, '#8e2f26', .2),
  'mei-bunk': (g, at) => {
    satchel(g, at.max.x - .12, at.max.z + .035)
  },
  'mei-bedcurtain': (g, at) => {
    // The cord that ties the curtain back, with its tassel.
    const x = at.max.x - .08, z = at.max.z + .012
    wire(g, [[x - .14, 1.12, z - .02], [x - .05, 1.07, z + .015], [x + .03, 1.12, z - .01]], .007, '#c9a24a')
    for (let i = 0; i < 7; i++) wire(g, [[x - .05, 1.07, z + .018], [x - .06 + i * .004, .98, z + .02]], .0022, '#c9a24a')
  },
  'mei-fan': g => {
    // Ribbons tied to the guard to show the fan is running.
    for (const [i, x] of [-.07, .06].entries())
      wire(g, [[x, 1.9, .39], [x + .02, 1.83, .46], [x + .06 + i * .03, 1.79, .55], [x + .07 + i * .05, 1.73, .62]], .006, i ? '#e2c23a' : '#c9372c')
  },
  'mei-bags': g => {
    // A string net of oranges on its own nail.
    const x = .24, y = 1.42, z = .075
    box(g, [x, y + .27, .02], [.014, .014, .04], '#4a3a2a')
    const r = random(77)
    for (let i = 0; i < 6; i++) ball(g, .042, i % 2 ? '#d9791f' : '#e08a2a', x + (i % 3 - 1) * .05 * (i < 3 ? .7 : 1), y + (i < 3 ? 0 : .062) + r() * .012, z + (r() - .5) * .03)
    for (const s of [-.085, -.03, .03, .085]) wire(g, [[x, y + .27, .045], [x + s, y + .08, z + .035], [x + s * .5, y - .045, z + .02], [x, y - .055, z]], .0018, '#a8322a')
  },
  'mei-drawers2': (g, at) => {
    const y = at.max.y
    box(g, [-.08, y + .07, -.02], [.11, .14, .014], '#7a5a34')
    box(g, [-.08, y + .07, -.011], [.085, .11, .004], '#c9bfa2')
    ball(g, .018, '#4a3a30', -.08, y + .085, -.008).scale.z = .15
    rod(g, [.09, y, 0], [.09, y + .085, 0], .045, '#3f6a5a', 14)
    rod(g, [.09, y + .085, 0], [.09, y + .098, 0], .048, '#b59a58', 14)
  },
  'mei-kitchen': (g, at) => {
    // Greens and roots in a flat basket set down in front of the stove.
    const x = .2, z = at.max.z + .09
    rod(g, [x, 0, z], [x, .06, z], .15, '#a8854a', 18)
    for (let i = 0; i < 9; i++) ball(g, .05, ['#4f7a34', '#6b9440', '#d9d2b0', '#b5532a'][i % 4], x + Math.cos(i * 2.4) * .08, .075, z + Math.sin(i * 2.4) * .08).scale.set(1.3, .7, .8)
  },
  'mei-ceilingfan': (g, at) => {
    const y = at.min.y
    wire(g, [[.09, y + .1, 0], [.092, y - .02, 0], [.095, y - .14, 0]], .0012, '#6a6456')
    ball(g, .008, '#6a5a38', .095, y - .147, 0)
  },
  'mei-cage': (g, at) => {
    const x = at.min.x + .22, y = at.min.y + .45, z = at.max.z - .12
    rod(g, [x, y, z], [x, y + .12, z], .075, '#a86448', 14)
    for (let i = 0; i < 12; i++) ball(g, .035, i % 2 ? '#4f6b3a' : '#5c7a40', x + Math.cos(i * 2.4) * .07, y + .14 + (i % 4) * .03, z + Math.sin(i * 2.4) * .06).scale.y = .5
  },
  highshelf: (g, at) => {
    // A coil of washing line and a folded paper fan left on top.
    const y = at.max.y
    for (let i = 0; i < 4; i++) {
      const coil = new T.Mesh(new T.TorusGeometry(.085 - i * .006, .009, 6, 20), new T.MeshLambertMaterial({ color: '#b9a878' }))
      coil.rotation.x = Math.PI / 2
      coil.position.set(.22, y + .01 + i * .016, (at.min.z + at.max.z) / 2)
      g.add(coil)
    }
  },
  sacks: (g, at) => {
    // Rice spilt at the foot of the sacks, and the slippers kept under the ladder.
    const r = random(503)
    const grain = new T.MeshLambertMaterial({ color: '#d8d0b4' })
    const grains = new T.InstancedMesh(new T.BoxGeometry(.009, .004, .004), grain, 240), o = new T.Object3D()
    for (let i = 0; i < 240; i++) {
      const a = r() * 6.28, d = r() * r() * .2
      o.position.set(Math.cos(a) * d, .003 + r() * .004, at.max.z + .06 + Math.sin(a) * d * .6)
      o.rotation.y = r() * 3
      o.updateMatrix()
      grains.setMatrixAt(i, o.matrix)
    }
    g.add(grains)
    slippers(g, at.max.x + .12, at.max.z + .12, '#35508a', -.5)
  },
}
