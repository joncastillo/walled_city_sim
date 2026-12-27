// Parts shared by the upper-floor pieces copied from public/references/study-5.jpg. Road frame, metres: x east,
// z south into the city. `wall` is the z of a floor's front face and `out` counts from it toward the street (-z).
import * as T from 'three'
import { box, rod, type XYZ } from '../../../../../../../engine/objects'
import { painted } from '../../../../../../materials/painted'
import { scan } from '../../../../../../materials/scans'

export function finishes() {
  const rusty = (color: string) => {
    const m = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color, roughness: .85, metalness: .25, envMapIntensity: .35 })
    m.userData.grain = .6
    return m
  }
  return {
    white: painted('grimycream', '#f6f6f0', .5), cream: painted('grimycream', '#f2e6c4', .5),
    red: rusty('#b0574a'), dark: rusty('#4a4038'), brownTin: rusty('#a5856a'), blackTin: rusty('#3c3a37'), greyTin: rusty('#9a9a94'),
    black: new T.MeshStandardMaterial({ color: '#0e0d0c', roughness: 1 }),
    glass: new T.MeshStandardMaterial({ color: '#202a2c', roughness: .16, metalness: .5, envMapIntensity: .8 }),
  }
}
export type Finishes = ReturnType<typeof finishes>

/** A slab on the wall from x0..x1, y0..y1, standing `out` proud. Its back is sunk 4 mm, never flush. */
export function panel(o: T.Object3D, x0: number, x1: number, y0: number, y1: number, wall: number, out: number, m: T.Material) {
  return box(o, [(x0 + x1) / 2, (y0 + y1) / 2, wall + .004 - (out + .004) / 2], [x1 - x0, y1 - y0, out + .004], m)
}

/** A casement light: four rails round an old pane, `cols` by `rows` glazing bars. Faces -z about its own origin. */
export function sash(w: number, h: number, cols: number, rows: number, frame: T.Material, glass: T.Material) {
  const o = new T.Group(), t = .032
  box(o, [0, 0, .004], [w - t, h - t, .005], glass)
  for (const s of [-1, 1]) {
    box(o, [s * (w - t) / 2, 0, 0], [t, h, .03], frame)
    box(o, [0, s * (h - t) / 2, -.001], [w - 2 * t, t, .028], frame)
  }
  for (let i = 1; i < cols; i++) box(o, [-w / 2 + i * w / cols, 0, -.006], [.014, h - 2 * t, .012], frame)
  for (let i = 1; i < rows; i++) box(o, [0, -h / 2 + i * h / rows, -.008], [w - 2 * t, .014, .012], frame)
  return o
}

/** Round bars run between points, each pair a rod. */
export function bars(o: T.Object3D, pairs: [XYZ, XYZ][], radius: number, m: T.Material, sides = 8) {
  for (const [a, b] of pairs) rod(o, a, b, radius, m, sides)
}
