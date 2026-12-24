import * as T from 'three'
import { box, random, rod, wire } from '../../../engine/objects'
import { drawerTop } from '../../../components/household/plastic-drawers/top-things'
import { greensBasket } from '../../../components/household/cooking-things'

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

const extras: Record<string, (g: T.Object3D, at: T.Box3) => void> = {
  'mei-bed': (g, at) => slippers(g, -.3, at.max.z + .08, '#8e2f26', .2),
  'mei-bunk': (g, at) => {
    // A school satchel hung by its strap from the end post.
    const x = at.max.x - .12, z = at.max.z + .035
    wire(g, [[x - .09, .88, z - .02], [x, 1.14, z - .02], [x + .09, .88, z - .02]], .006, '#3a2a1c')
    box(g, [x, .79, z], [.26, .2, .085], '#2f4a6a')
    box(g, [x, .84, z + .046], [.262, .11, .012], '#263c58')
    for (const s of [-1, 1]) box(g, [x + s * .07, .8, z + .056], [.022, .08, .006], '#b59a58')
  },
  'mei-bedcurtain': (g, at) => {
    // The cord that ties the curtain back, with its tassel.
    const x = at.max.x - .08, z = at.max.z + .012
    wire(g, [[x - .14, 1.12, z - .02], [x - .05, 1.07, z + .015], [x + .03, 1.12, z - .01]], .007, '#c9a24a')
    for (let i = 0; i < 7; i++) wire(g, [[x - .05, 1.07, z + .018], [x - .06 + i * .004, .98, z + .02]], .0022, '#c9a24a')
  },
  'mei-fan': g => {
    // Thin ribbons tied low on the guard stream out to show the fan is running.
    for (const [i, x] of [-.07, .06].entries()) {
      const ribbon = new T.PlaneGeometry(.011, .3, 1, 30), at = ribbon.attributes.position
      for (let k = 0; k < at.count; k++) {
        const t = .5 - at.getY(k) / .3, twist = Math.sin(t * 11 + i * 2), across = at.getX(k)
        at.setXYZ(k, x + t * t * (.05 + i * .05) + .012 * t * Math.sin(t * 15 + i) + across * Math.cos(twist),
          1.874 - t * .1 - t * t * .06 + .008 * t * Math.sin(t * 19 + i * 3) + across * Math.sin(twist), .247 + t * .34)
      }
      ribbon.computeVertexNormals()
      g.add(new T.Mesh(ribbon, new T.MeshLambertMaterial({ color: i ? '#e2c23a' : '#c9372c', emissive: i ? '#382f0c' : '#300c08', side: T.DoubleSide })))
    }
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
    const things = drawerTop()
    things.position.y = at.max.y - .006
    g.add(things)
  },
  'mei-kitchen': (g, at) => {
    // Greens and roots in a flat basket set down in front of the stove.
    const greens = greensBasket()
    greens.position.set(.2, 0, at.max.z + .09)
    g.add(greens)
  },
  'mei-ceilingfan': (g, at) => {
    const y = at.min.y
    wire(g, [[.09, y + .1, 0], [.092, y - .02, 0], [.095, y - .14, 0]], .0012, '#6a6456')
    ball(g, .008, '#6a5a38', .095, y - .147, 0)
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
