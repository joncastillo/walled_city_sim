// The doctor's white coat and a towel on their peg rail. Both are modelled in Blender for the building's other clinic
// (tools-project/blender/b1/clinic-small.py); this one adds what wearing them has left on the cloth and the wall, and a
// stethoscope hung by the coat. All of it is inferred: no photograph shows them. A plain cloth stands in where the
// models are not loaded, as in the walking check.
import * as T from 'three'
import { b1Part } from '../../architecture/b1-parts'
import { cloth, flat, Parts, type XYZ } from '../../props/parts'
import { shade } from './kit'

// This face of the washroom block is turned from the lamp, and the pale cloth on it read as black: give the cotton,
// linen and towel back the little light the walls throw on them. The library finishes glow by a flat colour, since
// their pictures are not colour pictures; the coat's own cotton glows by its picture.
const glow: Record<string, [color: string, strength: number]> = {
  'small-cotton': ['#ffffff', .085], 'small-linen': ['#cfc9b6', .07], 'small-pink': ['#b98a80', .09],
}
const lifted = new Map<string, T.Material>()

// Where hands, neck and floor dust have marked the cloth: [x, y, half width, half height, colour it turns, how much],
// in the part's own frame (clinic-small.py: the coat hangs about x -.18, its collar at y 1.84 and its hem at .83).
type Mark = [x: number, y: number, rx: number, ry: number, tint: string, amount: number]
const marks: Record<string, Mark[]> = {
  'small-cotton': [
    // The collar, yellowed by the neck, and the two cuffs.
    [-.18, 1.79, .09, .085, '#d9bd7e', .75], [-.37, 1.09, .07, .06, '#8d7a5c', .75], [.01, 1.09, .07, .06, '#8d7a5c', .75],
    // Hands going into the pockets, and the creases at the elbows.
    [-.28, 1.17, .065, .03, '#94826a', .7], [-.08, 1.17, .065, .03, '#94826a', .7], [-.355, 1.38, .045, .06, '#b0a186', .45], [-.005, 1.38, .045, .06, '#b0a186', .45],
    // Ink where the pen leaks, and iodine splashed down the front.
    [-.1, 1.51, .018, .022, '#414f8c', .8], [-.11, 1.36, .024, .026, '#a8702c', .8], [-.085, 1.315, .015, .018, '#a8702c', .7], [-.135, 1.29, .012, .014, '#a8702c', .7],
  ],
  'small-pink': [[.2, 1.36, .14, .13, '#7c5c50', .6], [.19, 1.6, .05, .07, '#94766a', .45]],
}

function soil(mesh: T.Mesh, list: Mark[], frame: T.Matrix4) {
  const shape = mesh.geometry = mesh.geometry.clone()
  const at = shape.getAttribute('position'), colours = new Float32Array(at.count * 3)
  const to = new T.Matrix4().multiplyMatrices(frame, mesh.matrixWorld), p = new T.Vector3()
  const colour = new T.Color(), tint = new T.Color(), dust = new T.Color('#8a7a62')
  const tints = list.map(m => new T.Color(m[4]))
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i).applyMatrix4(to)
    // Broken up, so that no mark has a drawn outline.
    const grain = Math.sin(p.x * 131 + Math.sin(p.y * 57) * 2) * Math.sin(p.y * 89 + p.z * 173)
    colour.setRGB(1, 1, 1)
    list.forEach(([x, y, rx, ry, , amount], k) => {
      const far = Math.hypot((p.x - x) / rx, (p.y - y) / ry) + grain * .22
      if (far < 1) colour.lerp(tint.copy(tints[k]), amount * Math.min(1, (1 - far) * 1.8))
    })
    // Dust gathers towards the hem, unevenly.
    const low = T.MathUtils.clamp((1.02 - p.y) / .19, 0, 1)
    colour.lerp(dust, Math.max(0, low * (.6 + .35 * grain)))
    colour.multiplyScalar(1 - .045 * (1 + grain))
    colour.toArray(colours, i * 3)
  }
  shape.setAttribute('color', new T.BufferAttribute(colours, 3))
}

function finishCloth(o: T.Object3D) {
  o.updateMatrixWorld(true)
  const frame = o.matrixWorld.clone().invert()
  o.traverse(part => {
    const mesh = part as T.Mesh, m = mesh.material as T.MeshStandardMaterial | undefined
    const tone = m && Object.keys(glow).find(name => m.name.startsWith(name))
    if (!m || !tone) return
    const worn = marks[tone]
    if (worn) soil(mesh, worn, frame)
    let made = lifted.get(m.uuid) as T.MeshStandardMaterial | undefined
    if (!made) {
      made = m.clone()
      // Copying a standard material drops its defines, and with them the cloth's weave (materials/grain.ts).
      ;(made as { defines?: object }).defines = { ...(m as { defines?: object }).defines }
      made.onBeforeCompile = m.onBeforeCompile
      made.customProgramCacheKey = m.customProgramCacheKey
      made.vertexColors = !!worn
      made.emissive.set(glow[tone][0])
      made.emissiveMap = tone === 'small-cotton' ? m.map : null
      made.emissiveIntensity = glow[tone][1]
      lifted.set(m.uuid, made)
    }
    mesh.material = made
  })
}

