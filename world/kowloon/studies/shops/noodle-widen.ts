import * as T from 'three'

// Laid out at 3.6 m wide, then opened by .4 m so the aisle between roller and table is a full metre.
export function widen(g: T.Group, from: number) {
  for (const part of g.children.slice(from)) {
    const x = new T.Box3().setFromObject(part).getCenter(new T.Vector3()).x
    if (Math.abs(x) > .3) part.position.x += Math.sign(x) * .2
  }
}
