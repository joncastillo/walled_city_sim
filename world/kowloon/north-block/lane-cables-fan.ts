import * as T from 'three'
import { random } from '../../../engine/objects'
import type { Parts } from './fittings'
import type { Lane } from './lane-services'
import { curveStretches, takeSpace } from './pipe-space'

// The fan: thick dusty pale pipe and hose spreading from one gathering up and across the lane, with rags, paper and
// torn plastic caught in it (U07). Nothing hangs below 2.25 m. Call first, so it has its room.
export function laneFan(soup: Parts, { at, total, half, skip, low }: Lane) {
  const roots: { s: number, side: number }[] = []
  const r = random(5519)
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const v = (s: number, o: number, y: number) => { const p = at(s, o); return new T.Vector3(p.x, y, p.z) }
  const open = (s: number) => { const p = at(s, 0); return !skip(p.x, p.z) }
  const pale = ['#d3e6d2', '#adcab4', '#f2f0df', '#dfe6d2', '#8aa999', '#f6f1dc', '#a8543e', '#c2bda8']
  for (let s = 11, gap = 0; s < total - 4; s += gap) {
    const side = r() < .5 ? -1 : 1
    gap = .5
    if (!open(s) || !open(s + 1.6)) continue
    gap = (low ? 14 : 5.5) + r() * 2
    const root = v(s, side * (half - .1), 2.36)
    roots.push({ s, side })
    for (let k = 0, n = low ? 20 : 150; k < n; k++) {
      const far = .35 + r() * 1.3, end = v(s + far, side * (half - .07 - r() * (half * 2 - .14)), 2.5 + r() * 1.1)
      const mid = root.clone().lerp(end, .45).add(new T.Vector3(0, .03 + r() * .18, 0))
      const curve = new T.CatmullRomCurve3([root.clone().add(new T.Vector3(0, r() * .14, 0)), mid, end])
      const radius = .008 + r() * r() * .048
      // Tied together at the root, so only their free lengths ask for room.
      if (!takeSpace(curveStretches(curve, radius * .8, 10).slice(3))) continue
      // Crusted: the skin is pushed in and out, and darkened in the hollows.
      const skin = new T.TubeGeometry(curve, low ? 12 : 34, radius, low ? 4 : 7), q0 = skin.getAttribute('position'), n0 = skin.getAttribute('normal')
      for (let i = 0; i < q0.count; i++) {
        const lump = Math.sin(q0.getX(i) * 140) * Math.sin(q0.getY(i) * 170) * Math.sin(q0.getZ(i) * 155) * radius * .45
        q0.setXYZ(i, q0.getX(i) + n0.getX(i) * lump, q0.getY(i) + n0.getY(i) * lump, q0.getZ(i) + n0.getZ(i) * lump)
      }
      skin.computeVertexNormals()
      soup.add(skin, pick(pale))
      const tint = skin.getAttribute('color')
      for (let i = 0; i < q0.count; i++) {
        const f = .62 + .38 * Math.abs(Math.sin(q0.getX(i) * 23 + q0.getY(i) * 41) * Math.sin(q0.getZ(i) * 31 + i * .7))
        const crust = Math.sin(q0.getX(i) * 11 + 2) * Math.sin(q0.getY(i) * 17) * Math.sin(q0.getZ(i) * 13) > .22
        tint.setXYZ(i, tint.getX(i) * f * (crust ? .55 : 1), tint.getY(i) * f * (crust ? .34 : .98), tint.getZ(i) * f * (crust ? .2 : .93))
      }
      const along = curve.getPoint(.3 + r() * .6)
      if (r() < .25) soup.add(new T.CylinderGeometry(radius * 1.6, radius * 1.6, .05, 6).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), curve.getTangent(.5))), '#57524a', ...curve.getPoint(.5).toArray())
      if (r() < .55 && along.y > 2.5) {
        const g = new T.PlaneGeometry(.1 + r() * .15, .12 + r() * .18, 8, 10), q = g.getAttribute('position'), yaw = r() * 3
        const phase = r() * 6
        for (let i = 0; i < q.count; i++) {
          const x = q.getX(i), y = q.getY(i)
          const torn = .55 + .45 * Math.abs(Math.sin(y * 41 + x * 57 + phase))
          q.setXYZ(i, x * torn, y * (.7 + .3 * torn) + .03 * Math.sin(x * 47 + phase), .045 * Math.sin(x * 52 + y * 29 + phase) + .03 * Math.sin(y * 61 - x * 33))
        }
        g.computeVertexNormals()
        const color = pick(['#ddd8c6', '#b9b09a', '#a8826e', '#e6e2d2', '#93382a'])
        for (const [sheet, turn] of [[g.clone(), 0], [g, Math.PI]] as const) {
          soup.add(sheet, color, along.x, along.y - .06, along.z, yaw + turn)
          const shade = sheet.getAttribute('color'), p = sheet.getAttribute('position')
          for (let i = 0; i < p.count; i++) {
            const f = .5 + .5 * Math.abs(Math.sin(p.getX(i) * 37 + p.getY(i) * 53) * Math.cos(p.getZ(i) * 44 + i))
            shade.setXYZ(i, shade.getX(i) * f, shade.getY(i) * f * .96, shade.getZ(i) * f * .88)
          }
        }
      }
    }
  }
  return roots
}
