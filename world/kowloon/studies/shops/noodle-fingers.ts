// Separate fingers for the workshop's three people, whose own .glb files have one-piece hands. Adds the finger joints
// of components/characters/people/skeleton.ts to a loaded rig and moves the hand's skin onto them, so hand.ts works
// on them as it does on the shared people. The numbers come from tools-project/motion/noodle-fingers.py.
import * as T from 'three'
import made from './noodle-fingers.json'

type Made = { names: string[], joints: Record<string, number[]>, points: number[][] }
type Who = 'helper' | 'child' | 'maker'
const data = made as unknown as Record<Who, Made>

// Add the joints to the rig under root (bones named <who>_<joint>). Returns them in the order of the data's names.
export function fingerBones(root: T.Object3D, who: Exclude<Who, 'maker'>) {
  const { names, joints } = data[who]
  root.updateMatrixWorld(true)
  const find = (joint: string) => root.getObjectByName(who + '_' + joint) as T.Bone
  return names.map(name => {
    const side = name.slice(-1), part = name.slice(0, -1)
    const above = part === 'thumb0' || part.startsWith('grip') ? 'hand' + side
      : part.startsWith('thumb') ? 'thumb' + (+part.slice(-1) - 1) + side
      : (part.startsWith('tips') ? 'grip' : 'tips') + part.slice(-1) + side
    const parent = find(above), bone = new T.Bone()
    bone.name = who + '_' + name
    bone.position.copy(parent.worldToLocal(root.localToWorld(new T.Vector3().fromArray(joints[name]))))
    parent.add(bone)
    bone.updateWorldMatrix(false, false)
    return bone
  })
}

// Move a mesh's hand skin onto the fingers. joints are the mesh's joint names (without the figure's prefix); any
// finger names it lacks are added, and the new list is returned. A mesh with no hand is left as it is.
export function fingerSkin(geometry: T.BufferGeometry, joints: string[], who: Who): string[] {
  const { names, points } = data[who]
  const at = geometry.attributes.position, index = geometry.attributes.skinIndex, weight = geometry.attributes.skinWeight
  const cell = (x: number, y: number, z: number) => x + ',' + y + ',' + z
  const grid = new Map<string, number[][]>()
  for (const row of points) {
    const key = cell(Math.floor(row[0] / 20), Math.floor(row[1] / 20), Math.floor(row[2] / 20))
    if (!grid.has(key)) grid.set(key, [])
    grid.get(key)!.push(row)
  }
  const nearest = (x: number, y: number, z: number) => {
    let best: number[] | undefined, least = 8
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++)
      for (const row of grid.get(cell(Math.floor(x / 20) + i, Math.floor(y / 20) + j, Math.floor(z / 20) + k)) ?? []) {
        const far = Math.hypot(row[0] - x, row[1] - y, row[2] - z)
        if (far < least) { least = far; best = row }
      }
    return best
  }
  const all = [...joints, ...names.filter(name => !joints.includes(name))]
  const slot = names.map(name => all.indexOf(name))
  const hand = joints.map(j => /^(hand|grip|tips|ends|thumb)[LR]$/.test(j) ? j.slice(-1) : '')
  if (!hand.some(Boolean)) return joints
  const newIndex = new Uint16Array(index.count * 4), newWeight = new Float32Array(index.count * 4)
  for (let i = 0; i < index.count; i++) {
    const shares = new Map<number, number>(), held = { L: 0, R: 0 }
    for (let k = 0; k < 4; k++) {
      const j = index.getComponent(i, k), w = weight.getComponent(i, k)
      if (!w) continue
      if (hand[j]) held[hand[j] as 'L' | 'R'] += w
      else shares.set(j, (shares.get(j) ?? 0) + w)
    }
    const row = held.L + held.R > 0 ? nearest(at.getX(i) * 1e4, at.getY(i) * 1e4, at.getZ(i) * 1e4) : undefined
    for (const side of ['L', 'R'] as const) {
      if (!held[side]) continue
      let left = held[side]
      for (let k = 3; row && k < row.length; k += 2) {
        if (!names[row[k]].endsWith(side)) continue
        const take = Math.min(left, row[k + 1] / 1000)
        left -= take
        shares.set(slot[row[k]], take)
      }
      if (left > .001) {
        const palm = joints.indexOf('hand' + side)
        shares.set(palm, (shares.get(palm) ?? 0) + left)
      }
    }
    const top = [...shares].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((s, [, w]) => s + w, 0) || 1
    top.forEach(([j, w], k) => { newIndex[i * 4 + k] = j; newWeight[i * 4 + k] = w / sum })
  }
  geometry.setAttribute('skinIndex', new T.BufferAttribute(newIndex, 4))
  geometry.setAttribute('skinWeight', new T.BufferAttribute(newWeight, 4))
  return all
}
