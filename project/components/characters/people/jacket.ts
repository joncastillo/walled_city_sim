import * as T from 'three'
import { removeShirt } from './finish'
import { jacketFront } from './jacket-front'
import { canvasMap } from '../../../materials/canvas-map'
import type { Bones, Joint } from './skeleton'

// A plain buttoned jacket over any figure of the cast. Its cross-sections are measured on the figure's own posed
// body, so it hangs loose without the skin poking through, and it is skinned to the same bones, so it follows the
// pose. The garment under it is taken off; a shirt front and collar show in the opening.
const SEGMENTS = 56, ROWS = 26, SLEEVE = 18

type Sample = { p: T.Vector3, arm: number, side: number }

function samples(model: T.Object3D, bones: Bones) {
  const list: Sample[] = [], p = new T.Vector3()
  model.updateMatrixWorld(true)
  model.traverse(part => {
    if (!(part instanceof T.SkinnedMesh) || !/(Top|Limbs|Bottom)/.test(part.name)) return
    part.skeleton.update()
    const at = part.geometry.attributes.position, index = part.geometry.attributes.skinIndex, weight = part.geometry.attributes.skinWeight
    for (let i = 0; i < at.count; i++) {
      let left = 0, right = 0
      for (let k = 0; k < 4; k++) {
        const bone = part.skeleton.bones[index.getComponent(i, k)]
        const joint = Object.keys(bones).find(key => bones[key as Joint] === bone) ?? ''
        if (/^(arm|elbow|hand|grip|tips|ends|thumb)/.test(joint)) joint.endsWith('L') ? left += weight.getComponent(i, k) : right += weight.getComponent(i, k)
      }
      part.getVertexPosition(i, p)
      list.push({ p: p.clone(), arm: Math.max(left, right), side: left > right ? -1 : 1 })
    }
  })
  return list
}

