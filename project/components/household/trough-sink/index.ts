// A food workshop's washing sink: a cast terrazzo trough on two rendered brick piers, a bib tap on a galvanised riser,
// a waste trap, a wet cloth over the lip and greens standing in the water. The riser is on the -X end. All of it is inferred from common practice.
// Metres. Floor at y 0, the front towards +Z, the wall at z = -.3. Nothing but the splash strip stands above .86, so it
// fits under a window with its sill at .9.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { asWater } from '../../../materials/water'

let made: Record<'terrazzo' | 'render' | 'zinc' | 'brass' | 'lead' | 'water' | 'scum' | 'rust' | 'cloth' | 'leaf' | 'stalk' | 'soap' | 'brick' | 'stain' | 'valve', T.Material> | undefined
function finishes() {
  if (made) return made
  const r = random(211)
  const speckled = (base: string, chips: string[], count: number, size: number, grime: number) => canvasMap(512, 512, c => {
    c.fillStyle = base; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < count; i++) {
      c.fillStyle = chips[i % chips.length]
      c.beginPath(); c.ellipse(r() * 512, r() * 512, .6 + r() * size, .6 + r() * size * .7, r() * 3, 0, 7); c.fill()
    }
    // Lime scale, green slime and iron marks run down the faces.
    for (let i = 0; i < grime; i++) {
      const x = r() * 512, y = r() * 300, long = 30 + r() * 200
      const g = c.createLinearGradient(0, y, 0, y + long)
      const tone = ['72,52,26', '58,66,34', '120,62,24', '40,32,22'][i % 4]
      g.addColorStop(0, `rgba(${tone},.42)`); g.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = g; c.fillRect(x, y, 2 + r() * r() * 16, long)
    }
  })
  const std = (p: T.MeshStandardMaterialParameters) => new T.MeshStandardMaterial(p)
  const terrazzo = speckled('#a9a597', ['#4f4a40', '#d9d5c6', '#7d6a55', '#5d6a60', '#bdb8a8'], 5200, 3.2, 60)
  const render = speckled('#8d887a', ['#6f6a5e', '#a29d8e', '#57524a'], 2600, 2.4, 90)
  const check = canvasMap(128, 256, c => {
    c.fillStyle = '#b9b4a2'; c.fillRect(0, 0, 128, 256)
    for (let i = 0; i < 128; i += 26) { c.fillStyle = 'rgba(64,86,120,.4)'; c.fillRect(i, 0, 9, 256) }
    for (let i = 0; i < 256; i += 26) { c.fillStyle = 'rgba(64,86,120,.4)'; c.fillRect(0, i, 128, 9) }
    for (let i = 0; i < 2400; i++) { c.fillStyle = i % 3 ? 'rgba(92,76,50,.2)' : 'rgba(240,236,220,.25)'; c.fillRect(r() * 128, r() * 256, 1 + r() * 2, 1) }
  })
  return made = {
    terrazzo: std({ map: terrazzo, roughness: .28 }),
    render: std({ map: render, bumpMap: render, bumpScale: 2, roughness: .9 }),
    zinc: std({ color: '#d4d8ce', map: render, roughness: .42, metalness: .6 }),
    brass: std({ color: '#9a7c3c', roughness: .35, metalness: .8 }),
    lead: std({ color: '#55574f', roughness: .6, metalness: .45 }),
    water: std({ color: '#7f8f82', roughness: .04, metalness: .2, transparent: true, opacity: .6, depthWrite: false }),
    // The greasy line left where the water usually stands, ragged along its top.
    scum: std({ color: '#4c4a28', roughness: .5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      alphaMap: canvasMap(256, 32, c => {
        c.fillStyle = '#000'; c.fillRect(0, 0, 256, 32)
        for (let x = 0; x < 256; x += 2) {
          const high = 7 + r() * r() * 22
          c.fillStyle = `rgba(255,255,255,${.35 + r() * .45})`; c.fillRect(x, 32 - high, 2, high)
        }
      }) }),
    rust: std({ color: '#7a4a2a', map: render, roughness: .85, metalness: .25 }),
    cloth: std({ map: check, roughness: .96, side: T.DoubleSide }),
    leaf: std({ color: '#3d5a24', roughness: .6, side: T.DoubleSide }),
    stalk: std({ color: '#b9c48a', roughness: .5 }),
    soap: std({ color: '#c6a24a', roughness: .4 }),
    brick: std({ color: '#7c3f2c', map: render, roughness: .95 }),
    stain: std({ color: '#1c1a12', transparent: true, opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: .2,
      alphaMap: canvasMap(64, 64, c => {
        const g = c.createRadialGradient(32, 32, 3, 32, 32, 31)
        g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64)
      }) }),
    valve: std({ color: '#8c2a20', roughness: .5, metalness: .3 }),
  }
}

