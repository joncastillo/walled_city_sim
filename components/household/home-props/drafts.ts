// 10/F furniture cleaned from shape drafts by tools-project/blender/b1/draft-props.py. The file holds shapes and
// material names; the names are matched here to the modelled furniture's own materials or to painted maps.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { painted, paintedMap } from '../../../materials/painted'
import { wallBags } from '../hung-bags'
import { grime } from '../../../engine/objects'
import url from './home-props-drafts.glb?url'
import longtableUrl from './room-props-longtable.glb?url'

// Keyed by the name a room module uses. Only drafts that beat the code-built piece in the game are listed.
const kept = ['almirah', 'studydesk', 'shoerack', 'washtub', 'stool', 'sink', 'oven', 'tv']
export const draftProps = new Map<string, T.Object3D>()

export async function loadDraftProps(shared: Iterable<T.Object3D>) {
  if (draftProps.size) return
  const known = new Map<string, T.Material>()
  for (const prop of shared) prop.traverse(o => { if (o instanceof T.Mesh) for (const m of [o.material].flat()) known.set(m.name, m) })
  const own: Record<string, T.Material> = { 'draft-screen': new T.MeshStandardMaterial({ map: paintedMap('zinc', 'color'), color: '#1c262a', roughness: .45 }) }
  draftProps.set('table', foldingSet(known))
  draftProps.set('bags', wallBags())
  const { scene } = await new GLTFLoader().loadAsync(url)
  for (const prop of [...scene.children]) {
    prop.traverse(o => {
      if (!(o instanceof T.Mesh)) return
      const name = (o.material as T.Material).name
      o.material = own[name] ?? known.get(name) ?? o.material
    })
    const name = prop.name === 'xstool' ? 'stool' : prop.name
    if (kept.includes(name)) draftProps.set(name, prop)
  }
  // The long altar table's frame alone; 8/F keeps the offerings of the modelled piece on it (interiors/b1-dressing.ts).
  const [table] = (await new GLTFLoader().loadAsync(longtableUrl)).scene.children
  draftProps.set('longtable-body', table)
}

// The round folding table laid for tea: a rimmed top, crossed tube legs with rubber feet, pot, bowls and chopsticks.
// Matches the size of the modelled 'xtable' it replaces (.64 across, .695 high).
function foldingSet(known: Map<string, T.Material>) {
  const g = new T.Group(), flat = (color: string, roughness = .6, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness, map: grime })
  const top = painted('barecement', '#ffffff').clone()
  top.map = paintedMap('rosewood', 'color'); top.normalMap = null; top.roughnessMap = null; top.roughness = .38; top.color.set('#e8cdb0')
  const edge = known.get('darkwood') ?? flat('#4a2a18'), iron = flat('#35332e', .45, .6), white = flat('#e6e4da', .2), blue = flat('#35547a', .35), cane = flat('#b8965a'), tea = flat('#4a2a0c', .1)
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const m = new T.Mesh(geometry, material); m.position.set(x, y, z); g.add(m); return m
  }
  const lathe = (profile: number[][], sides = 20) => new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), sides)
  const stick = (a: T.Vector3, b: T.Vector3, r: number, material: T.Material) => {
    const m = add(new T.CylinderGeometry(r, r, a.distanceTo(b), 10), material, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize())
  }
  add(lathe([[0, .668], [.308, .668], [.318, .674], [.32, .686], [.314, .694], [.305, .695]], 48), edge, 0, 0, 0)
  add(new T.CircleGeometry(.306, 48).rotateX(-Math.PI / 2), top, 0, .6952, 0)
  for (const x of [-.2, .2]) for (const s of [-1, 1]) {
    stick(new T.Vector3(x + s * .006, .012, -s * .2), new T.Vector3(x + s * .006, .668, s * .2), .012, iron)
    add(new T.CylinderGeometry(.017, .019, .022, 10), edge, x + s * .006, .011, -s * .2)
  }
  stick(new T.Vector3(-.2, .34, 0), new T.Vector3(.2, .34, 0), .008, iron)
  // Enamel teapot with its lid, spout and cane handle.
  const pot = [-.08, .695, .05] as const
  add(lathe([[0, 0], [.04, 0], [.058, .02], [.062, .055], [.05, .085], [.032, .096], [0, .098]]), white, ...pot)
  add(new T.TorusGeometry(.056, .003, 6, 28).rotateX(Math.PI / 2), blue, pot[0], pot[1] + .068, pot[2])
  add(new T.SphereGeometry(.012, 12, 8), blue, pot[0], pot[1] + .108, pot[2])
  stick(new T.Vector3(pot[0] + .05, pot[1] + .035, pot[2]), new T.Vector3(pot[0] + .11, pot[1] + .085, pot[2]), .009, white)
  add(new T.TorusGeometry(.056, .006, 8, 20, Math.PI), cane, pot[0], pot[1] + .088, pot[2])
  for (const [x, z] of [[.12, .07], [.05, -.13], [-.15, -.09]]) {
    add(lathe([[0, .004], [.016, .004], [.017, 0], [.022, 0], [.022, .006], [.038, .024], [.045, .042], [.042, .043], [.034, .026], [.018, .01], [0, .009]]), white, x, .695, z)
    add(new T.TorusGeometry(.0435, .0018, 5, 28).rotateX(Math.PI / 2), blue, x, .737, z)
    add(new T.CircleGeometry(.029, 24).rotateX(-Math.PI / 2), tea, x, .718, z)
  }
  for (const s of [0, .016]) stick(new T.Vector3(.15 + s, .699, -.08), new T.Vector3(.215 + s, .699, .12), .0032, cane)
  return g
}
