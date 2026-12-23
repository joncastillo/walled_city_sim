// Small working parts and wear added to the modelled furnishings, in each piece's own frame: back to -Z, floor at y 0.
// Positions follow tools-project/blender/trade-props.py.
import * as T from 'three'

const finish = new Map<string, T.MeshStandardMaterial>()
function skin(color: string, roughness = .6, metalness = 0, opacity = 1) {
  const key = [color, roughness, metalness, opacity].join()
  if (!finish.has(key)) finish.set(key, new T.MeshStandardMaterial({ color, roughness, metalness, transparent: opacity < 1, opacity, depthWrite: opacity === 1, side: T.DoubleSide }))
  return finish.get(key)!
}
const chrome = () => skin('#aeb2b0', .25, .85)
type V = [number, number, number]
function add(to: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: V, turn: V = [0, 0, 0]) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  mesh.rotation.set(...turn)
  to.add(mesh)
  return mesh
}
const box = (to: T.Object3D, size: V, material: T.Material, at: V, turn?: V) => add(to, new T.BoxGeometry(...size), material, at, turn)
const ball = (to: T.Object3D, r: number, material: T.Material, at: V) => add(to, new T.SphereGeometry(r, 10, 8), material, at)
const ring = (to: T.Object3D, r: number, thick: number, material: T.Material, at: V, turn: V = [Math.PI / 2, 0, 0]) => add(to, new T.TorusGeometry(r, thick, 6, 28), material, at, turn)
function tube(to: T.Object3D, points: V[], r: number, material: T.Material) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', .2)
  return add(to, new T.TubeGeometry(curve, points.length * 8, r, 6), material, [0, 0, 0])
}

const fittings: Record<string, (g: T.Object3D) => void> = {
  pedsink(g) {
    for (const x of [-.14, .14]) {
      add(g, new T.CylinderGeometry(.018, .024, .055, 10), chrome(), [x, .925, .07])
      tube(g, [[x, .945, .07], [x, .965, .1], [x, .95, .14]], .011, chrome())
      box(g, [.07, .012, .016], chrome(), [x, .975, .07])
      box(g, [.016, .012, .06], chrome(), [x, .975, .07])
    }
    tube(g, [[0, 1.0, .06], [.05, .93, .12], [.08, .9, .2], [.06, .9, .27]], .0035, chrome())
    add(g, new T.CylinderGeometry(.026, .022, .014, 14), skin('#1b1a18', .7), [.06, .905, .275])
    box(g, [.075, .028, .048], skin('#c9a860', .35), [-.22, .905, .26], [0, .3, 0])
    box(g, [.022, .2, .003], skin('#8a5a2c', .5, 0, .55), [-.13, 1.06, .062])
  },
  stool(g) {
    const bounds = new T.Box3().setFromObject(g), size = bounds.getSize(new T.Vector3()), mid = bounds.getCenter(new T.Vector3())
    const r = Math.min(size.x, size.z) / 2, top = bounds.max.y, wood = skin('#5c3a22', .55)
    ring(g, r * .93, .011, skin('#8a6238', .4), [mid.x, top - .012, mid.z])
    ring(g, r * .7, .009, wood, [mid.x, bounds.min.y + size.y * .3, mid.z])
    for (const a of [Math.PI / 4, -Math.PI / 4]) box(g, [r * 1.35, .018, .018], wood, [mid.x, bounds.min.y + size.y * .48, mid.z], [0, a, 0])
  },
}

export function fittingDetail(piece: T.Object3D, kind: string) {
  fittings[kind]?.(piece)
}
