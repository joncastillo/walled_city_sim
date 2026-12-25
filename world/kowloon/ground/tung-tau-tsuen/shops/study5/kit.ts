// Parts shared by the upper-floor pieces copied from public/references/study-5.jpg. Road frame, metres: x east,
// z south into the city. `wall` is the z of a floor's front face and `out` counts from it toward the street (-z).
import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { painted, paintedMap } from '../../../../../../materials/painted'
import { scan } from '../../../../../../materials/scans'
import { leafBlade, leafFinishes } from '../../../kwong-ming/walls-plants'

export function finishes() {
  const rusty = (color: string) => {
    const m = new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color, roughness: .85, metalness: .25, envMapIntensity: .35 })
    m.userData.grain = .6
    return m
  }
  const flaking = (color: string) => {
    const m = new T.MeshStandardMaterial({ ...scan('peeling_painted_wall'), color, roughness: 1, envMapIntensity: .3 })
    m.userData.grain = 1.1
    return m
  }
  // Rosewood has a colour picture only.
  const timber = (color: string) => {
    const m = new T.MeshStandardMaterial({ map: paintedMap('rosewood', 'color'), color, roughness: .84 })
    m.userData.grain = .8
    return m
  }
  return {
    white: painted('grimycream', '#f6f6f0', .5), greenWhite: painted('grimycream', '#cfeedd', .5), red: rusty('#b0574a'), dark: rusty('#4a4038'),
    brownTin: rusty('#a5856a'), blackTin: rusty('#3c3a37'), greyTin: rusty('#9a9a94'), blue: rusty('#6c92b8'),
    cream: painted('grimycream', '#f2e6c4', .5),
    wood: timber('#c08468'), plank: timber('#96785e'),
    frame: painted('grimycream', '#f4f2e8', .6),
    paleWall: flaking('#cdbab0'), blueWall: flaking('#8e9ba6'), darkWall: flaking('#6a655e'),
    pier: painted('barecement', '#b4b2aa', .9), ledge: painted('barecement', '#e0dacb', .9),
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

/** Cloth over a pole or a line: its top hem at `y`, folds that deepen toward an uneven foot. */
export function cloth(o: T.Object3D, at: XYZ, w: number, h: number, color: string, seed: number) {
  const r = random(seed), g = new T.PlaneGeometry(w, h, 12, 10), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w, v = p.getY(i) / h + .5
    p.setXYZ(i, p.getX(i) * (1 - .2 * Math.sin(v * Math.PI)), p.getY(i) + (v < .01 ? (r() - .5) * h * .1 : -Math.abs(u) * h * .06 * v),
      Math.sin(u * 19 + seed) * .026 * (1.15 - v))
  }
  g.computeVertexNormals()
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: painted('sacking').map, color, side: T.DoubleSide, roughness: 1 }))
  m.position.set(at[0], at[1] - h / 2, at[2])
  o.add(m)
  return m
}

/** A shirt or jacket on a wire hanger whose hook is at `at`. */
export function shirt(o: T.Object3D, at: XYZ, w: number, h: number, color: string) {
  const s = new T.Shape([[-.14, 0], [-.3, -.04], [-.5, -.34], [-.36, -.4], [-.27, -.24], [-.3, -1], [.3, -1], [.27, -.24], [.36, -.4], [.5, -.34], [.3, -.04], [.14, 0], [0, -.07]]
    .map(([x, y]) => new T.Vector2(x * w, y * h)))
  const g = new T.ShapeGeometry(s)
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: .95 }))
  m.position.set(at[0], at[1] - .07, at[2])
  o.add(m)
  wire(o, [[at[0] - w * .2, at[1] - .09, at[2] + .006], [at[0], at[1] - .055, at[2] + .006], [at[0] + w * .2, at[1] - .09, at[2] + .006]], .004, '#77746a')
  wire(o, [[at[0], at[1] - .058, at[2] + .006], [at[0] + .012, at[1] - .015, at[2] + .006], [at[0] - .008, at[1], at[2] + .006]], .0035, '#77746a')
}

/** Leaves on crooked stems that leave `at` and reach into the box of half sizes `reach`; `droop` trails downward. */
export function foliage(o: T.Object3D, at: XYZ, reach: XYZ, stems: number, size: number, seed: number, droop = false) {
  const r = random(seed), leaves = leafFinishes()
  for (let s = 0; s < stems; s++) {
    const end: XYZ = [at[0] + (r() - .5) * 2 * reach[0], at[1] + (droop ? -1 : 1) * reach[1] * (.45 + r() * .55), at[2] + (r() - .5) * 2 * reach[2]]
    const mid: XYZ = [(at[0] + end[0]) / 2 + (r() - .5) * reach[0], at[1] + (end[1] - at[1]) * (droop ? .2 : .65), (at[2] + end[2]) / 2]
    wire(o, [at, mid, end], .004, '#4a4224')
    for (let k = 0; k < 11; k++) {
      const t = .25 + k * .075, a = t < .5 ? at : mid, b = t < .5 ? mid : end, u = t < .5 ? t * 2 : t * 2 - 1
      const leaf = new T.Mesh(leafBlade, leaves[(s + k) % 3])
      leaf.position.set(a[0] + (b[0] - a[0]) * u + (r() - .5) * size, a[1] + (b[1] - a[1]) * u + (r() - .5) * size * .6, a[2] + (b[2] - a[2]) * u + (r() - .5) * size * .6)
      leaf.rotation.set((r() - .5) * 1.8, r() * 6.3, (r() - .5) * 2.6)
      leaf.scale.setScalar(size * (.6 + r() * .7))
      o.add(leaf)
    }
  }
}

/** Rust runs and grime laid as a film 3 mm in front of a surface at depth z. */
export function runs(o: T.Object3D, x0: number, x1: number, y0: number, y1: number, z: number, seed: number, tone = '74,48,30') {
  const map = canvasMap(128, 256, c => {
    const r = random(seed)
    for (let i = 0; i < 46; i++) {
      const x = r() * 128, y = r() * r() * 200, long = 20 + r() * 120
      const fade = c.createLinearGradient(0, y, 0, y + long)
      fade.addColorStop(0, 'rgba(' + tone + ',' + (.2 + r() * .35) + ')'); fade.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = fade; c.fillRect(x, y, 1 + r() * r() * 9, long)
    }
  })
  const m = new T.Mesh(new T.PlaneGeometry(x1 - x0, y1 - y0), new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .9 }))
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, z - .003)
  m.rotation.y = Math.PI
  o.add(m)
}

/** Round bars run between points, each pair a rod. */
export function bars(o: T.Object3D, pairs: [XYZ, XYZ][], radius: number, m: T.Material, sides = 8) {
  for (const [a, b] of pairs) rod(o, a, b, radius, m, sides)
}
