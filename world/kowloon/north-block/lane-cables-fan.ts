import * as T from 'three'
import { random } from '../../../engine/objects'
import type { Parts } from './fittings'
import type { Lane } from './lane-services'
import { curveStretches, takeSpace } from './pipe-space'

// The fan: thick dusty pale pipe and hose spreading from one gathering up and across the lane, with rags, paper and
// torn plastic caught in it (U07). Nothing hangs below 2.25 m. Call first, so it has its room.
export function laneFan(soup: Parts, { at, total, half, skip, low }: Lane) {
  const r = random(5519)
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const v = (s: number, o: number, y: number) => { const p = at(s, o); return new T.Vector3(p.x, y, p.z) }
  const open = (s: number) => { const p = at(s, 0); return !skip(p.x, p.z) }
  const pale = ['#b4cbb6', '#8fae99', '#dcdccb', '#c8d2bc', '#6d8c7c', '#e3dfcd', '#9a4a38', '#a9b3a4']
  for (let s = 11, gap = 0; s < total - 4; s += gap) {
    const side = r() < .5 ? -1 : 1
    gap = .5
    if (!open(s) || !open(s + 1.6)) continue
    gap = (low ? 14 : 6.5) + r() * 3
    const root = v(s, side * (half - .1), 2.36)
    for (let k = 0, n = low ? 20 : 80; k < n; k++) {
      const far = .35 + r() * 1.3, end = v(s + far, side * (half - .07 - r() * (half * 2 - .14)), 2.5 + r() * 1.1)
      const mid = root.clone().lerp(end, .45).add(new T.Vector3(0, .03 + r() * .18, 0))
      const curve = new T.CatmullRomCurve3([root.clone().add(new T.Vector3(0, r() * .14, 0)), mid, end])
      const radius = .007 + r() * r() * .032
      // Tied together at the root, so only their free lengths ask for room.
      if (!takeSpace(curveStretches(curve, radius * .8, 10).slice(3))) continue
      soup.add(new T.TubeGeometry(curve, low ? 8 : 18, radius, low ? 4 : 6), pick(pale))
      const along = curve.getPoint(.3 + r() * .6)
      if (r() < .25) soup.add(new T.CylinderGeometry(radius * 1.6, radius * 1.6, .05, 6).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), curve.getTangent(.5))), '#57524a', ...curve.getPoint(.5).toArray())
      if (r() < .45 && along.y > 2.45) {
        const g = new T.PlaneGeometry(.06 + r() * .13, .08 + r() * .14, 2, 3), q = g.getAttribute('position'), yaw = r() * 3
        for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) * (.5 + r() * .8), q.getY(i) * (.7 + r() * .5), (r() - .5) * .05)
        g.computeVertexNormals()
        const color = pick(['#ddd8c6', '#b9b09a', '#a8826e', '#e6e2d2', '#93382a'])
        soup.add(g.clone(), color, along.x, along.y - .07, along.z, yaw)
        soup.add(g, color, along.x, along.y - .07, along.z, yaw + Math.PI)
      }
    }
  }
}
