// The salon barber's cast shirt runs all the way to his hands. Replace the lower
// sleeves with a continuous roll and forearm, sharing both moving edges.
import * as T from 'three'
import type { Person } from '../../../../components/characters/people'
import { handTone } from '../../../../components/characters/people/finish'
import type { Joint } from '../../../../components/characters/people/skeleton'

type Part = T.SkinnedMesh<T.BufferGeometry, T.MeshPhysicalMaterial>
const point = (g: T.BufferGeometry, i: number) => new T.Vector3().fromBufferAttribute(g.attributes.position, i)

// UV seams have two indices for one point. Cancel paired edges by position.
function openEdges(g: T.BufferGeometry) {
  const count = g.attributes.position.count, unique = new Map<string, number>()
  const keys = Array.from({ length: count }, (_, i) => {
    const key = point(g, i).toArray().join()
    if (!unique.has(key)) unique.set(key, i)
    return unique.get(key)!
  })
  const edges = new Map<number, number>()
  const index = g.index!.array
  for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = index[i + k], b = index[i + (k + 1) % 3]
    const key = Math.min(keys[a], keys[b]) * count + Math.max(keys[a], keys[b])
    if (!edges.delete(key)) edges.set(key, a)
  }
  return [...edges.values()]
}

function trim(g: T.BufferGeometry, remove: (p: T.Vector3) => boolean) {
  const cut = Array.from({ length: g.attributes.position.count }, (_, i) => remove(point(g, i)))
  const triangles = g.index!.array, keep: number[] = []
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i], b = triangles[i + 1], c = triangles[i + 2]
    if (!cut[a] && !cut[b] && !cut[c]) keep.push(a, b, c)
  }
  g.setIndex(keep)
}

// Join two rings in increasing angle order, even where the vertex counts differ.
function stitch(faces: number[], a: number[], b: number[]) {
  let i = 0, j = 0
  while (i < a.length || j < b.length) {
    const u = a[i % a.length], v = b[j % b.length]
    if ((i + 1) / a.length <= (j + 1) / b.length) faces.push(u, a[++i % a.length], v)
    else faces.push(u, b[++j % b.length], v)
  }
}