// A stethoscope slung over the coat's peg: the chest piece hangs down one side, the two ear tubes down the other.
// Each length of tube is laid on whatever the cloth under it does, found by looking straight back at the coat.
function stethoscope(under: T.Object3D) {
  under.updateMatrixWorld(true)
  const ray = new T.Raycaster(), back = new T.Vector3(0, 0, -1)
  const front = (x: number, y: number) => {
    ray.set(new T.Vector3(x, y, 1), back)
    const hit = ray.intersectObject(under, true)[0]
    return hit ? hit.point.z : .07
  }
  const p = new Parts()
  const rubber = flat('#252220', .48), chrome = flat('#c3c5bf', .28, .85), face = flat('#d8d4c4', .35)
  // Points down the coat, resting on it. Rubber is stiff: it rides over the folds rather than dipping into each one,
  // so each point stands as high as the highest near it, eased into its neighbours.
  const lay = (path: [number, number][], r: number) => {
    const points = path.flatMap(([x, y], i) => {
      const [nx, ny] = path[i + 1] ?? [x, y], steps = i < path.length - 1 ? Math.max(1, Math.ceil(Math.hypot(nx - x, ny - y) / .022)) : 1
      return Array.from({ length: steps }, (_, k): [number, number] => [x + (nx - x) * k / steps, y + (ny - y) * k / steps])
    })
    const near = (list: number[], i: number) => list.slice(Math.max(0, i - 2), i + 3)
    const high = points.map(([u, v]) => Math.max(front(u - .007, v), front(u, v), front(u + .007, v)))
    const ridden = high.map((_, i) => Math.max(...near(high, i)))
    return points.map(([u, v], i): XYZ => [u, v, near(ridden, i).reduce((a, b) => a + b, 0) / near(ridden, i).length + r + .0015])
  }
  const r = .0052
  // Over the peg, behind its knob.
  const over: XYZ[] = [[-.196, 1.842, .083], [-.19, 1.86, .07], [-.172, 1.861, .069], [-.163, 1.843, .083]]
  const chest = lay([[-.208, 1.78], [-.226, 1.68], [-.236, 1.56], [-.232, 1.45], [-.224, 1.4]], r)
  const ears = lay([[-.154, 1.78], [-.146, 1.69], [-.149, 1.61], [-.152, 1.57]], r)
  p.cord(rubber, [...[...chest].reverse(), ...over, ...ears], r)
  // The chest piece: its stem, bell and pale diaphragm in a bright rim.
  const end = chest[chest.length - 1], disc = (radius: number, deep: number) => new T.CylinderGeometry(radius, radius, deep, 24).rotateX(Math.PI / 2)
  // It lies flat on the highest cloth under any part of its rim.
  const x = end[0] + .002, y = end[1] - .04
  const head: XYZ = [x, y, Math.max(...[[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [.7, .7], [-.7, -.7], [.7, -.7], [-.7, .7]].map(([i, j]) => front(x + i * .024, y + j * .024))) + .006]
  p.bar(chrome, end, [head[0], head[1] + .016, head[2]], .0048)
  p.add(chrome, disc(.024, .009), head)
  p.add(chrome, new T.TorusGeometry(.0215, .0028, 8, 28), [head[0], head[1], head[2] + .0048])
  p.add(face, disc(.019, .0015), [head[0], head[1], head[2] + .005])
  // The fork: two sprung chrome tubes, bent in at the tips to their black ear pieces.
  const fork = ears[ears.length - 1]
  p.ball(rubber, [.017, .024, .014], fork)
  for (const side of [-1, 1]) {
    const tube = lay([[fork[0] + side * .015, 1.53], [fork[0] + side * .019, 1.48], [fork[0] + side * .017, 1.45], [fork[0] + side * .008, 1.432]], .0028)
    p.cord(chrome, [fork, ...tube], .0028)
    p.ball(rubber, [.011, .013, .011], tube[tube.length - 1], 10)
  }
  const g = p.group()
  g.traverse(o => { if (o instanceof T.Mesh) o.castShadow = o.receiveShadow = true })
  return g
}

export function coat() {
  const g = new T.Group(), hung = new T.Group()
  // The rail is screwed flat to the plaster: stand it just clear of it.
  hung.position.z = .002
  if (!b1Part(hung, 'coat')) {
    const plain = new T.Mesh(cloth(.42, 1, 3, .02), flat('#d9d6ca', .95))
    plain.position.set(-.18, 1.84, .06)
    hung.add(plain)
  }
  finishCloth(hung)
  // Where the hem and sleeves have brushed the limewash grey, and the shade the cloth throws on it.
  const rubbed = shade('#4a4030', .55, .6, 1.2, true, 15)
  rubbed.position.set(-.14, 1.3, .0012)
  const behind = shade('#0e0a06', .7, .5, 1.05, true, 16)
  behind.position.set(-.15, 1.33, .0016)
  // The dark line under the rail, where it meets the wall and dust settles.
  const seat = shade('#120d08', .8, .66, .075, true, 18)
  seat.position.set(.015, 1.797, .002)
  g.add(rubbed, behind, seat, hung, stethoscope(hung))
  return g
}
