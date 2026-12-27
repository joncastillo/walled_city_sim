import * as T from 'three'
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A red cast iron pillar hydrant of the kind on Hong Kong pavements, standing on its bolted break flange in a patch
// of concrete. Its foot is at the origin and the wide outlet faces -z when turned a quarter from +x. The sizes, the
// cast W.S.D. lettering and every mark of wear are inferred: no close photograph of this hydrant is held.
const HEIGHT = .8
const made = new Map<number, T.MeshStandardMaterial>()

// Old paint laid on by height, so that wear falls where it does on the street: sun bleach on the dome, chips on the
// edges, rust running down from the bolted joints and road dirt splashed round the foot.
function paint(seed: number) {
  let m = made.get(seed)
  if (m) return m
  const w = 1024, h = 1024
  const row = (y: number) => h * (1 - y / HEIGHT)
  const blot = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, r: () => number) => {
    c.fillStyle = fill; c.beginPath()
    for (let i = 0; i < 15; i++) {
      const a = i / 15 * Math.PI * 2, k = .25 + r() * r() * 1.7
      c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k)
    }
    c.fill()
  }
  // Chips and runs are drawn three times so the seam behind the barrel does not cut them.
  const wrapped = (x: number, draw: (x: number) => void) => { for (const d of [-w, 0, w]) draw(x + d) }
  // Heights of the edges that get knocked and of the joints that leak rust.
  const edges = [.038, .122, .53, .575, .62, .7], joints = [.535, .1, .34]
  const chips: [number, number, number, number][] = []
  const q = random(seed * 97 + 5)
  for (let i = 0; i < 150; i++) {
    const onEdge = i < 100, y = onEdge ? edges[Math.floor(q() * edges.length)] + (q() - .5) * .012 : q() * .62
    const size = q() * q() * (onEdge ? 17 : 12) + 2.5
    chips.push([q() * w, row(y), size, size * (.45 + q() * .8)])
  }
  const map = canvasMap(w, h, c => {
    const r = random(seed * 31 + 1)
    c.fillStyle = '#a9291f'; c.fillRect(0, 0, w, h)
    // Repainted in patches, a shade apart.
    for (let i = 0; i < 26; i++) blot(c, r() * w, r() * h, 40 + r() * 110, 25 + r() * 80, r() < .5 ? 'rgba(130,24,18,.28)' : 'rgba(196,60,40,.2)', r)
    const sun = c.createLinearGradient(0, row(.76), 0, row(.56))
    sun.addColorStop(0, 'rgba(214,128,104,.5)'); sun.addColorStop(1, 'rgba(214,128,104,0)')
    c.fillStyle = sun; c.fillRect(0, 0, w, row(.56))
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = r() < .55 ? 'rgba(52,14,8,.22)' : 'rgba(240,170,140,.14)'
      c.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3)
    }
    // Brush drags left by the painter.
    for (let i = 0; i < 160; i++) {
      c.fillStyle = r() < .5 ? 'rgba(90,14,10,.14)' : 'rgba(230,110,80,.1)'
      c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 30 + r() * 120)
    }
    for (const y of joints) for (let i = 0; i < 17; i++) {
      const x = r() * w, len = (.02 + r() * r() * .14) / HEIGHT * h, wide = 2 + r() * 7
      wrapped(x, x => {
        const run = c.createLinearGradient(0, row(y), 0, row(y) + len)
        run.addColorStop(0, 'rgba(92,44,16,.75)'); run.addColorStop(1, 'rgba(120,62,22,0)')
        c.fillStyle = run; c.fillRect(x - wide / 2, row(y), wide, len)
      })
    }
    // Each chip: a pale edge of broken paint, red lead under it, then brown iron.
    for (const [x, y, rx, ry] of chips) wrapped(x, x => {
      const s = random(Math.round(x + y))
      const iron = s() < .35
      // A chip is a few flakes run together; most stop at the red lead.
      for (let k = 0; k < 3; k++) {
        const fx = x + (s() - .5) * rx * 2.4, fy = y + (s() - .5) * ry * 1.6
        blot(c, fx, fy - 1, rx * .95, ry * .8, 'rgba(214,128,100,.7)', s)
        blot(c, fx, fy + .5, rx * .75, ry * .62, iron ? '#5d2c17' : '#8d3b25', s)
        if (iron && !k) blot(c, fx, fy + 1, rx * .45, ry * .4, '#38231a', s)
      }
    })
    // Rust bled into the paint round the flange and its bolts, and dogs' marks on the road side of the foot.
    for (let i = 0; i < 220; i++) {
      const y = r() < .65 ? .012 + r() * .075 : .545 + r() * .035
      blot(c, r() * w, row(y), 4 + r() * 22, 3 + r() * 9, 'rgba(104,52,18,' + (.18 + r() * .35) + ')', r)
    }
    for (let i = 0; i < 9; i++) {
      const x = w * (.55 + r() * .3), top = .09 + r() * .11
      const wet = c.createLinearGradient(0, row(top), 0, row(.03))
      wet.addColorStop(0, 'rgba(40,24,10,0)'); wet.addColorStop(1, 'rgba(40,24,10,.45)')
      c.fillStyle = wet; c.fillRect(x, row(top), 4 + r() * 12, row(.03) - row(top))
    }
    // The cast plate on the front of the barrel.
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 44px Arial, sans-serif'
    for (const [dy, fill] of [[3, 'rgba(48,8,5,.85)'], [-2, 'rgba(235,135,105,.55)'], [0, '#b32e22']] as const) {
      c.fillStyle = fill
      c.fillText('W.S.D.', w * .5, row(.475) + dy)
      c.fillText(String(1100 + seed * 137), w * .5, row(.438) + dy)
    }
    // Dirt: splashed up the foot, and settled under each ledge.
    const foot = c.createLinearGradient(0, row(0), 0, row(.2))
    foot.addColorStop(0, 'rgba(38,30,20,.92)'); foot.addColorStop(.4, 'rgba(60,46,30,.6)'); foot.addColorStop(1, 'rgba(80,66,44,0)')
    c.fillStyle = foot; c.fillRect(0, row(.2), w, h - row(.2))
    for (let i = 0; i < 700; i++) {
      const up = r() * r() * .26
      c.fillStyle = 'rgba(52,42,28,' + (.2 + r() * .45) + ')'
      c.beginPath(); c.arc(r() * w, row(up), 1 + r() * 3.5, 0, Math.PI * 2); c.fill()
    }
    for (const y of [.53, .1, .665]) {
      const shade = c.createLinearGradient(0, row(y), 0, row(y - .05))
      shade.addColorStop(0, 'rgba(30,8,4,.5)'); shade.addColorStop(1, 'rgba(30,8,4,0)')
      c.fillStyle = shade; c.fillRect(0, row(y), w, row(y - .05) - row(y))
    }
  })
  // Glossy where the paint holds, dull on rust and dirt. The same picture gives the chips their depth.
  const gloss = canvasMap(512, 512, c => {
    c.scale(.5, .5)
    c.fillStyle = '#6b6b6b'; c.fillRect(0, 0, w, h)
    const r = random(seed + 9)
    for (let i = 0; i < 400; i++) { c.fillStyle = r() < .5 ? 'rgba(40,40,40,.3)' : 'rgba(170,170,170,.3)'; c.fillRect(r() * w, r() * h, 4 + r() * 30, 3 + r() * 14) }
    for (const [x, y, rx, ry] of chips) wrapped(x, x => blot(c, x, y, rx, ry, '#e8e8e8', random(Math.round(x + y))))
    const foot = c.createLinearGradient(0, row(0), 0, row(.16))
    foot.addColorStop(0, '#f0f0f0'); foot.addColorStop(1, 'rgba(240,240,240,0)')
    c.fillStyle = foot; c.fillRect(0, row(.16), w, h - row(.16))
  })
  const relief = canvasMap(512, 512, c => {
    c.scale(.5, .5)
    c.fillStyle = '#909090'; c.fillRect(0, 0, w, h)
    const r = random(seed + 23)
    // The orange-peel skin of sand cast iron under many coats.
    for (let i = 0; i < 5000; i++) { c.fillStyle = r() < .5 ? 'rgba(60,60,60,.25)' : 'rgba(200,200,200,.25)'; c.beginPath(); c.arc(r() * w, r() * h, 1.5 + r() * 4, 0, Math.PI * 2); c.fill() }
    for (const [x, y, rx, ry] of chips) wrapped(x, x => blot(c, x, y, rx, ry, '#404040', random(Math.round(x + y))))
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 44px Arial, sans-serif'; c.fillStyle = '#ffffff'
    c.fillText('W.S.D.', w * .5, row(.475)); c.fillText(String(1100 + seed * 137), w * .5, row(.438))
  })
  gloss.colorSpace = relief.colorSpace = T.NoColorSpace
  m = new T.MeshStandardMaterial({ map, roughnessMap: gloss, roughness: 1, bumpMap: relief, bumpScale: 2.2, metalness: .12 })
  made.set(seed, m)
  return m
}