export function fitSleeves({ model, bones }: Person) {
  const top = model.getObjectByName('barberTop') as Part
  const hands = model.getObjectByName('barberLimbs') as Part
  const joints = hands.skeleton.bones.map(b => b.name as Joint)
  const tone = handTone(hands.geometry, hands.material.map!, joints)
  if (!tone) return
  const skin = tone
  const shirt = top.geometry.clone()
  const faces: number[] = [], positions: number[] = [], colors: number[] = []
  const indices: number[] = [], weights: number[] = []
  const arms = (['L', 'R'] as const).map(side => {
    const elbow = top.skeleton.bones.indexOf(bones[`elbow${side}`])
    const local = top.skeleton.boneInverses[elbow]
    return { elbow, local, side }
  })
  // Cut between two existing loops of the cast mesh, 89 mm below the elbow.
  function nearArm(p: T.Vector3, from: number, to: number) {
    return arms.some(({ local }) => {
      const v = p.clone().applyMatrix4(local)
      return -v.y > from && -v.y < to && Math.hypot(v.x, v.z) < .095
    })
  }
  trim(shirt, p => nearArm(p, .089, .29))
  // The first four hand loops turn inwards under the original shirt cuff.
  const palms = hands.geometry.clone()
  for (let k = 0; k < 4; k++) {
    const lip = new Set(openEdges(palms).map(i => point(palms, i)).filter(p => nearArm(p, .22, .27))
      .map(p => p.toArray().join()))
    trim(palms, p => lip.has(p.toArray().join()))
  }
  const cuffs = openEdges(shirt), wrists = openEdges(palms)
  const seams = new Map<string, number>()
  const cloth = top.material.color.clone().multiplyScalar(.78)
  for (const { elbow, local, side } of arms) {
    const hand = top.skeleton.bones.indexOf(bones[`hand${side}`])
    const world = local.clone().invert()
    // Copy the weights too, so the joins stay closed when the wrist turns.
    function edge(part: Part, geometry: T.BufferGeometry, rim: number[], y: number, color: T.Color) {
      const { skinIndex, skinWeight } = geometry.attributes
      return rim.map(i => {
        const p = point(geometry, i).applyMatrix4(local)
        return { i, p, angle: Math.atan2(p.z, p.x) }
      }).filter(({ p }) => Math.abs(p.y - y) < .025 && Math.hypot(p.x, p.z) < .08)
        .sort((a, b) => a.angle - b.angle).map(({ i }) => {
          const id = positions.length / 3
          positions.push(...point(geometry, i).toArray())
          colors.push(...color.toArray())
          for (let k = 0; k < 4; k++) {
            const joint = part.skeleton.bones[skinIndex.getComponent(i, k)]
            indices.push(top.skeleton.bones.indexOf(joint))
            weights.push(skinWeight.getComponent(i, k))
          }
          if (part === hands) seams.set(point(geometry, i).toArray().join(), id)
          return id
        })
    }
    let last = edge(top, shirt, cuffs, -.072, cloth)
    const end = edge(hands, palms, wrists, -.263, skin.clone().multiplyScalar(1.12))
    if (last.length !== 17 || end.length !== 22) return
    // Dimensions in mm along the elbow axis. The folded edge wanders a little
    // around the arm and casts a narrow dark band on the skin below.
    function ring(at: number, radius: number, shade: number, fabric = true) {
      const next: number[] = []
      for (let i = 0; i < 32; i++) {
        const a = Math.PI * (i / 16 - .98), phase = side === 'L' ? .6 : 2
        const fold = Math.sin(a * 5 + phase + at * .04) + .55 * Math.cos(a * 9 - at * .06)
        const drift = 3 * Math.sin(a + phase) + 1.2 * Math.sin(3 * a)
        const t = T.MathUtils.smoothstep(at, 125, 245)
        const r = radius + (fabric ? 1.45 * fold : .6 * Math.cos(3 * a + t))
        const x = r * (.96 - .19 * t) * Math.cos(a) + (side === 'L' ? 3 : -3)
        const z = r * (1 + .08 * t) * Math.sin(a) - 4 + 8 * t
        const p = new T.Vector3(x, -at - drift * (1 - t), z).multiplyScalar(.001).applyMatrix4(world)
        next.push(positions.length / 3)
        positions.push(...p.toArray())
        const color = (fabric ? cloth : skin).clone().multiplyScalar(shade * (1 + (fabric ? .045 : .025) * fold))
        colors.push(...color.toArray())
        const bend = .48 * T.MathUtils.smoothstep(at, 215, 255)
        indices.push(elbow, hand, 0, 0)
        weights.push(1 - bend, bend, 0, 0)
      }
      stitch(faces, last, next)
      last = next
    }
    ring(85, 49, .73)
    ring(86, 53, .93)
    ring(89, 55, 1.08)
    ring(96, 54, 1)
    ring(99, 52, .7)
    ring(100, 54, .92)
    ring(103, 55, 1.08)
    ring(116, 52, 1)
    ring(119, 51, 1.07)
    ring(121, 49, .9)
    ring(121, 44, .53)
    ring(120, 40, .44, false)
    ring(126, 40, .82, false)
    ring(141, 39, .98, false)
    ring(166, 36, 1, false)
    ring(195, 31, 1, false)
    ring(219, 27, 1, false)
    ring(233, 27, 1.04, false)
    ring(246, 28, 1.09, false)
    stitch(faces, last, end)
  }
  top.geometry = shirt
  hands.geometry = palms
  const geometry = new T.BufferGeometry()
  geometry.setIndex(faces)
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
  geometry.computeVertexNormals()
  // The old normals still point into the cuff. Share the forearm normals at the join.
  for (let i = 0; i < palms.attributes.position.count; i++) {
    const id = seams.get(point(palms, i).toArray().join())
    if (id === undefined) continue
    const n = new T.Vector3().fromBufferAttribute(geometry.attributes.normal, id)
    palms.attributes.normal.setXYZ(i, n.x, n.y, n.z)
  }
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .77 })
  // Keep fine grain fixed to the unposed surface as the arms move.
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 restPoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nrestPoint = position;')
    shader.fragmentShader = 'varying vec3 restPoint;\n' + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 cell = fract(floor(restPoint * 1050.) * vec3(.1031, .11369, .13787));
      cell += dot(cell, cell.yzx + 19.19);
      float grain = fract((cell.x + cell.y) * cell.z) - .5;
      float mottling = sin(restPoint.y * 312. + sin(restPoint.z * 177.)) * sin(restPoint.x * 241.);
      diffuseColor.rgb *= 1. + .13 * grain + .033 * mottling;
    `)
  }
  const mesh = new T.SkinnedMesh(geometry, material)
  mesh.name = 'salon-forearms'
  mesh.bind(top.skeleton, top.bindMatrix)
  mesh.boundingSphere = top.boundingSphere
  model.add(mesh)
}
