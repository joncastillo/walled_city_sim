// The hairdresser's own manner: a free little finger on each hand and an expressive face.
import * as T from 'three'
import type { Person } from '../../../../components/characters/people'
import type { Side } from '../../../../components/characters/people/skeleton'

// The rig curls all fingers together. Give the outer finger of each hand a bone of its own so it can stay out.
export function littleFingers(self: Person) {
  const { bones, model, curl } = self
  const out = {} as Record<Side, T.Bone>
  const meshes = model.children.filter((o): o is T.SkinnedMesh => (o as T.SkinnedMesh).isSkinnedMesh && o.name.startsWith('barberLimbs'))
  for (const side of ['L', 'R'] as const) {
    const bone = out[side] = new T.Bone()
    bone.position.copy(bones[`grip${side}`].position)
    bones[`hand${side}`].add(bone)
    const toThumb = bones[`thumb${side}`].position.clone().setY(0).normalize()
    for (const mesh of meshes) {
      const skeleton = mesh.skeleton
      const hand = skeleton.bones.indexOf(bones[`hand${side}`]), grip = skeleton.bones.indexOf(bones[`grip${side}`])
      const fingers = new Set(['grip', 'tips', 'ends'].map(p => skeleton.bones.indexOf(bones[`${p}${side}` as 'gripL'])))
      if (hand < 0 || grip < 0) continue
      const geometry = mesh.geometry.clone()
      const position = geometry.getAttribute('position'), index = geometry.getAttribute('skinIndex'), weight = geometry.getAttribute('skinWeight')
      const on: [number, number][] = [], p = new T.Vector3()
      for (let i = 0; i < position.count; i++) {
        let share = 0
        for (let k = 0; k < 4; k++) if (fingers.has(index.getComponent(i, k))) share += weight.getComponent(i, k)
        if (share > .5) on.push([i, p.fromBufferAttribute(position, i).applyMatrix4(skeleton.boneInverses[hand]).dot(toThumb)])
      }
      if (!on.length) continue
      const across = on.map(x => x[1]), low = Math.min(...across), cut = low + (Math.max(...across) - low) * .25
      const added = skeleton.bones.length
      for (const [i, at] of on) if (at < cut) for (let k = 0; k < 4; k++) if (fingers.has(index.getComponent(i, k))) index.setComponent(i, k, added)
      mesh.geometry = geometry
      mesh.bind(new T.Skeleton([...skeleton.bones, bone], [...skeleton.boneInverses, skeleton.boneInverses[grip].clone()]), mesh.bindMatrix)
    }
  }
  // lift is 0 for a finger that rests with the others and 1 for one cocked well out, back and away from them.
  const splay = new T.Quaternion()
  return (side: Side, lift: number) => {
    const away = bones[`thumb${side}`].position.clone().setY(0).normalize().negate()
    out[side].quaternion.setFromAxisAngle(curl[side], -.95 * lift)
      .premultiply(splay.setFromAxisAngle(away.cross(new T.Vector3(0, 1, 0)).normalize(), .3 * lift))
  }
}

export type Face = { smile: number, brows: number, gasp: number }

// Laid over the blinks and speech the person already makes.
export function faceOf(model: T.Object3D) {
  const faces: T.Mesh[] = []
  model.traverse(o => { if ((o as T.Mesh).morphTargetDictionary) faces.push(o as T.Mesh) })
  return ({ smile, brows, gasp }: Face) => {
    const wanted = { smile, cheeks: smile * .7, brows, aa: gasp * .55, o: gasp * .35 }
    for (const face of faces) for (const [key, value] of Object.entries(wanted)) {
      const i = face.morphTargetDictionary![key]
      if (i !== undefined) face.morphTargetInfluences![i] = Math.max(face.morphTargetInfluences![i], value)
    }
  }
}
