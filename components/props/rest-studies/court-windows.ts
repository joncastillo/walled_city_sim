import * as T from 'three'
import { box, rod, random, type XYZ } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { scan } from '../../../materials/scans'
import { courtRooms } from './court-rooms'
import { fabric } from './fabric'
import { oldConcrete, oldTimber } from './finish'
import { draped } from './garments'

// The court is all but unlit, so each finish gives back a little of its own picture, greened by the windows.
// 'grain' is the width in metres of one tile of it, so long bars and sills are not stretched.
function lit(m: T.MeshStandardMaterial, amount: number, grain?: number) {
  m.emissive = m.color.clone().multiply(new T.Color('#cdeac4'))
  m.emissiveMap = m.map
  m.emissiveIntensity = amount
  if (grain) m.userData.grain = grain
  return m
}
const metal = (color: string) => new T.MeshStandardMaterial({ ...scan('rusty_metal_02'), color, roughness: .8, metalness: .2 })

// A hand floated block: its front face and underside are not quite straight. The top and back stay true, so what
// stands on it or lies against it stays clear.
function cast(g: T.Object3D, at: XYZ, size: XYZ, material: T.Material) {
  const [w, h, d] = size
  const geo = new T.BoxGeometry(w, h, d, Math.ceil(w / .08), Math.ceil(h / .08), Math.ceil(d / .08))
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const rough = Math.sin(x * 19 + y * 7) * .5 + Math.sin(x * 47 - y * 31 + z * 23) * .3 + Math.sin(x * 113 + y * 89) * .2
    const chip = Math.max(0, Math.sin(x * 29 + at[1] * 11) * Math.sin(x * 11.3) - .55) * .03
    const edge = (h / 2 - Math.abs(y) < .001 ? 1 : 0) * (d / 2 - z < .001 ? 1 : 0)
    if (d / 2 - z < .001) p.setZ(i, z + rough * .005 - edge * chip)
    // The underside only ever rises, so it never reaches what hangs or stands below.
    if (y + h / 2 < .001) p.setY(i, y + Math.abs(rough) * .004 + edge * chip)
    // Lay the picture at one scale on every face.
    const across = Math.abs(n.getX(i)) > .5 ? d : w, tall = Math.abs(n.getY(i)) > .5 ? d : h
    uv.setXY(i, uv.getX(i) * across / .7 + at[1], uv.getY(i) * tall / .7)
  }
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, material)
  mesh.position.set(...at)
  g.add(mesh)
}

// Dark runs of damp, as a film laid just clear of the face they stain.
function damp(g: T.Object3D, at: XYZ, w: number, h: number, seed: number) {
  const r = random(seed)
  const map = canvasMap(1024, 64, c => {
    for (let i = 0; i < 120; i++) {
      const x = r() * 1024, long = 8 + r() * r() * 56, wide = 2 + r() * r() * 22
      const run = c.createLinearGradient(0, 0, 0, long)
      run.addColorStop(0, `rgba(14,20,10,${.25 + r() * .35})`)
      run.addColorStop(1, 'rgba(14,20,10,0)')
      c.fillStyle = run
      c.beginPath(); c.moveTo(x - wide / 2, 0); c.lineTo(x + wide / 2, 0); c.lineTo(x + wide * .12, long); c.lineTo(x - wide * .12, long); c.fill()
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = `rgba(52,66,28,${.2 + r() * .3})`
      c.beginPath(); c.ellipse(r() * 1024, r() * 6, 4 + r() * 22, 2 + r() * 6, 0, 0, 7); c.fill()
    }
  })
  const film = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  film.position.set(...at)
  g.add(film)
}

