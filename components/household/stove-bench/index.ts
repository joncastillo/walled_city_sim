// A workshop cooking bench: tiled concrete top on tiled cheeks, a cast iron gas ring with its flame, a steamer or a
// lidded stock pot on it, a greasy tiled splashback and the orange hose running back to the bottle. After common
// Hong Kong kitchen building; inferred. Metres, floor at y 0, front towards +Z, the wall at z = -.27.
import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { steamer } from '../../props/steamer'

let made: Record<'tile' | 'splash' | 'render' | 'iron' | 'tin' | 'brass' | 'hose' | 'black' | 'flame' | 'crock' | 'glassDark' | 'glassOil', T.Material> | undefined
function finishes() {
  if (made) return made
  const r = random(523)
  // Square glazed tiles, four to the picture, with dirty joints, crazing, a chip or two and grease run down.
  const tiles = (grease: number) => canvasMap(512, 512, c => {
    c.fillStyle = '#4d4638'; c.fillRect(0, 0, 512, 512)
    for (let x = 0; x < 2; x++) for (let y = 0; y < 2; y++) {
      const tone = 196 + Math.floor(r() * 22)
      c.fillStyle = `rgb(${tone},${tone - 3},${tone - 18})`; c.fillRect(x * 256 + 5, y * 256 + 5, 246, 246)
      for (let i = 0; i < 240; i++) { c.fillStyle = 'rgba(100,80,40,.14)'; c.fillRect(x * 256 + 6 + r() * 240, y * 256 + 6 + r() * 240, 1 + r() * 3, 1 + r() * 2) }
    }
    c.strokeStyle = 'rgba(70,55,35,.45)'; c.lineWidth = 1
    for (let i = 0; i < 9; i++) { let px = r() * 512, py = r() * 512; c.beginPath(); c.moveTo(px, py); for (let k = 0; k < 5; k++) c.lineTo(px += (r() - .5) * 46, py += (r() - .3) * 36); c.stroke() }
    c.fillStyle = '#6d5a42'
    for (let i = 0; i < 3; i++) { c.beginPath(); const px = r() < .5 ? 6 : 262, py = 6 + r() * 480; c.moveTo(px, py); c.lineTo(px + 30 * r() + 8, py + 4); c.lineTo(px, py + 24 * r() + 8); c.fill() }
    for (let i = 0; i < grease; i++) {
      const px = r() * 512, py = r() * 380, long = 30 + r() * 200
      const g = c.createLinearGradient(0, py, 0, py + long)
      g.addColorStop(0, `rgba(92,56,14,${.25 + r() * .3})`); g.addColorStop(1, 'rgba(92,56,14,0)')
      c.fillStyle = g; c.fillRect(px, py, 3 + r() * r() * 26, long)
    }
  })
  const std = (p: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial(p)
  const top = tiles(18), back = tiles(16)
  return made = {
    tile: std({ map: top, roughness: .28 }),
    splash: std({ map: back, color: '#d8cfb8', roughness: .24 }),
    render: std({ color: '#77725f', roughness: .92 }),
    iron: std({ color: '#26221e', roughness: .55, metalness: .5 }),
    tin: std({ color: '#8f9089', roughness: .42, metalness: .7 }),
    brass: std({ color: '#8d7038', roughness: .4, metalness: .8 }),
    hose: std({ color: '#b4591c', roughness: .55 }),
    black: std({ color: '#141312', roughness: .35 }),
    flame: new T.MeshBasicMaterial({ color: '#5f8dff', transparent: true, opacity: .75, depthWrite: false, blending: T.AdditiveBlending }),
    crock: std({ color: '#4a2c18', roughness: .25 }),
    glassDark: std({ color: '#1c120a', roughness: .08, metalness: .25 }),
    glassOil: std({ color: '#9a7420', roughness: .08, metalness: .2 }),
  }
}

/** `steam` sets bamboo steamers on the ring; otherwise a lidded stock pot and a ladle. */
export function stoveBench(steam: boolean, seed = 1) {
  const m = finishes(), g = new T.Group(), r = random(seed + 9)
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  // A slab whose tiles keep their .15 size on every face.
  const slab = (w: number, h: number, d: number, material: T.Material, x: number, y: number, z: number) => {
    const box = new T.BoxGeometry(w, h, d), uv = box.attributes.uv
    const sizes = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]
    for (let i = 0; i < uv.count; i++) { const [a, b] = sizes[i >> 2]; uv.setXY(i, uv.getX(i) * a / .3, uv.getY(i) * b / .3) }
    for (const t of [m.tile, m.splash] as T.MeshStandardMaterial[]) t.map!.wrapS = t.map!.wrapT = T.RepeatWrapping
    return add(box, material, x, y, z)
  }
  const tube = (points: number[][], radius: number, material: T.Material) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(p[0], p[1], p[2])), false, 'catmullrom', .2), points.length * 14, radius, 8), material, 0, 0, 0)

  const wide = .68, back = -.27, front = .21, mid = (back + front) / 2, deep = front - back, top = .7
  slab(wide, .075, deep, m.tile, 0, top - .0375, mid)
  for (const s of [-1, 1]) slab(.075, top - .075, deep - .03, m.tile, s * (wide / 2 - .045), (top - .075) / 2, mid - .015)
  slab(wide - .165, .03, deep - .06, m.render, 0, .2, mid - .03)
  slab(wide, .38, .016, m.splash, 0, top + .19, back + .008)

  // The ring: an iron body with its knob on the front edge, four pot bearers and a crown of blue flame.
  const z = -.045
  add(new T.CylinderGeometry(.13, .15, .045, 28), m.iron, 0, top + .022, z)
  add(new T.TorusGeometry(.075, .012, 8, 28).rotateX(Math.PI / 2), m.black, 0, top + .048, z)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4
    add(new T.BoxGeometry(.11, .045, .016), m.iron, Math.cos(a) * .14, top + .06, z + Math.sin(a) * .14).rotation.y = -a
  }
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2, flame = add(new T.ConeGeometry(.0065, .026 + r() * .012, 6), m.flame, Math.cos(a) * .088, top + .066, z + Math.sin(a) * .088)
    flame.rotation.set(Math.sin(a) * .55, 0, -Math.cos(a) * .55)
  }
  tube([[0, top + .025, z + .14], [0, top - .03, front - .01], [0, top - .038, front + .012]], .012, m.brass)
  add(new T.CylinderGeometry(.026, .03, .022, 14).rotateX(Math.PI / 2), m.black, 0, top - .038, front + .02)
  add(new T.BoxGeometry(.008, .04, .006), m.tin, 0, top - .038, front + .033).rotation.z = .5
  // Down behind the cheek and along the foot of the wall to the bottle.
  tube([[0, top + .02, z - .14], [-.08, top + .03, back + .05], [-.2, top - .09, back + .03], [-.25, .3, back + .05], [-.32, .05, back + .08], [-.42, .02, back + .12]], .011, m.hose)

  // What stands on the ring.
  const on = top + .085
  if (steam) {
    const stack = steamer(3, seed, false)
    stack.position.set(0, on - .355, z)
    g.add(stack)
    const lid = [[0, .06], [.08, .052], [.15, .03], [.188, .006], [.19, 0]].map(([x, y]) => new T.Vector2(x, y))
    add(new T.LatheGeometry(lid, 36), m.crock, 0, on - .355 + .632 + 3 * .088 - .004, z)
    add(new T.TorusGeometry(.03, .008, 6, 16, Math.PI), m.iron, 0, on - .355 + .632 + 3 * .088 + .055, z)
  } else {
    const pot = [[0, 0], [.15, 0], [.162, .012], [.165, .24], [.175, .248], [.166, .255], [.157, .248], [.154, .03], [0, .02]]
    add(new T.LatheGeometry(pot.map(([x, y]) => new T.Vector2(x, y)), 36), m.tin, 0, on, z)
    // The lid sits askew so the steam gets out.
    const lid = add(new T.LatheGeometry([[.172, 0], [.15, .018], [.07, .032], [0, .034]].map(([x, y]) => new T.Vector2(x, y)), 36), m.tin, .022, on + .262, z + .012)
    lid.rotation.z = -.09
    add(new T.SphereGeometry(.022, 12, 8), m.black, .025, on + .302, z + .012)
    for (const s of [-1, 1]) tube([[s * .163, on + .19, z - .045], [s * .208, on + .19, z - .03], [s * .208, on + .19, z + .03], [s * .163, on + .19, z + .045]], .0085, m.iron)
    // A ladle laid on the tiles.
    add(new T.SphereGeometry(.045, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m.tin, .25, top + .045, front - .09)
    tube([[.268, top + .042, front - .125], [.285, top + .02, back + .18], [.29, top + .014, back + .09]], .007, m.tin)
    // A shelf for the seasonings on two iron brackets: oil and soy bottles, a salt jar.
    add(new T.BoxGeometry(.6, .022, .15), m.crock, 0, 1.36, back + .075)
    for (const s of [-1, 1]) tube([[s * .25, 1.35, back + .13], [s * .25, 1.24, back + .008], [s * .25, 1.35, back + .008]], .006, m.iron)
    const bottle = new T.LatheGeometry([[0, 0], [.032, 0], [.035, .01], [.035, .13], [.013, .18], [.013, .215], [0, .216]].map(([x, y]) => new T.Vector2(x, y)), 20)
    const jar = new T.LatheGeometry([[0, 0], [.045, 0], [.052, .02], [.052, .09], [.035, .11], [.038, .122], [0, .124]].map(([x, y]) => new T.Vector2(x, y)), 22)
    for (const [x, finish, shape, tall] of [[-.23, m.glassDark, bottle, 1], [-.14, m.glassOil, bottle, .92], [-.04, m.crock, jar, 1.1], [.09, m.tin, jar, .85], [.2, m.glassDark, bottle, 1.08]] as const) {
      add(shape, finish, x, 1.371, back + .07 + (r() - .5) * .02).scale.y = tall
      add(new T.CylinderGeometry(.015, .015, .016, 12), m.brass, x, 1.371 + (shape === bottle ? .22 : .128) * tall, back + .07)
    }
  }
  // On the shelf: a glazed crock and a few bowls.
  const crock = [[0, 0], [.07, 0], [.1, .05], [.098, .12], [.06, .17], [.066, .185], [0, .19]].map(([x, y]) => new T.Vector2(x, y))
  add(new T.LatheGeometry(crock, 24), m.crock, -.11, .215, mid - .06)
  const bowl = new T.LatheGeometry([[0, .008], [.035, .008], [.036, 0], [.044, 0], [.075, .045], [.069, .047], [.04, .016], [0, .016]].map(([x, y]) => new T.Vector2(x, y)), 24)
  for (let i = 0; i < 4; i++) add(bowl, m.splash, .13 + r() * .01, .215 + i * .018, mid - .02 + r() * .01)
  return g
}
