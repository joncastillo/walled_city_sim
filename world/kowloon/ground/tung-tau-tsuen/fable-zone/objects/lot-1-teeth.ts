import * as T from 'three'
import { col, type P3 } from './lot-1-kit'
import type { Set } from './lot-1-fittings'

// What a Kowloon City dentist showed in the window: sets of false teeth, plaster casts of jaws, and one or two
// outsize teaching models. All teeth in the window are one instanced mesh.

// The line of a dental arch, seen from above: u runs 0 to 1 from the back tooth on one side to the other.
function arch(u: number, wide: number): [number, number] {
  const a = (u - .5) * Math.PI
  return [Math.sin(a) * wide / 2, -Math.cos(a) * wide * .62]
}

type Tooth = { at: T.Matrix4, tint: string }

// One arch of teeth with its gum or plaster base. `up` is 1 for a lower set (teeth point up), -1 for an upper.
function jaw(s: Set, teeth: Tooth[], place: T.Matrix4, wide: number, up: number, gum: string, enamel: string, plaster: boolean) {
  const k = wide / .052, pts: T.Vector3[] = []
  for (let i = 0; i <= 12; i++) { const [x, z] = arch(i / 12, wide); pts.push(new T.Vector3(x, 0, z)) }
  const ridge = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 12, .0062 * k, 5).scale(1, plaster ? 1.7 : 1.1, 1).translate(0, -up * .004 * k, 0)
  s.plain.add(ridge.applyMatrix4(place), gum)
  if (plaster) s.plain.add(new T.BoxGeometry(wide * 1.12, .012 * k, wide * .8).translate(0, -up * .016 * k, -wide * .27).applyMatrix4(place), gum)
  for (let i = 0; i < 14; i++) {
    const u = (i + .5) / 14, [x, z] = arch(u, wide), [x1, z1] = arch(u + .01, wide)
    // Front teeth are narrow blades, back teeth broad and low.
    const front = 1 - Math.abs(u - .5) * 2, size = new T.Vector3((.0034 + (1 - front) * .0012) * k, (.0034 + front * .0022) * k, (.0026 + (1 - front) * .0018) * k)
    const m = new T.Matrix4().compose(new T.Vector3(x, up * size.y * .9, z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -Math.atan2(z1 - z, x1 - x)), size)
    teeth.push({ at: m.premultiply(place), tint: enamel })
  }
}

// A set of teeth, or a cast, standing at `at`, tipped back so the street can see into it.
function setOfTeeth(s: Set, teeth: Tooth[], at: P3, wide: number, kind: 'denture' | 'cast' | 'upper', lean: number, turn: number) {
  const place = (lift: number, flip: number) => new T.Matrix4().makeTranslation(at[0], at[1], at[2])
    .multiply(new T.Matrix4().makeRotationY(turn)).multiply(new T.Matrix4().makeRotationX(-lean))
    .multiply(new T.Matrix4().makeTranslation(0, lift, 0)).multiply(new T.Matrix4().makeRotationX(flip))
  const k = wide / .052
  if (kind === 'cast') {
    // Upper and lower casts on a wire hinge, mouth a little open.
    jaw(s, teeth, place(.024 * k, 0), wide, 1, '#e3dccb', '#ece7d8', true)
    jaw(s, teeth, place(.058 * k, -.22), wide, -1, '#ddd6c4', '#ece7d8', true)
    s.iron.rod([at[0] - wide * .2, at[1] + .01, at[2] + wide * .5], [at[0] - wide * .2, at[1] + .075 * k, at[2] + wide * .56], .0016 * k, '#8a8a84', 4)
  } else if (kind === 'denture') {
    jaw(s, teeth, place(.012 * k, 0), wide, 1, '#d98a86', '#f2eee2', false)
    jaw(s, teeth, place(.034 * k, -.12), wide, -1, '#d4827f', '#f2eee2', false)
  } else {
    // An upper plate alone, with its palate.
    jaw(s, teeth, place(.02 * k, 0), wide, -1, '#d98a86', '#f2eee2', false)
    s.plain.add(new T.SphereGeometry(wide * .4, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .3, 1.1).translate(0, 0, -wide * .28).applyMatrix4(place(.02 * k, 0)), '#cf7b78')
  }
}

// A molar a hand high, of painted plaster, on a turned stand: crown, neck and two roots.
function bigTooth(s: Set, x: number, y: number, z: number, high: number) {
  const ivory = '#ece6d2', k = high / .2
  s.plain.add(new T.CylinderGeometry(.03 * k, .034 * k, .012 * k, 12).translate(x, y + .006 * k, z), '#3a2a20')
  s.plain.add(new T.CylinderGeometry(.004 * k, .004 * k, .03 * k, 6).translate(x, y + .025 * k, z), '#8a8a84')
  for (const side of [-1, 1]) s.plain.add(new T.ConeGeometry(.02 * k, .1 * k, 8).rotateZ(Math.PI + side * .16).translate(x + side * .018 * k, y + .085 * k, z), '#e0d6b8')
  const crown = new T.SphereGeometry(.042 * k, 12, 8).scale(1, .8, .86), at = crown.getAttribute('position')
  // Four cusps pressed into the biting face.
  for (let i = 0; i < at.count; i++) if (at.getY(i) > .012 * k) at.setY(i, at.getY(i) - .012 * k * Math.cos(at.getX(i) / (.042 * k) * Math.PI) * Math.cos(at.getZ(i) / (.036 * k) * Math.PI) * .7)
  crown.computeVertexNormals()
  s.plain.add(crown.translate(x, y + .16 * k, z), ivory)
}

// Fill the showcase: shelves at the given heights between x0 and x1, the goods standing about z.
export function dentalGoods(s: Set, g: T.Group, x0: number, x1: number, shelves: number[], z: number) {
  const teeth: Tooth[] = [], long = x1 - x0
  shelves.forEach((y, row) => {
    const n = row === 0 ? 5 : 6
    for (let i = 0; i < n; i++) {
      const x = x0 + long * (i + .5) / n, kind = (['denture', 'upper', 'cast'] as const)[(i + row * 2) % 3]
      if (row === 0 && (i === 1 || i === 3)) bigTooth(s, x, y, z + .02, i === 1 ? .2 : .15)
      else if (row === 0) setOfTeeth(s, teeth, [x, y, z], .13, 'cast', .5, (i - 2) * .12)
      else {
        // Each set on a little tilted card stand.
        s.plain.add(new T.BoxGeometry(.11, .004, .1).rotateX(-.55).translate(x, y + .03, z + .01), row === 1 ? '#5a1f24' : '#e8e2cf')
        setOfTeeth(s, teeth, [x, y + .012, z], .075 + (i % 2) * .008, kind, .55, (i - n / 2 + .5) * .1)
      }
    }
  })
  // The teeth themselves: a squashed ball each, coloured per set.
  const geo = new T.SphereGeometry(1, 6, 4)
  geo.setAttribute('color', new T.BufferAttribute(new Float32Array(geo.getAttribute('position').count * 3).fill(1), 3))
  const mesh = new T.InstancedMesh(geo, s.plain.material, teeth.length)
  teeth.forEach((tooth, i) => { mesh.setMatrixAt(i, tooth.at); mesh.setColorAt(i, col(tooth.tint)) })
  mesh.name = 'lot-1-teeth'
  g.add(mesh)
}