// Turned about the upright axis, with the picture laid on by true height and crisp ledges.
function turned(points: [number, number][], segments = 40) {
  // The barrel's seam, and the lettering opposite it, face the road.
  const geo = new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), segments, 0, Math.PI * 2)
  const at = geo.getAttribute('position'), uv = geo.getAttribute('uv')
  for (let i = 0; i < at.count; i++) uv.setY(i, at.getY(i) / HEIGHT)
  return toCreasedNormals(geo, .5)
}

let iron: T.Material | undefined, concrete: T.Material | undefined, stain: T.Material | undefined
function grounds() {
  iron ??= new T.MeshStandardMaterial({ roughness: .65, metalness: .55, map: canvasMap(64, 64, c => {
    c.fillStyle = '#4b3a2e'; c.fillRect(0, 0, 64, 64)
    const r = random(3)
    for (let i = 0; i < 220; i++) { c.fillStyle = r() < .5 ? 'rgba(150,84,36,.45)' : 'rgba(22,18,15,.45)'; c.fillRect(r() * 64, r() * 64, 1 + r() * 5, 1 + r() * 4) }
  }) })
  concrete ??= new T.MeshStandardMaterial({ roughness: .95, map: canvasMap(256, 256, c => {
    c.fillStyle = '#6d685e'; c.fillRect(0, 0, 256, 256)
    const r = random(17)
    for (let i = 0; i < 2600; i++) { c.fillStyle = r() < .5 ? 'rgba(225,220,205,.2)' : 'rgba(45,40,32,.25)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 3) }
    // Rust and damp soaked out from the flange in the middle.
    const soak = c.createRadialGradient(128, 128, 60, 128, 128, 126)
    soak.addColorStop(0, 'rgba(52,30,14,.8)'); soak.addColorStop(.55, 'rgba(84,56,30,.3)'); soak.addColorStop(1, 'rgba(60,50,36,0)')
    c.fillStyle = soak; c.fillRect(0, 0, 256, 256)
    c.strokeStyle = 'rgba(28,24,18,.75)'; c.lineWidth = 1.6
    for (let n = 0; n < 4; n++) {
      let x = 128, y = 128, a = r() * 7
      c.beginPath(); c.moveTo(x, y)
      for (let i = 0; i < 12; i++) { a += (r() - .5) * 1.1; x += Math.cos(a) * 14; y += Math.sin(a) * 14; c.lineTo(x, y) }
      c.stroke()
    }
  }) })
  stain ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(128, 128, c => {
    const fade = c.createRadialGradient(64, 64, 26, 64, 64, 63)
    fade.addColorStop(0, 'rgba(18,12,8,.75)'); fade.addColorStop(.35, 'rgba(24,18,10,.38)'); fade.addColorStop(1, 'rgba(24,18,10,0)')
    c.fillStyle = fade; c.fillRect(0, 0, 128, 128)
  }) })
  return { iron, concrete, stain }
}