export function jacket(model: T.Group, bones: Bones, color: string, shirt = '#aaa596') {
  model.updateMatrixWorld(true)
  const world = (joint: Joint) => model.worldToLocal(bones[joint].getWorldPosition(new T.Vector3()))
  const body = samples(model, bones)
  const hips = world('hips'), neck = world('neck'), hem = hips.y - .075, top = neck.y + .012
  const shoulder = world('armR'), armpit = shoulder.y - .085
  // Outer radius of the trunk by height and angle about the spine; angle 0 faces forward (-Z).
  const centre = (y: number) => {
    const spine = T.MathUtils.lerp(hips.z, neck.z, T.MathUtils.clamp((y - hips.y) / (neck.y - hips.y), 0, 1))
    return spine * (.5 + .46 * T.MathUtils.smoothstep(y, top - .135, top))
  }
  const radius: number[][] = []
  const step = (top - hem) / ROWS
  for (let r = 0; r <= ROWS; r++) {
    const y = hem + step * r, row = new Array<number>(SEGMENTS).fill(0)
    for (const s of body) {
      if (s.arm > .35 || Math.abs(s.p.y - y) > step) continue
      const x = s.p.x, z = s.p.z - centre(y), far = Math.hypot(x, z)
      // Thighs swinging in a stride and hanging ties are not the trunk.
      if (far > .2) continue
      const a = Math.round(Math.atan2(x, -z) / (Math.PI * 2) * SEGMENTS + SEGMENTS) % SEGMENTS
      for (let d = -2; d <= 2; d++) {
        const k = (a + d + SEGMENTS) % SEGMENTS
        row[k] = Math.max(row[k], far)
      }
    }
    radius.push(row)
  }
  // Fill gaps, then let the cloth bridge hollows: it hangs from the chest and shoulders, never clinging under them.
  for (const row of radius) {
    const known = row.filter(v => v)
    const mean = known.length ? known.reduce((a, b) => a + b) / known.length : .09
    row.forEach((v, i) => { if (!v) row[i] = mean })
    for (let pass = 0; pass < 6; pass++) {
      const was = row.slice()
      for (let i = 0; i < SEGMENTS; i++) row[i] = Math.max(was[i], (was[(i + SEGMENTS - 3) % SEGMENTS] + was[(i + 3) % SEGMENTS]) / 2)
    }
  }
  for (let r = ROWS - 1; r >= 0; r--) for (let i = 0; i < SEGMENTS; i++) radius[r][i] = Math.max(radius[r][i], radius[r + 1][i] * (hem + step * r > armpit ? 0 : .955))
  for (let pass = 0; pass < 3; pass++) for (let r = 1; r < ROWS; r++) for (let i = 0; i < SEGMENTS; i++)
    radius[r][i] = Math.max(radius[r][i], (radius[r - 1][i] + radius[r + 1][i]) / 2)

  const bound: Joint[] = ['hips', 'torso', 'neck', 'armL', 'elbowL', 'armR', 'elbowR']
  const position: number[] = [], uv: number[] = [], skin: number[] = [], weight: number[] = [], index: number[] = []
  const shades: number[] = []
  const plain = new T.Color(1, 1, 1)
  const vertex = (p: T.Vector3, u: number, v: number, mix: [Joint, number][], tint = plain) => {
    shades.push(tint.r, tint.g, tint.b)
    position.push(p.x, p.y, p.z)
    uv.push(u, v)
    for (let k = 0; k < 4; k++) {
      skin.push(mix[k] ? bound.indexOf(mix[k][0]) : 0)
      weight.push(mix[k] ? mix[k][1] : 0)
    }
    return position.length / 3 - 1
  }
  const stitch = (rows: number[][]) => {
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i + 1 < rows[r].length; i++)
      index.push(rows[r][i], rows[r + 1][i], rows[r + 1][i + 1], rows[r][i], rows[r + 1][i + 1], rows[r][i + 1])
  }
  // The trunk: u runs round from the back, v from hem to collar.
  const trunk: number[][] = []
  const surface = (y: number, a: number, out = 0) => {
    const r = T.MathUtils.clamp((y - hem) / step, 0, ROWS - 1e-6), i = ((a / (Math.PI * 2)) * SEGMENTS + SEGMENTS) % SEGMENTS
    const r0 = Math.floor(r), i0 = Math.floor(i), f = r - r0, h = i - i0
    const at = (row: number) => T.MathUtils.lerp(radius[row][i0 % SEGMENTS], radius[row][(i0 + 1) % SEGMENTS], h)
    let far = T.MathUtils.lerp(at(r0), at(r0 + 1), f) + .011 + out
    // Slope in to the collar over the shoulders, and settle into soft creases above the waist.
    const align = Math.abs(Math.cos(a))
    const close = T.MathUtils.smoothstep(y, top - .066 - .081 * align, top)
    far = T.MathUtils.lerp(far, .059 + out, close * close)
    const side = Math.sin(a)
    far += .003 * side * Math.sin(70 * y - 11 * Math.cos(a)) * Math.exp(-((y - armpit + .074) ** 2) / .013)
    far += .0022 * Math.sin(a * 14 + 4 * y) * (1 - T.MathUtils.smoothstep(y, hem, hips.y + .2))
    far += Math.sin(a * 7 + y * 34) * .0022 * Math.exp(-((y - hips.y - .09) ** 2) / .004) + (y < hips.y ? (hips.y - y) * .07 : 0)
    return new T.Vector3(Math.sin(a) * far, y, centre(y) - Math.cos(a) * far)
  }
  const trunkWeight = (y: number): [Joint, number][] => {
    const t = T.MathUtils.smoothstep(y, hips.y - .02, hips.y + .17)
    return [['torso', t], ['hips', 1 - t]]
  }
  for (let r = 0; r <= ROWS; r += r < ROWS - 6 ? 1 : .25) {
    const y = hem + step * r
    trunk.push(Array.from({ length: SEGMENTS + 1 }, (_, i) => {
      const a = i / SEGMENTS * Math.PI * 2 - Math.PI
      return vertex(surface(y, a), i / SEGMENTS, r / ROWS * .75 + .25, trunkWeight(y))
    }))
  }
  stitch(trunk)
  // The sleeves, fitted to the arm below the shoulder, with a rounded head that sits into the trunk.
  for (const side of ['L', 'R'] as const) {
    const sign = side === 'L' ? -1 : 1
    const from = world(`arm${side}`), mid = world(`elbow${side}`), end = world(`hand${side}`)
    const upper = from.y - mid.y, rings: number[][] = []
    const along = [-.2, -.13, -.04, .08, .2, .34, .48, .62, .72, .78, .84, .9, .96, 1, 1.04, 1.1, 1.16, 1.22, 1.28, 1.35, 1.42, 1.51, 1.59, 1.66, 1.74, 1.8, 1.85, 1.87, 1.95, 1.96, 1.955]
    for (const [n, t] of along.entries()) {
      const c = t <= 1 ? from.clone().lerp(mid, t) : mid.clone().lerp(end, t - 1)
      const near = body.filter(s => s.arm > .5 && s.side === sign && Math.abs(s.p.y - c.y) < .022)
      let far = 0
      for (const s of near) far = Math.max(far, Math.hypot(s.p.x - c.x, s.p.z - c.z))
      far = T.MathUtils.clamp(far + .008, t > 1.6 ? .031 : .037, t < .3 ? .056 : .05)
      if (n === 0) far = 0
      else if (n === 1) far = .046
      else if (n === 2) far = .059
      if (t > 1.8) far = n === along.length - 1 ? .019 : t > 1.85 ? .033 : .034
      // Cloth gathers inside the bent elbow and again above the cuff.
      const crease = Math.exp(-((t - 1) ** 2) / .063) + Math.exp(-((t - 1.69) ** 2) / .016)
      const blend = T.MathUtils.smoothstep(t, .82, 1.18), root = 1 - T.MathUtils.smoothstep(t, -.1, .28)
      // The shoulder end leans in over the joint.
      c.x -= sign * root * .014
      if (n === 0) c.y = from.y + upper * .167
      rings.push(Array.from({ length: SLEEVE + 1 }, (_, i) => {
        const a = i / SLEEVE * Math.PI * 2
        const gather = .029 * Math.sin(a * 4 - t + sign) + .012 * Math.sin(9 * a + t * 3)
        const k = far * (1 + crease * .089 * Math.sin(a * 2 + t * 33) + gather * (t < 1.83 ? 1 : .08))
        const p = new T.Vector3(c.x + Math.cos(a) * k * sign, c.y, c.z + Math.sin(a) * k)
        const mix: [Joint, number][] = blend ? [[`elbow${side}`, blend], [`arm${side}`, 1 - blend]] : [[`arm${side}`, 1 - root * .6], ['torso', root * .6]]
        return vertex(p, i / SLEEVE, .24 - (t + .2) / 2.13 * .23, mix)
      }))
    }
    const count = index.length
    stitch(rings)
    // The mirrored side winds the other way, and rings run downward.
    if (sign < 0) for (let i = count; i < index.length; i += 3) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]]
  }
  strip(model, bones, hem, top, world('handR').y + .083)
  for (const part of [...model.children]) {
    if (part instanceof T.SkinnedMesh && part.name.endsWith('Top')) removeShirt(model, part)
  }
  jacketFront(hem, top, color, shirt, surface, (p, tint) =>
    vertex(p, .5 + p.x * .84, .26 + (p.y - hem) * 1.16, trunkWeight(p.y), tint), stitch)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('color', new T.Float32BufferAttribute(shades, 3))
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(skin, 4))
  geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weight, 4))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const cloth = new T.MeshStandardMaterial({ map: weave(color), vertexColors: true, roughness: .92, side: T.DoubleSide })
  const coat = new T.SkinnedMesh(geometry, cloth)
  coat.name = 'jacket'
  // The rest pose is the pose it was measured in.
  coat.bind(new T.Skeleton(bound.map(j => bones[j]), bound.map(j => bones[j].matrixWorld.clone().invert().multiply(model.matrixWorld))), new T.Matrix4())
  coat.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 2.2)

  model.add(coat)
  return coat
}

