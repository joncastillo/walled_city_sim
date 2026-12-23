// The hairdresser's own manner: a free little finger on each hand and an expressive face.
import * as T from 'three'
import type { Person } from '../../../../components/characters/people'
import type { Side } from '../../../../components/characters/people/skeleton'
import { palmOf } from '../../../../components/characters/people/pose'

// The rig curls all fingers together. Give the outer finger of each hand a bone of its own so it can stay out.
export function littleFingers(self: Person) {
  const { bones, model, curl } = self
  const out = {} as Record<Side, T.Bone>
  const meshes = model.children.filter((o): o is T.SkinnedMesh => (o as T.SkinnedMesh).isSkinnedMesh && o.name.startsWith('barberLimbs'))
  for (const side of ['L', 'R'] as const) {
    const bone = out[side] = new T.Bone()
    bone.position.copy(bones[`grip${side}`].position)
    bones[`hand${side}`].add(bone)
    // Across the knuckles towards the thumb: the thumb also sits towards the palm, which says nothing of which finger is which.
    const toThumb = bones[`thumb${side}`].position.clone().setY(0).projectOnPlane(palmOf(side)).normalize()
    for (const mesh of meshes) {
      const skeleton = mesh.skeleton
      const hand = skeleton.bones.indexOf(bones[`hand${side}`]), grip = skeleton.bones.indexOf(bones[`grip${side}`])
      const fingers = new Set(['grip', 'tips', 'ends'].map(p => skeleton.bones.indexOf(bones[`${p}${side}` as 'gripL'])))
      if (hand < 0 || grip < 0) continue
      const geometry = mesh.geometry.clone()
      const position = geometry.getAttribute('position'), weight = geometry.getAttribute('skinWeight')
      // Its own copy, so writing to it cannot touch a mesh that shares the attribute.
      const index = geometry.getAttribute('skinIndex').clone()
      geometry.setAttribute('skinIndex', index)
      const on: { i: number, share: number, at: T.Vector3 }[] = []
      for (let i = 0; i < position.count; i++) {
        let share = 0
        for (let k = 0; k < 4; k++) if (fingers.has(index.getComponent(i, k))) share += weight.getComponent(i, k)
        if (share > 0) on.push({ i, share, at: new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(skeleton.boneInverses[hand]) })
      }
      // The little finger is a piece of its own: join the finger vertices along the triangles and take the
      // piece furthest from the thumb. A cut at a set distance took slivers of the ring finger with it.
      const at = (i: number) => [position.getX(i), position.getY(i), position.getZ(i)].map(x => Math.round(x * 2e4)).join()
      const root = new Map<string, string>(on.filter(x => x.at.y < -.1).map(x => [at(x.i), at(x.i)]))
      const find = (key: string): string => root.get(key) === key ? key : find(root.get(key)!)
      const corners = geometry.index
      for (let t = 0; t < (corners ? corners.count : position.count); t += 3) {
        const keys = [0, 1, 2].map(c => at(corners ? corners.getX(t + c) : t + c))
        for (const [x, y] of [[0, 1], [1, 2]]) if (root.has(keys[x]) && root.has(keys[y])) root.set(find(keys[x]), find(keys[y]))
      }
      const pieces = new Map<string, T.Vector3[]>()
      for (const x of on) if (x.at.y < -.1) pieces.set(find(at(x.i)), [...pieces.get(find(at(x.i))) ?? [], x.at])
      const along = (piece: T.Vector3[]) => piece.reduce((sum, p) => sum + p.dot(toThumb), 0) / piece.length
      const little = [...pieces.values()].filter(piece => piece.length > 20).sort((a, b) => along(a) - along(b))[0]
      if (!little) continue
      // The knuckle round it goes by whichever piece is nearer.
      const rest = [...pieces.values()].filter(piece => piece !== little).flat()
      const near = (p: T.Vector3, piece: T.Vector3[]) => piece.reduce((d, q) => Math.min(d, p.distanceToSquared(q)), Infinity)
      const added = skeleton.bones.length
      for (const x of on) if (near(x.at, little) < near(x.at, rest))
        for (let k = 0; k < 4; k++) if (fingers.has(index.getComponent(x.i, k))) index.setComponent(x.i, k, added)
      mesh.geometry = geometry
      mesh.bind(new T.Skeleton([...skeleton.bones, bone], [...skeleton.boneInverses, skeleton.boneInverses[grip].clone()]), mesh.bindMatrix)
    }
  }
  // lift is 0 for a finger that rests with the others and 1 for one cocked well out, back and away from them.
  const splay = new T.Quaternion()
  return (side: Side, lift: number) => {
    const away = bones[`thumb${side}`].position.clone().setY(0).normalize().negate()
    out[side].quaternion.setFromAxisAngle(curl[side], -.65 * lift)
      .premultiply(splay.setFromAxisAngle(away.cross(new T.Vector3(0, 1, 0)).normalize(), .14 * lift))
  }
}

export type Face = { smile: number, brows: number, gasp: number }

// Laid over the blinks and speech the person already makes.
export function faceOf(model: T.Object3D) {
  const faces: T.Mesh[] = []
  model.traverse(o => { if ((o as T.Mesh).morphTargetDictionary) faces.push(o as T.Mesh) })
  return ({ smile, brows, gasp }: Face) => {
    // This face moves little at full strength, so his smiles and brows are pushed past it.
    const wanted = { smile: smile * 1.5, cheeks: smile * 1.1, brows: brows * 1.5, aa: gasp * .7, o: gasp * .4 }
    for (const face of faces) for (const [key, value] of Object.entries(wanted)) {
      const i = face.morphTargetDictionary![key]
      if (i !== undefined) face.morphTargetInfluences![i] = Math.max(face.morphTargetInfluences![i], value)
    }
  }
}