// P30: the barred windows that ring the court, lit green from the tubes inside. The pane is at z 0.
export function barredWindowBand(width = 3.6, height = 1.15) {
  const g = new T.Group(), r = random(30)
  const iron = lit(metal('#3a433a'), .22, .7), frame = lit(oldConcrete('#8a8c7c', 30).clone(), .13, .7)
  const pane = new T.Mesh(new T.PlaneGeometry(width, height), courtRooms(width, height))
  pane.position.y = height / 2
  g.add(pane)
  // Timber sashes behind the bars, each light framed, and two casements swung out into the court. Uprights stop
  // a hair short of sill and head.
  const timber = lit(oldTimber('#5e6e52', 30).clone(), .1, .6)
  const tall = height - .004
  for (let i = 0; i <= 10; i++) box(g, [-width / 2 + i * width / 10, height / 2, .012], [.035, tall, .022], timber)
  // The rails are a hair thinner than the uprights, so the two never share a face.
  for (const y of [.02, height * .68, height - .02]) box(g, [0, y, .012], [width, .035, .018], timber)
  const glass = new T.MeshStandardMaterial({ color: '#4c6a54', transparent: true, opacity: .45, roughness: .15, metalness: .3, emissive: '#1c3a24', depthWrite: false, side: T.DoubleSide })
  for (const [x, turn] of [[-width * .1, -.7], [width * .3, -.45]] as const) {
    const leaf = new T.Group(); leaf.position.set(x, 0, .11); leaf.rotation.y = turn; g.add(leaf)
    const w = width / 10 - .03, high = height * .66
    for (const dx of [0, w]) box(leaf, [dx, high / 2 + .03, 0], [.026, high, .022], timber)
    for (const y of [.04, high / 2, high]) box(leaf, [w / 2, y, 0], [w, .026, .022], timber)
    add(leaf, new T.PlaneGeometry(w, high - .04), glass, [w / 2, high / 2 + .02, 0])
    // Its two hinge straps, run out from the fixed sash past one side of the bar.
    for (const y of [.14, high - .06]) rod(g, [x + .013, y, .023], [x + .013, y, .099], .003, iron, 5)
  }
  for (let x = -width / 2; x <= width / 2 + .001; x += width / 30) rod(g, [x, .002, .06], [x, height - .002, .06], .009, iron, 6)
  for (const y of [.02, height * .36, height * .72, height - .02]) box(g, [0, y, .06], [width, .022, .022], iron)
  for (const x of [-width / 2, -width * .3, width * .08, width / 2]) box(g, [x, height / 2, .065], [.05, tall, .03], iron)
  for (let x = -width * .47; x < -width * .31; x += .06) rod(g, [x, .1, .085], [x, height - .1, .085], .007, iron, 5)
  for (const y of [.1, height * .5, height - .1]) box(g, [-width * .39, y, .085], [width * .17, .025, .02], iron)
  // Rust where the rails cross the bars.
  const rust = lit(metal('#8a4c2a'), .25)
  for (let x = -width / 2; x <= width / 2 + .001; x += width / 30) for (const y of [.02, height * .36, height * .72]) if (r() < .45) box(g, [x, y, .0735], [.018 + r() * .012, .024 + r() * .02, .004], rust)
  // Cloths and towels thrown over a rail to dry: a long fall in front, a short one behind, folds in both.
  const rail = height * .72 + .014
  const cloths = [[-.9, .3, .36, .17, '#a7a89a'], [-.55, .18, .27, .2, '#8c544a'], [.55, .34, .46, .15, '#b2b6a4'], [1.45, .22, .31, .13, '#53687e']] as const
  cloths.forEach(([x, w, front, back, color], i) => {
    const weave = lit(fabric(color, 700 + i, c => {
      // Woven bands of a cheap towel, and a darker sewn edge.
      if (i % 2) return
      for (const y of [30, 52, 190]) { c.fillStyle = 'rgba(130,52,42,.6)'; c.fillRect(0, y, 256, 9) }
    }, 2600), .12)
    draped(g, 'white', x, w, [[rail - front, .136], [rail - .07, .128], [rail + .012, .124], [rail + .017, .11],
      [rail + .012, .097], [rail - .07, .095], [rail - back, .094]], 3 + i * 5, .013)
    ;(g.children[g.children.length - 1] as T.Mesh).material = weave
    rod(g, [x - w * .5 - .025, rail, .11], [x + w * .5 + .025, rail, .11], .012, '#3a3c34', 8)
    for (const s of [-1, 1]) rod(g, [x + s * (w * .5 + .02), rail, .06], [x + s * (w * .5 + .02), rail, .11], .006, iron, 6)
  })
  // Sill, head and jambs.
  cast(g, [0, -.09, .09], [width + .3, .18, .24], frame)
  cast(g, [0, height + .14, .12], [width + .3, .28, .3], frame)
  for (const s of [-1, 1]) box(g, [s * (width / 2 + .1), height / 2, .08], [.16, tall, .2], frame)
  // Tins of spring onion and an enamel basin kept on the sill, each with a rolled rim.
  // They stand far enough out to clear the bars and the small grille.
  const tins = [[-1.5, .055, .13, '#8a3c30'], [-1.36, .045, .1, '#8c8a78'], [.12, .09, .05, '#b0b4a4'], [1.02, .06, .12, '#3c5a68']] as const
  const out = .17
  for (const [x, rad, h, color] of tins) {
    const tin = lit(metal(color), .2)
    rod(g, [x, .001, out], [x, h, out], rad * .94, tin, 18)
    const rim = new T.Mesh(new T.TorusGeometry(rad * .94, .004, 6, 24).rotateX(Math.PI / 2), tin)
    rim.position.set(x, h, out)
    g.add(rim)
    if (rad < .08) for (let k = 0; k < 9; k++) rod(g, [x + (r() - .5) * rad, h, out + (r() - .5) * rad], [x + (r() - .5) * .12, h + .08 + r() * .16, out + (r() - .5) * .08], .004, '#3f6a34', 4)
  }
  // Grit and flaked render on the sill, clear of the tins.
  for (let i = 0; i < 70; i++) {
    const x = (r() - .5) * width, z = .14 + r() * .05, high = .005 + r() * r() * .017
    const size: XYZ = [.012 + r() * r() * .06, high, .01 + r() * .025]
    if (tins.some(([at, rad]) => Math.abs(x - at) < rad + .05)) continue
    box(g, [x, high / 2 + .0005, z], size, i % 3 ? '#4a4b3c' : '#8b8a74').rotation.y = (r() - .5) * .8
  }
  // Damp has run down from the sill and the head.
  damp(g, [0, -.092, .219], width + .26, .17, 31)
  damp(g, [0, height + .14, .279], width + .26, .26, 32)
  return g
}

function add(g: T.Object3D, geo: T.BufferGeometry, material: T.Material, at: XYZ) {
  const mesh = new T.Mesh(geo, material)
  mesh.position.set(...at)
  g.add(mesh)
}
