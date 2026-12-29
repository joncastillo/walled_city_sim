import * as T from 'three'

// The boy rig ships with a frown and a speaking jaw. Give each portrait
// independent cheek and mouth targets before the expression mixer starts.
export function smileTargets(head: T.SkinnedMesh) {
  if (head.morphTargetDictionary?.smile !== undefined || !head.geometry.morphTargetsRelative) return
  const geometry = head.geometry = head.geometry.clone()
  const { position } = geometry.attributes, morphs = geometry.morphAttributes
  if (!morphs.position || !head.morphTargetInfluences) return
  const lips = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  const cheeks = lips.clone()
  const soft = (x: number, w: number) => Math.exp(-((x / w) ** 2))
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), r = Math.abs(x), y = position.getY(i)
    const front = 1 - T.MathUtils.smoothstep(position.getZ(i), -.066, -.044)
    const corner = soft(r - .0165, .012) * soft(y - 1.0185, .012) * front
    const cheek = soft(r - .03, .018) * soft(y - 1.039, .013) * front
    lips.setXYZ(i, .0031 * Math.tanh(x * 110) * corner, .0053 * corner, .0012 * corner)
    cheeks.setXYZ(i, Math.sign(x) * .0009 * cheek, .0021 * cheek, -.0016 * cheek)
  }
  for (const [name, delta] of [['smile', lips], ['cheeks', cheeks]] as const) {
    delta.name = name
    head.morphTargetDictionary = { ...head.morphTargetDictionary, [name]: morphs.position.length }
    head.morphTargetInfluences.push(0)
    morphs.position.push(delta)
    if (morphs.normal?.length) morphs.normal.push(new T.BufferAttribute(new Float32Array(position.count * 3), 3))
  }
}
