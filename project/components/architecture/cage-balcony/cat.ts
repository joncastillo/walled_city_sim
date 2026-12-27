import * as T from 'three'
import { blend, oval, skin, taper } from '../../../../engine/surface-nets'

const tail = [[-.15, .045, -.01], [-.175, .028, -.065], [-.11, .022, -.105], [-.01, .02, -.11], [.075, .019, -.092], [.12, .02, -.07]]
const ears = [-1, 1].map(s => ({ base: [.158, .145, -.022 + s * .036], tip: [.15, .198, -.022 + s * .056] }))

function body(x: number, y: number, z: number) {
  // Haunch, ribs and shoulders run into one loaf, flat where it rests.
  let d = blend(oval(x + .085, y - .082, z - .002, .09, .083, .09), oval(x - .01, y - .072, z - .006, .12, .072, .078), .05)
  d = blend(d, oval(x - .085, y - .066, z + .004, .062, .062, .066), .045)
  // The head is laid down toward +X, turned a little to the street.
  d = blend(d, oval(x - .165, y - .093, z + .024, .058, .054, .06), .024)
  d = blend(d, oval(x - .208, y - .076, z + .036, .03, .025, .035), .016)
  for (const ear of ears) d = blend(d, taper(x, y, z, ear.base, ear.tip, .022, .003), .012)
  // Folded forepaws under the chin and a hind foot showing at the side.
  for (const s of [-.028, .012]) d = blend(d, taper(x, y, z, [.11, .022, -.035 + s], [.215, .016, -.05 + s], .022, .017), .012)
  d = blend(d, oval(x + .045, y - .022, z + .075, .048, .022, .027), .012)
  for (let i = 1; i < tail.length; i++) d = blend(d, taper(x, y, z, tail[i - 1], tail[i], .025 - i * .0022, .025 - (i + 1) * .0022), .008)
  return Math.max(d, .001 - y)
}

// Coat shades multiply the instance colour: tabby bars, a pale front, closed eyes, nose and ear linings.
function coat(p: T.Vector3) {
  const near = (x: number, y: number, z: number) => Math.hypot(p.x - x, p.y - y, p.z - z)
  const fur = 1 + .09 * Math.sin(p.x * 610 + p.y * 270) * Math.sin(p.z * 530 - p.y * 390)
  const stripe = Math.sin(p.x * 120 + 2.4 * Math.sin(p.z * 36) + 1.2 * Math.sin(p.y * 50))
  const bars = 1 - .42 * T.MathUtils.smoothstep(stripe, .1, .75) * T.MathUtils.smoothstep(p.y, .035, .085)
  let shade = [1, 1, 1].map(v => v * bars * fur)
  const pale = Math.max(T.MathUtils.smoothstep(.04 - near(.208, .066, -.042), 0, .014), p.y < .028 && p.x > .15 ? 1 : 0)
  shade = shade.map(v => T.MathUtils.lerp(v, 1.4 * fur, pale))
  for (const side of [-1, 1]) {
    // A closed eye is a short dark line, dipped in the middle.
    const along = (p.x - .197) / .016, line = .101 + .004 * along * along
    if (Math.abs(along) < 1 && Math.abs(p.y - line) < .0032 && Math.abs(p.z - (-.024 + side * .028)) < .016) shade = [.14, .12, .11]
  }
  if (near(.236, .082, -.042) < .0085) shade = [1.15, .55, .55]
  for (const ear of ears) if (Math.hypot(p.x - (ear.base[0] + ear.tip[0]) / 2 - .012, p.y - .172, p.z - (ear.base[2] + ear.tip[2]) / 2) < .014) shade = [1.1, .68, .64]
  return shade
}

// A cat curled asleep, head toward +X, resting on y = 0. Sized in metres.
export function sleepingCat(low: boolean) {
  const g = skin(body, [-.23, -.008, -.16], [.27, .215, .11], low ? .011 : .0052)
  const at = g.attributes.position, color = new Float32Array(at.count * 3), uv = new Float32Array(at.count * 2), p = new T.Vector3()
  for (let i = 0; i < at.count; i++) {
    color.set(coat(p.fromBufferAttribute(at, i)), i * 3)
    uv.set([(p.x + p.z * .6) * 3, (p.y + p.z * .4) * 3], i * 2)
  }
  g.setAttribute('color', new T.BufferAttribute(color, 3))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  return g
}