export function troughSink(seed = 1) {
  const m = finishes(), g = new T.Group(), r = random(seed + 5)
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  const block = (w: number, h: number, d: number, material: T.Material, x: number, y: number, z: number, soft = .008) =>
    add(new RoundedBoxGeometry(w, h, d, 3, soft), material, x, y, z)
  const tube = (points: number[][], radius: number, material: T.Material) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(p[0], p[1], p[2])), false, 'catmullrom', .08), points.length * 14, radius, 10), material, 0, 0, 0)

  // The trough: floor, four walls and a rolled lip. Outside .66 by .46, .24 deep, its lip at .8.
  const wide = .66, back = -.3, front = .16, mid = (back + front) / 2, deep = front - back, top = .8, low = .56
  block(wide, .045, deep, m.terrazzo, 0, low + .0225, mid)
  for (const s of [-1, 1]) block(.05, top - low, deep, m.terrazzo, s * (wide / 2 - .025), (top + low) / 2, mid)
  for (const z of [back + .025, front - .025]) block(wide - .08, top - low, .05, m.terrazzo, 0, (top + low) / 2, z)
  for (const s of [-1, 1]) block(.058, .022, deep + .008, m.terrazzo, s * (wide / 2 - .025), top, mid, .01)
  for (const z of [back + .025, front - .025]) block(wide - .05, .022, .058, m.terrazzo, 0, top, z, .01)
  // A splash strip of cement on the wall, and the dark line of damp round the waste.
  block(wide + .04, .07, .014, m.render, 0, top + .04, back + .007, .004)
  add(new T.CircleGeometry(.024, 20).rotateX(-Math.PI / 2), m.brass, .1, low + .046, mid)
  add(new T.CircleGeometry(.014, 14).rotateX(-Math.PI / 2), m.lead, .1, low + .0465, mid)
  // Water to a finger or two below the lip, with its tide line round the inside.
  const level = .745, inside = wide - .1, across = deep - .1
  asWater(add(new T.PlaneGeometry(inside, across).rotateX(-Math.PI / 2), m.water, 0, level, mid),
    { depth: level - low - .045, freeboard: top + .011 - level, wall: '#8f8b7e', rim: '#d6d2c2', square: true })
  for (const s of [-1, 1]) {
    add(new T.PlaneGeometry(across, .022).rotateY(-s * Math.PI / 2), m.scum, s * (inside / 2 - .0008), level + .01, mid)
    add(new T.PlaneGeometry(inside, .022).rotateY(s > 0 ? Math.PI : 0), m.scum, 0, level + .01, mid + s * (across / 2 - .0008))
  }
  // Trimmings from the greens afloat on it.
  for (let i = 0; i < 11; i++) {
    const bit = add(new T.PlaneGeometry(.012 + r() * .022, .0035).rotateX(-Math.PI / 2), i % 3 ? m.leaf : m.stalk, -.12 + r() * .34, level + .0008, mid - .11 + r() * .2)
    bit.rotation.y = r() * Math.PI
  }

  // Two brick piers under the ends, rendered, with the render knocked off a corner of one.
  for (const s of [-1, 1]) block(.11, low, deep - .06, m.render, s * (wide / 2 - .075), low / 2, mid - .02, .012)
  for (let row = 0; row < 3; row++) block(.085 - (row % 2) * .03, .048, .012, m.brick, -(wide / 2 - .062) - (row % 2) * .014, .035 + row * .058, mid - .02 + (deep - .06) / 2 - .002, .003)

  // Waste: down from the trough, a trap, and into the wall.
  tube([[.1, low, mid], [.1, .3, mid], [.1, .23, mid - .04], [.06, .22, mid - .08], [.02, .27, mid - .1], [.02, .3, mid - .14], [.02, .3, back]], .024, m.lead)
  for (const [y, z] of [[.53, mid], [.33, mid]]) add(new T.CylinderGeometry(.031, .031, .022, 14), m.zinc, .1, y, z)

  // The riser comes up the wall past the end of the trough, with a stopcock, and crosses to a bib tap over the middle.
  const wall = back + .03, up = -.4
  tube([[up, 0, wall], [up, .8, wall], [up + .01, .855, wall], [up + .07, .865, wall], [-.02, .865, wall]], .0125, m.zinc)
  // Screwed sockets at the joints, each weeping rust down the pipe, and a collar where it leaves the floor.
  for (const y of [.3, .775]) {
    add(new T.CylinderGeometry(.0175, .0175, .034, 8), m.zinc, up, y, wall)
    add(new T.CylinderGeometry(.0132, .0132, .03 + r() * .03, 10, 1, true), m.rust, up, y - .037, wall)
  }
  add(new T.CylinderGeometry(.0175, .0175, .034, 8).rotateZ(Math.PI / 2), m.zinc, up + .09, .865, wall)
  add(new T.CylinderGeometry(.022, .03, .018, 14), m.rust, up, .009, wall)
  // Saddle clips, a screw each side.
  for (const y of [.14, .5]) {
    block(.062, .018, .006, m.rust, up, y, wall - .026, .002)
    add(new T.TorusGeometry(.0145, .0035, 6, 16, Math.PI).rotateX(Math.PI / 2), m.rust, up, y, wall)
    for (const s of [-1, 1]) add(new T.SphereGeometry(.005, 8, 6), m.lead, up + s * .023, y, wall - .022)
  }
  // The stopcock stands high enough to reach and to see: body, stem, and a spoked red wheel.
  add(new T.CylinderGeometry(.02, .02, .05, 6), m.brass, up, .66, wall)
  add(new T.CylinderGeometry(.007, .007, .04, 8).rotateX(Math.PI / 2), m.brass, up, .66, wall + .028)
  add(new T.TorusGeometry(.033, .006, 8, 22), m.valve, up, .66, wall + .05)
  for (const turn of [.4, .4 + Math.PI / 2]) add(new T.CylinderGeometry(.0032, .0032, .064, 6).rotateZ(turn), m.valve, up, .66, wall + .05)
  tube([[-.02, .865, wall], [-.02, .865, wall + .085], [-.02, .852, wall + .112], [-.02, .825, wall + .115]], .012, m.brass)
  add(new T.CylinderGeometry(.015, .015, .026, 6).rotateX(Math.PI / 2), m.brass, -.02, .865, wall + .03)
  add(new T.CylinderGeometry(.0045, .0045, .035, 8), m.brass, -.02, .885, wall + .07)
  add(new T.CylinderGeometry(.005, .005, .06, 8).rotateZ(Math.PI / 2), m.brass, -.02, .902, wall + .07)
  // A drip hangs from the spout.
  add(new T.SphereGeometry(.0055, 8, 6).scale(1, 1.5, 1), m.water, -.02, .808, wall + .115)

  // Chinese chives for the filling, standing in the water with their white ends down, tied with straw.
  for (let i = 0; i < 46; i++) {
    const x = -.2 + r() * .09, z = mid - .02 + r() * .09, lean = -.04 - r() * .1, tip = .82 + r() * .1
    tube([[x, .61, z], [x + lean * .25, .775, z + (r() - .5) * .02]], .0036, m.stalk)
    tube([[x + lean * .25, .775, z], [x + lean * .7, .83, z + (r() - .5) * .06], [x + lean * 1.4, tip + .02 - r() * .07, z + (r() - .5) * .1]], .0024, m.leaf)
  }
  add(new T.TorusGeometry(.048, .004, 6, 20).rotateX(Math.PI / 2), m.soap, -.175, .765, mid + .025)

  // A check cloth thrown over the front lip, falling in folds outside and lying inside.
  const cloth = new T.PlaneGeometry(.2, .36, 16, 24), at = cloth.attributes.position
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i), v = at.getY(i) + .18, over = v - .22
    const fold = Math.sin(u * 75 + v * 9) * .007 + Math.sin(u * 160) * .002
    // v runs from the hem outside (0) over the lip to the end inside.
    const y = over < 0 ? top + .017 + over * .96 : top + .017 - Math.max(0, over - .05)
    const z = over < 0 ? front + .012 + fold * Math.min(1, -over * 14) : over < .05 ? front + .012 - over * 1.4 : front - .058 - Math.abs(fold)
    at.setXYZ(i, u * (1 - .2 * Math.max(0, -over)) + .012 * Math.sin(v * 30), y + (over < -.19 ? .014 * Math.sin(u * 40) : 0), z)
  }
  cloth.computeVertexNormals()
  add(cloth, m.cloth, .15, 0, 0)

  // Yellow washing soap and a bundled loofah on the back corner of the lip.
  block(.085, .032, .052, m.soap, -.25, top + .027, back + .045, .012).rotation.y = .25
  add(new T.CapsuleGeometry(.024, .075, 4, 12).rotateZ(Math.PI / 2), m.stalk, .24, top + .034, back + .05).rotation.y = -.4

  // Water run down the floor under the front edge.
  add(new T.PlaneGeometry(.8, .6).rotateX(-Math.PI / 2), m.stain, .02, .004, .06)
  return g
}