// Take away the skin the jacket covers, so none of it pokes through as the figure moves. Hands and neck stay.
function strip(model: T.Group, bones: Bones, hem: number, top: number, wrist: number) {
  const p = new T.Vector3(), hands = new Set(Object.entries(bones).filter(([name]) => /^(hand|grip|tips|ends|thumb)/.test(name)).map(([, b]) => b))
  model.traverse(part => {
    if (!(part instanceof T.SkinnedMesh) || !/Limbs/.test(part.name) || !part.geometry.index) return
    const at = part.geometry.attributes.position, index = part.geometry.attributes.skinIndex, weight = part.geometry.attributes.skinWeight
    const covered = Array.from({ length: at.count }, (_, i) => {
      let held = 0
      for (let k = 0; k < 4; k++) if (hands.has(part.skeleton.bones[index.getComponent(i, k)])) held += weight.getComponent(i, k)
      part.getVertexPosition(i, p)
      return held < .5 && p.y > Math.max(hem, wrist) && p.y < top
    })
    const faces = part.geometry.index.array, kept: number[] = []
    for (let i = 0; i < faces.length; i += 3) if (!(covered[faces[i]] && covered[faces[i + 1]] && covered[faces[i + 2]])) kept.push(faces[i], faces[i + 1], faces[i + 2])
    const bare = part.geometry.clone()
    bare.setIndex(kept)
    part.geometry = bare
  })
}

const weaves = new Map<string, T.Texture>()
// Dark cotton twill: the diagonal of the weave, rubbed pale at the folds and dusty toward the hem.
function weave(color: string) {
  let map = weaves.get(color)
  if (!map) weaves.set(color, map = canvasMap(512, 512, c => {
    c.fillStyle = color
    c.fillRect(0, 0, 512, 512)
    let seed = 7
    const q = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    c.lineWidth = 1
    for (let x = -512; x < 512; x += 3) {
      c.strokeStyle = 'rgba(255,255,255,.034)'
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 512, 512); c.stroke()
    }
    for (let i = 0; i < 25000; i++) {
      c.fillStyle = q() < .5 ? 'rgba(230,230,240,.065)' : 'rgba(44,28,16,.065)'
      c.fillRect(q() * 512, q() * 512, 1, 1)
    }
    // Seam lines: the side seams and the back, then the stitched hem.
    c.strokeStyle = 'rgba(48,33,28,.25)'
    c.lineWidth = 1
    for (const x of [2, 128, 384, 510]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 390); c.stroke() }
    c.setLineDash([5, 3])
    c.strokeStyle = 'rgba(150,150,160,.4)'
    for (const y of [372, 380]) { c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke() }
  }))
  return map
}
