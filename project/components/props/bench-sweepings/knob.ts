import * as T from 'three'

// Discarded tuning knob, face down. Profiles are [radius, height] in mm.
// The turned lip rests on the floor and the broken skirt exposes the socket.
export function brokenKnob() {
  const turn = (profile: number[][], sides: number) =>
    new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r / 1000, h / 1000)), sides)

  const profile = [
    [0, .45], [10, .45], [11, 0], [12, 0], [12.7, .6],
    [13, 1.3], [13.8, 9], [14.8, 9.8], [15, 10.6], [14.6, 11],
    [12.4, 11], [12, 10.5], [11, 2.4], [6, 2.4], [5.2, 3.3],
    [4.9, 10], [4.25, 10], [4.25, 3], [0, 3],
  ]
  const shell = turn(profile, 96)
  const p = shell.attributes.position
  const colors = new Float32Array(p.count * 3)
  const cuts = [0, .8, .5, 3, 3.8, 5, 4.6, 6, 3.7, 4, 1, 1.4, 0]
  for (let i = 0; i < p.count; i++) {
    const ring = i % profile.length
    const step = Math.floor(i / profile.length) % 96
    const cut = cuts[step - 14] ?? 0
    const rib = ring === 5 || ring === 6
    const scale = rib ? 1 + [0, .035, .04, .005][step % 4] : 1
    // Carry the fracture through both surfaces of the skirt without folding the lip.
    const drop = ring >= 6 && ring <= 11 ? cut * .001 : 0
    p.setXYZ(i, p.getX(i) * scale, p.getY(i) - drop, p.getZ(i) * scale)
    const edge = ring >= 8 && ring <= 10
    const tone = edge ? (cut ? '#976949' : '#66432d') : ring >= 12 ? '#241610' : '#452819'
    const wear = rib && scale > 1.02 ? 1.45 : 1
    new T.Color(tone).multiplyScalar(wear * (.93 + .07 * Math.sin(step * 17 + ring))).toArray(colors, i * 3)
  }
  shell.setAttribute('color', new T.BufferAttribute(colors, 3))
  shell.computeVertexNormals()
  // The brass bushing stops short of the moulding. Its bore is open to the dark base.
  const socket = turn([[4.15, 3.1], [4.15, 10.4], [3.95, 10.65], [3.25, 10.65], [3, 10.35], [3, 3.1]], 32)
  return { shell, socket }
}
