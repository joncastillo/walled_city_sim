// The two at city2's wrapping bench: a girl on a stool who keeps wrapping and looks round at whoever is in the
// lane, and a woman standing beyond her twisting a paper round a piece with a bent brass tool. Both face the
// wall at +x of their own frame, as the bench does. Call loadPeople(true) first.
import * as T from 'three'
import { person, type Person } from '.'
import { onDraw } from '../room-people/live'
import { hand, handTurn, plant } from './pose'
import { describe, onlyBody } from '../../../../engine/entities'

const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c) }
const paper = new T.MeshStandardMaterial({ color: '#efd9d4', emissive: '#3a2c2a', roughness: .5 })
const brass = new T.MeshStandardMaterial({ color: '#d0aa50', metalness: .8, roughness: .28 })

// Black and white bands round the girl's arms down to just past the elbow, painted by how far from the shoulder
// a point lies, over whichever of her meshes covers it. The loose top is also let out a little, so her skin stays under it.
function stripe(child: Person) {
  child.model.updateMatrixWorld(true)
  const reach = child.bones.elbowL.position.length() + .11
  child.model.traverse(o => {
    const mesh = o as T.SkinnedMesh
    if (!mesh.isSkinnedMesh || !/(Top|Limbs|jacket)$/.test(mesh.name)) return
    const geometry = mesh.geometry.clone(), index = geometry.getAttribute('skinIndex'), weight = geometry.getAttribute('skinWeight')
    const points = geometry.getAttribute('position'), along = new Float32Array(points.count), arm = new Float32Array(points.count)
    const shoulders = (['L', 'R'] as const).map(side => mesh.worldToLocal(child.bones[`arm${side}`].getWorldPosition(new T.Vector3())))
    const p = new T.Vector3()
    for (let i = 0; i < points.count; i++) {
      for (let k = 0; k < 4; k++) if (/^(arm|elbow|hand)/.test(mesh.skeleton.bones[index.getComponent(i, k)]?.name ?? '')) arm[i] += weight.getComponent(i, k)
      p.fromBufferAttribute(points, i)
      along[i] = Math.min(...shoulders.map(s => s.distanceTo(p)))
    }
    geometry.setAttribute('armed', new T.BufferAttribute(arm, 1))
    geometry.setAttribute('along', new T.BufferAttribute(along, 1))
    mesh.geometry = geometry
    const material = (mesh.material as T.MeshStandardMaterial).clone()
    material.onBeforeCompile = shader => {
      shader.vertexShader = 'attribute float armed;\nattribute float along;\nvarying float vArmed;\nvarying float vAlong;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          vArmed = armed; vAlong = along;
          transformed += normal * ${mesh.name === 'jacket' ? '.01' : '.0'};`)
      shader.fragmentShader = 'varying float vArmed;\nvarying float vAlong;\n' + shader.fragmentShader.replace('#include <map_fragment>',
        `#include <map_fragment>
          bool sleeved = vArmed > .45 && vAlong < ${reach.toFixed(3)};
          if (sleeved) diffuseColor.rgb = vec3(mix(.72, .018, step(.5, fract(vAlong / .034))));`)
        // The fill light these figures carry would grey the dark bands, so the sleeves go without it. The hands keep it.
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n          if (sleeved) totalEmissiveRadiance = vec3(0.0);')
    }
    material.customProgramCacheKey = () => 'striped-sleeves' + reach.toFixed(3) + mesh.name.endsWith('jacket')
    mesh.material = material
  })
}

function figure(who: 'mum' | 'clerk', what: string, size: number, clothes: Parameters<typeof person>[1], x: number, z: number, yaw: number) {
  const g = new T.Group(), self = person(who, clothes)
  self.model.position.set(x, 0, z)
  self.model.scale.setScalar(size)
  self.model.rotation.y = yaw
  g.add(self.model)
  onlyBody(self.model)
  describe(g, 'person', what)
  return { g, self }
}

// Short permed hair: tight curls massed over the crown, sides and nape, clear of the face. The head faces -Z.
function perm(head: T.Object3D) {
  const curl = new T.TorusGeometry(.0065, .0028, 5, 9), hair = new T.MeshStandardMaterial({ color: '#0e0b0a', roughness: .6 })
  const count = 1100, mesh = new T.InstancedMesh(curl, hair, count), o = new T.Object3D(), way = new T.Vector3()
  let seed = 11, made = 0
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  while (made < count) {
    way.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1)
    const l = way.length()
    if (l > 1 || l < .2) continue
    way.divideScalar(l)
    // Nothing over the face or under the jaw.
    if (way.y < -.45 || way.z < -.25 && way.y < .62 || Math.abs(way.x) > .7 && way.y < .15 && way.z < .35) continue
    o.position.set(way.x * .088, .085 + way.y * .1, .008 + way.z * .1)
    o.rotation.set(r() * 3, r() * 3, r() * 3)
    o.scale.setScalar(.8 + r() * .6)
    o.updateMatrix()
    mesh.setMatrixAt(made++, o.matrix)
  }
  mesh.computeBoundingSphere()
  head.add(mesh)
}

// World places and hand turns from the figure's own frame.
function frame(g: T.Object3D) {
  const q = new T.Quaternion()
  return {
    at: (x: number, y: number, z: number, out = new T.Vector3()) => g.localToWorld(out.set(x, y, z)),
    turn: (side: 'L' | 'R', fingers: T.Vector3Tuple, palm: T.Vector3Tuple) => {
      g.getWorldQuaternion(q)
      return handTurn(side, new T.Vector3(...fingers).applyQuaternion(q), new T.Vector3(...palm).applyQuaternion(q))
    },
    yaw: () => new T.Euler().setFromQuaternion(g.getWorldQuaternion(q), 'YXZ').y,
  }
}

// seat: the height of her stool. reach and high: where her hands work, ahead of her and above the floor. The
// defaults fit the .62 m bench of packing-wrappers.ts.
// Her white trousers turned up in a thick fold above her black shoes.
function turnedCuffs(child: Person) {
  const cloth = new T.MeshStandardMaterial({ color: '#dcd9d0', roughness: .95, side: T.DoubleSide })
  for (const side of ['L', 'R'] as const) {
    const ankle = child.bones[`ankle${side}`], shin = ankle.parent!, long = ankle.position.length(), way = ankle.position.clone().normalize()
    // A lathe's own +y is turned to run down the shin: the fold swells a little and both edges roll in.
    const profile = [[.05, -.028], [.059, -.022], [.061, 0], [.06, .022], [.054, .028]].map(([r, y]) => new T.Vector2(r, y))
    const fold = new T.Mesh(new T.LatheGeometry(profile, 24), cloth)
    fold.position.copy(way).multiplyScalar(long * .9)
    fold.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), way)
    shin.add(fold)
  }
}

export function wrappingGirl({ seat = .4, reach = .31, high = .725 } = {}) {
  const x = -.07, z = .04
  const { g, self } = figure('mum', 'girl wrapping sweets', .84, { top: '#eeece4', jacket: '#eceae2', bottom: '#e6e4dc', shoes: '#121010', face: 'wrapping-girl' }, x, z, -Math.PI / 2)
  const { bones } = self, { at, turn, yaw } = frame(g)
  // A child's head is large for the body.
  bones.head.scale.setScalar(1.09)
  g.updateMatrixWorld(true)
  stripe(self)
  const ankle = bones.ankleL.getWorldPosition(new T.Vector3()).y
  turnedCuffs(self)
  const piece = new T.Mesh(new T.IcosahedronGeometry(.017, 1), paper)
  piece.scale.set(1.3, .8, 1)
  const bangle = new T.Mesh(new T.TorusGeometry(.029, .0042, 8, 20).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#d8d0c0', roughness: .3 }))
  bangle.position.y = .04
  bones.handR.add(bangle)
  g.add(piece)
  const target = new T.Vector3(), L = new T.Vector3(), R = new T.Vector3()
  onDraw(g, (time, dt) => {
    bones.hips.position.y = seat + .088
    bones.torso.rotation.set(-.12, 0, 0)
    g.updateMatrixWorld(true)
    // Feet under the bench, one drawn a little back.
    plant(bones, 'L', at(x + .3, ankle + .015, z - .11, target), yaw() - Math.PI / 2)
    plant(bones, 'R', at(x + .24, ankle + .05, z + .09, target), yaw() - Math.PI / 2 - .2)
    // Mostly her head is down over the tray; now and then she looks round to the street, as in the photo.
    const beat = (time + 4) % 17, round = ease(beat / .9) * ease((8 - beat) / .9)
    bones.torso.rotation.y = -.3 * round
    bones.neck.rotation.set(-.12 * (1 - round), -.4 * round, 0)
    bones.head.rotation.set(-.3 * (1 - round), -.68 * round, -.08 * round)
    g.updateMatrixWorld(true)
    const work = Math.sin(time * 5.2) * .008, busy = Math.max(0, Math.sin(time * 1.3))
    at(reach, high + work * busy, z - .055, L)
    at(reach + .015, high - .007 - work * busy, z + .055, R)
    hand(bones, 'L', L, turn('L', [.85, -.2, .45], [.1, -.8, .55]), .55)
    hand(bones, 'R', R, turn('R', [.85, -.2, -.45], [.1, -.8, -.55]), .7)
    self.close('L', .55)
    self.close('R', .62)
    piece.position.copy(g.worldToLocal(L.add(R).multiplyScalar(.5))).y -= .004
    self.update(time, dt)
  })
  return g
}

function woman() {
  const x = -.01, z = -.72
  const { g, self } = figure('clerk', 'woman wrapping sweets', .98, { jacket: '#aeadce', bottom: '#34508c', shoes: '#1a1614', face: 'wrapping-woman' }, x, z, -2.0)
  const { bones } = self, { at, turn } = frame(g)
  perm(bones.head)
  const piece = new T.Mesh(new T.IcosahedronGeometry(.018, 1), paper)
  const tool = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(
    [[-.085, 0, 0], [-.02, .006, 0], [.025, .002, 0], [.05, -.014, 0], [.046, -.032, 0]].map(p => new T.Vector3(...p))), 24, .0046, 7), brass)
  const stud = new T.Mesh(new T.SphereGeometry(.0045, 10, 8), new T.MeshStandardMaterial({ color: '#efe6cc', metalness: .5, roughness: .2 }))
  g.add(piece, tool)
  g.updateMatrixWorld(true)
  // The stud in the lobe on the side the lane sees.
  bones.head.add(stud)
  bones.head.worldToLocal(stud.position.copy(bones.head.getWorldPosition(new T.Vector3())).add(new T.Vector3(.0, .062, -.005)))
  stud.position.x += .098
  const L = new T.Vector3(), R = new T.Vector3()
  onDraw(g, (time, dt) => {
    bones.torso.rotation.set(-.2 + .012 * Math.sin(time * 1.4), 0, 0)
    bones.neck.rotation.set(-.16, 0, 0)
    bones.head.rotation.set(-.3 + .04 * Math.sin(time * .6), .06 * Math.sin(time * .37), 0)
    g.updateMatrixWorld(true)
    // A twist of the wrist every second or so, then the piece is dropped and another taken.
    const t = time % 3.1, twirl = Math.sin(t * 9) * ease(t / .3) * ease((1.8 - t) / .3)
    at(.29, .925, -.565, L)
    at(.265 + .006 * twirl, .935, -.66 + .006 * twirl, R)
    hand(bones, 'L', L, turn('L', [.75, -.25, .6], [.1, -.85, -.5]), .7)
    hand(bones, 'R', R, turn('R', [.95, -.25, .15], [0, -.3 + .35 * twirl, .95]), .8)
    self.close('L', .6)
    self.close('R', .7)
    // The tool in the near hand, its bent end over the piece held in the other.
    tool.position.copy(g.worldToLocal(L)).y += .022
    tool.rotation.set(.3 * twirl, 2.1, -.25)
    piece.position.copy(g.worldToLocal(R)).y += .012
    self.update(time, dt)
  })
  return g
}

export function wrappersCrew() {
  return [wrappingGirl(), woman()]
}