export function hydrant(seed = 1) {
  const g = new T.Group(), red = paint(seed), { iron, concrete, stain } = grounds()
  const add = (geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => {
    const mesh = new T.Mesh(geo, m)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  // The footing, a worn square of concrete a finger proud of the paving.
  const slab = turned([[0, 0], [.285, 0], [.276, .007], [.262, .012], [0, .012]], 4).rotateY(Math.PI / 4)
  // Laid on from above, so the grain keeps its size.
  const flat = slab.getAttribute('position'), lay = slab.getAttribute('uv')
  for (let i = 0; i < flat.count; i++) lay.setXY(i, .5 + flat.getX(i) / .41, .5 - flat.getZ(i) / .41)
  add(slab, concrete)
  const shade = add(new T.PlaneGeometry(.6, .6), stain, 0, .014, 0)
  shade.rotation.x = -Math.PI / 2
  add(turned([
    [0, .012], [.172, .012], [.178, .018], [.178, .034], [.17, .04], [.132, .046], [.13, .052], [.142, .058], [.142, .078], [.132, .084],
    [.114, .094], [.106, .12], [.099, .15], [.097, .3], [.1, .49], [.114, .522], [.138, .532], [.142, .538], [.142, .552], [.134, .555],
    [.134, .559], [.142, .562], [.142, .576], [.136, .581], [.118, .586], [.114, .592], [.121, .598], [.119, .62], [.11, .65], [.094, .678],
    [.068, .702], [.038, .716], [0, .722],
  ]), red)
  // The operating spindle under its five sided cap.
  add(turned([[0, .712], [.044, .715], [.044, .728], [.031, .734], [.031, .752], [0, .752]], 24), red)
  add(new T.CylinderGeometry(.02, .024, .034, 5), iron, 0, .768)
  // Cast ribs up the dome.
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + .3
    const rib = new T.TubeGeometry(new T.CatmullRomCurve3([[.118, .612], [.106, .653], [.08, .692], [.045, .715]]
      .map(([r, y]) => new T.Vector3(Math.sin(a) * r, y, Math.cos(a) * r))), 10, .0055, 6)
    const at = rib.getAttribute('position'), uv = rib.getAttribute('uv')
    for (let v = 0; v < at.count; v++) uv.setXY(v, a / (Math.PI * 2), at.getY(v) / HEIGHT)
    add(rib, red)
  }
  // Bolts: a washer, a hex head and the stud's end, rusted.
  const bolt = mergeGeometries([
    new T.CylinderGeometry(.015, .015, .004, 12).translate(0, .002, 0),
    new T.CylinderGeometry(.0105, .0115, .012, 6).translate(0, .01, 0),
    new T.CylinderGeometry(.005, .005, .008, 8).translate(0, .019, 0),
  ])!
  const q = random(seed * 13)
  for (const [y, radius, n, down] of [[.04, .157, 8, 0], [.576, .128, 10, 0], [.538, .128, 10, 1]] as const) for (let i = 0; i < n; i++) {
    const a = (i + .5) / n * Math.PI * 2, b = add(bolt, iron, Math.sin(a) * radius, y, Math.cos(a) * radius)
    b.rotation.set(down ? Math.PI : 0, q() * 6, 0)
  }
  // Two hose outlets at the sides and the wider one to the road: boss, ribbed flange, screwed cap and its nut.
  const outlet = (yaw: number, r: number, y: number) => {
    const o = new T.Group()
    o.position.y = y; o.rotation.y = yaw
    const part = (profile: [number, number][], segments: number) => {
      const geo = toCreasedNormals(new T.LatheGeometry(profile.map(([rad, x]) => new T.Vector2(rad, x)), segments), .5)
      const uv = geo.getAttribute('uv'), at = geo.getAttribute('position')
      // Each outlet takes its own stretch of the picture at its own height.
      for (let i = 0; i < at.count; i++) uv.setXY(i, uv.getX(i) * .42 + yaw * .11, (y + at.getY(i) * .3) / HEIGHT)
      o.add(new T.Mesh(geo.rotateZ(-Math.PI / 2), red))
    }
    part([[r * 1.08, .06], [r, .1], [r, .14], [r * 1.3, .146], [r * 1.3, .162], [r * 1.14, .166], [0, .166]], 28)
    part([[r * 1.08, .166], [r * 1.08, .196], [r * .9, .204], [r * .5, .208], [0, .208]], 8)
    part([[r * .36, .206], [r * .34, .234], [r * .26, .238], [0, .238]], 5)
    g.add(o)
    // The cap's keep chain: links hanging in a loop back to the barrel.
    const at = (d: number, dy: number, side: number) => new T.Vector3(Math.cos(yaw) * d + Math.sin(yaw) * side, y + dy, -Math.sin(yaw) * d + Math.cos(yaw) * side)
    const loop = new T.CubicBezierCurve3(at(.185, -r - .006, 0), at(.2, -r - .11, .012), at(.14, -r - .14, .035), at(.096, -.075, .03))
    const links = Math.round(loop.getLength() / .0125)
    const chain = new T.InstancedMesh(new T.TorusGeometry(.0075, .0022, 5, 10).scale(1, 1.3, 1), iron, links)
    const d = new T.Object3D(), up = new T.Vector3(0, 1, 0)
    for (let i = 0; i < links; i++) {
      const t = (i + .5) / links
      d.position.copy(loop.getPointAt(t))
      d.quaternion.setFromUnitVectors(up, loop.getTangentAt(t))
      d.rotateY(i % 2 * Math.PI / 2 + yaw)
      d.updateMatrix()
      chain.setMatrixAt(i, d.matrix)
    }
    g.add(chain)
  }
  outlet(0, .048, .41); outlet(Math.PI, .048, .41); outlet(Math.PI / 2, .066, .33)
  return g
}
