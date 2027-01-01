import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { tag } from '../../../../engine/tag'
import { solidPanels } from './panels'
import { postedNotice, tapes, tear } from './posted'
import { stairViewMaterial } from '../stair-view'

// A green steel stairwell window: meshed upper lights over solid panels, a pasted notice, a drain pipe beside it
// and a slack cable under the sill (P38). It faces +z. The window's foot is at y = 0 and it is centred on x = 0.
function paint(seed: number, base: string, w: number, h: number, dirt = 1, mark?: (c: CanvasRenderingContext2D, q: () => number) => void) {
  const map = canvasMap(w, h, c => {
    const q = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, w, h)
    for (let i = 0; i < 90 * dirt; i++) {
      const x = q() * w, y = q() * h, R = 3 + q() * q() * w * .2, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(30,34,20,.3)', 'rgba(245,242,228,.18)', 'rgba(120,88,48,.2)'][i % 3]); g.addColorStop(1, 'rgba(90,90,80,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < w * h / 120; i++) { c.fillStyle = 'rgba(28,30,18,' + q() * .55 * dirt + ')'; c.beginPath(); c.arc(q() * w, q() * h, q() * q() * 3, 0, 7); c.fill() }
    mark?.(c, q)
  })
  return new T.MeshStandardMaterial({ map, roughness: .8 })
}

type WindowOptions = {
  width?: number, height?: number, seed?: number, fixings?: boolean, backed?: boolean, stair?: boolean
  // Omit the short pipe when the wall supplies a full drain run.
  drain?: boolean
}

export function meshWindow(o: T.Object3D, options: WindowOptions = {}) {
  const { width = .72, height = 1, seed = 61, fixings = false, backed = false, stair = false, drain = true } = options
  const r = random(seed)
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material) => {
    const part = new T.Mesh(new T.BoxGeometry(w, h, d), m)
    part.position.set(x, y, z)
    o.add(part)
    return part
  }
  // A tube in its own paint: wire() comes out nearly black here.
  const tube = (points: number[][], radius: number, color: string) => o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), false, 'catmullrom', .2), 60, radius, 8), new T.MeshStandardMaterial({ color, roughness: .55, metalness: .2 })))
  const frame = paint(seed + 1, '#4a543f', 64, 512, 1.4, (c, q) => {
    for (let i = 0; i < 60; i++) { c.fillStyle = i % 3 ? 'rgba(84,46,22,.85)' : 'rgba(160,164,134,.7)'; c.beginPath(); c.ellipse(i % 2 ? q() * 64 : (i % 4 ? 3 : 61), q() * 512, 1 + q() * q() * 8, 1 + q() * q() * 16, 0, 0, 7); c.fill() }
  })
  const left = -width / 2, split = left + width * .62
  const mid = height * .5, high = height * .76
  // The film on the upper lights: over a stairwell it is near neutral, on its own it is a plain warm glow.
  const glow = canvasMap(256, 256, c => {
    const q = random(seed + 2)
    c.fillStyle = stair ? '#b4b5a2' : '#e2b884'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 26; i++) { const x = q() * 256, y = q() * 256, R = 14 + q() * 60, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 2 ? (stair ? 'rgba(84,72,50,.5)' : 'rgba(120,66,32,.65)') : stair ? 'rgba(214,214,194,.45)' : 'rgba(255,232,190,.8)'); g.addColorStop(1, 'rgba(180,150,110,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    // Years of kitchen grease and dust on the glass: run marks, a silted foot and a sheet of card behind one pane.
    c.fillStyle = 'rgba(122,96,60,.55)'; c.fillRect(150, 138, 70, 118)
    for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(74,54,30,${.1 + q() * .28})`; c.fillRect(q() * 256, q() * 200, 1 + q() * 4, 10 + q() * 80) }
    for (const from of [128, 256]) { const g = c.createLinearGradient(0, from - 52, 0, from); g.addColorStop(0, 'rgba(70,52,28,0)'); g.addColorStop(1, 'rgba(70,52,28,.75)'); c.fillStyle = g; c.fillRect(0, from - 52, 256, 52) }
    for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(52,38,20,${q() * .6})`; c.beginPath(); c.arc(q() * 256, q() * 256, q() * q() * 2.6, 0, 7); c.fill() }
  })
  // `stair` looks on into a stairwell; without it the lights show a plain warm glow.
  const behind = stair ? stairViewMaterial(width, height - mid, glow) : new T.MeshBasicMaterial({ map: glow })
  slab(0, (mid + height) / 2, -.04, width, height - mid, .004, behind)
  const posts = [left, split, width / 2], rails = [0, height * .27, mid, high]
  if (stair) {
    solidPanels(o, posts, rails, seed)
  } else {
    const green = sheetPaint(seed)
    slab(0, mid / 2, -.01, width, mid, .012, green)
    // Right hand column is closed below the top row.
    slab((split + width / 2) / 2, (mid + high) / 2, -.006, width / 2 - split, high - mid, .012, green)
  }
  const mesh = new T.MeshStandardMaterial({ color: '#4a4434', roughness: .7 })
  const screen = (x0: number, x1: number, y0: number, y1: number) => {
    for (let x = x0; x <= x1; x += .021) rod(o, [x, y0, -.012], [x, y1, -.012], .0022, '#4a4434')
    for (let y = y0; y <= y1; y += .021) rod(o, [x0, y, -.01], [x1, y, -.01], .0022, '#4a4434')
    for (const child of o.children.slice(-Math.ceil((x1 - x0) / .021 + (y1 - y0) / .021))) (child as T.Mesh).material = mesh
  }
  // Years of knocks: with `stair` the screen is bellied and kinked out of square instead of ruled straight.
  const dent = (from: number) => {
    for (const child of o.children.slice(from)) {
      const part = child as T.Mesh, old = part.geometry as T.CylinderGeometry
      const long = old.parameters.height
      part.geometry = new T.CylinderGeometry(.0022, .0022, long, 6, Math.ceil(long / .03), true).applyQuaternion(part.quaternion).translate(part.position.x, part.position.y, part.position.z)
      part.position.set(0, 0, 0); part.quaternion.identity()
      const at = part.geometry.attributes.position
      for (let i = 0; i < at.count; i++) {
        const x = at.getX(i), y = at.getY(i)
        const bent = (cx: number, cy: number, reach: number) => Math.max(0, 1 - Math.hypot((x - cx) / reach, (y - cy) / reach)) ** 2
        const push = bent(left + width * .7, height * .86, .12) + bent(left + width * .14, height * .6, .1)
        at.setXYZ(i, x + Math.sin(y * 31 + x * 7) * .0016 + push * .012, y + Math.sin(x * 27 + y * 11) * .0016 - push * .016, at.getZ(i) + push * .009)
      }
      part.geometry.computeVertexNormals()
    }
  }
  const screened = o.children.length
  screen(left, width / 2, high, height)
  screen(left, split, mid, high)
  if (stair) dent(screened)
  // Window guards behind the lower mesh.
  for (let x = left + .08; x < split - .04; x += .1) slab(x, (mid + high) / 2, -.02, .012, high - mid, .008, frame)
  for (const y of [mid + .09, mid + .17]) slab((left + split) / 2, y, -.018, split - left, .012, .008, frame)
  for (const x of posts) slab(x, height / 2, .012, .032, height, .04, frame)
  for (const x of [left + width * .24, left + width * .78]) {
    slab(x, (high + height) / 2, .006, .016, height - high - (stair ? .031 : 0), .02, frame)
  }
  for (const y of [...rails, height]) {
    if (stair) {
      // The stone sill rises to -.010. Keep the top of the bottom rail at .015.
      const trim = y === 0 ? .006 : 0
      for (let i = 0; i < 2; i++) {
        const span = posts[i + 1] - posts[i] - .033
        slab((posts[i] + posts[i + 1]) / 2, y + trim / 2, .014, span, .03 - trim, .042, frame)
      }
    } else slab(0, y, .014, width + .03, .03, .042, frame)
  }
  if (stair) beads(o, posts, rails, frame)
  // Head hood and the loose lath leaning from it.
  slab(0, height + .05, .06, width + .12, .045, .13, paint(seed + 3, '#8e8d7e', 256, 32))
  if (stair) leaningLath(o, [left + width * .17, height + .012, .07], [left + width * .28, high + .024, .0405], paint(seed + 7, '#8a7a5e', 64, 256, 1.6, (c, q) => {
    // Grain along the lath, and the ghost of old whitewash.
    for (let i = 0; i < 70; i++) { c.fillStyle = i % 4 ? `rgba(52,36,20,${.2 + q() * .4})` : 'rgba(216,208,184,.45)'; c.fillRect(q() * 64, q() * 256, .5 + q() * 1.5, 20 + q() * 120) }
  }))
  else tube([[left + width * .17, height + .04, .08], [left + width * .28, high + .02, .05]], .017, '#d2cfbd')
  // Moss and dirt caught along the rails.
  const moss = new T.MeshStandardMaterial({ color: '#3c4228', roughness: 1 })
  if (!stair) for (let i = 0; i < 420; i++) {
    const m = new T.Mesh(new T.IcosahedronGeometry(.002 + r() * r() * .006, 0), moss)
    const rail = [0, height * .27, mid][i % 3]
    // Trodden flat onto the rail, not a bead.
    m.scale.set(1 + r() * 1.4, .4, .7)
    m.position.set(i % 4 ? left + r() * width : [left, split, width / 2][i % 3] + (r() - .5) * .04, i % 4 ? rail + .016 + r() * .006 : r() * mid, .035)
    o.add(m)
  }
  // Twice the drawing's size, so the brush strokes hold up from the stair.
  const notice = paint(seed + 4, '#c9ae78', 896, 640, .6, (c, q) => { c.scale(2, 2); printNotice(c, q) })
  notice.roughness = .93
  const x = left + width * .36, wide = width * .46
  if (backed) {
    // Screwed to the lower two rails, whose faces are at z = .035.
    const posted = postedNotice(notice, wide, .235, mid - height * .27 + .028, seed + 6)
    posted.position.set(x, (height * .27 + mid) / 2, .035)
    o.add(tag(posted, 'sign-house-notice'))
  } else {
    const pasted = slab(x, mid - .13, .042, wide, .235, .004, notice)
    pasted.rotation.z = -.015
    // Opt in: extra boxes would change the key of a baked room that already uses this window.
    if (fixings) noticeFixings(pasted, wide, .235)
    tag(pasted, 'sign-house-notice')
  }
  // The pipe: in from the head, cranked past the window and down to the floor.
  const px = left - .17
  if (drain) {
    tube([[px - .1, height + .3, .05], [px + .07, height + .08, .07], [px + .08, height - .12, .07],
      [px + .07, height * .62, .06], [px, height * .42, .05], [px - .005, -.3, .05]], .017, '#b7b6aa')
    for (const y of [height - .1, .1]) slab(px + (y > .5 ? .08 : 0), y, .05, .055, .022, .05, frame)
  }
  const start = drain ? [px + .01, -.07, .04] : [px + .019, -.07, .05]
  const slack = [start, [px + .3, -.1, .045], [left + width * .3, -.075, .03],
    [split, -.13, .04], [width / 2 + .05, -.1, .03]]
  tube(slack, .008, stair ? '#3f3d34' : '#6a6844')
  // Cobweb and grime hang in short threads all along the slack cable.
  if (stair) cableFluff(o, slack, .008, seed + 8)
  else for (let i = 0; i < 70; i++) {
    const k = r(), x = px + .3 + (width / 2 + .05 - px - .3) * k, y = -.1 + Math.sin(k * 6) * .022
    tube([[x, y, .05], [x + (r() - .5) * .03, y - .006 - r() * .03, .048]], .0012 + r() * .002, '#4a4a2e')
  }
  // The stone surround of the opening.
  const stone = paint(seed + 5, '#cfccbd', 256, 64)
  slab(0, -.035, .01, width + .1, .05, .05, stone)
  slab(left - .035, height / 2, .004, .04, height + .05, .035, stone)
}

// Beads round the solid sheets, inside the posts and rails. The right hand column runs one row higher.
function beads(o: T.Object3D, posts: number[], rails: number[], wood: T.Material) {
  const screw = new T.MeshStandardMaterial({ color: '#5a3a22', roughness: .6, metalness: .5 })
  const add = (x: number, y: number, z: number, w: number, h: number) => {
    const part = new T.Mesh(new T.BoxGeometry(w, h, .008), wood)
    part.position.set(x, y, z)
    o.add(part)
  }
  for (let column = 0; column < 2; column++) for (let row = 0; row < 2 + column; row++) {
    const x0 = posts[column] + .0168, x1 = posts[column + 1] - .0168
    const y0 = rails[row] + .0158, y1 = rails[row + 1] - .0158
    const z = 0
    for (const y of [y0 + .006, y1 - .006]) add((x0 + x1) / 2, y, z, x1 - x0, .012)
    for (const x of [x0 + .006, x1 - .006]) add(x, (y0 + y1) / 2, z, .012, y1 - y0 - .0244)
    for (const x of [x0 + .006, x1 - .006]) for (const y of [y0 + .006, y1 - .006]) {
      const head = new T.Mesh(new T.CylinderGeometry(.0038, .0042, .003, 8).rotateX(Math.PI / 2), screw)
      head.position.set(x, y, z + .0058)
      o.add(head)
    }
  }
}

// A thin sawn lath, split at its ends, with its two nail holes.
function leaningLath(o: T.Object3D, top: [number, number, number], foot: [number, number, number], wood: T.Material) {
  const a = new T.Vector3(...top), b = new T.Vector3(...foot), long = a.distanceTo(b)
  const geometry = new T.BoxGeometry(.026, long, .009, 4, 1, 1)
  const at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const end = Math.sign(at.getY(i))
    at.setY(i, at.getY(i) + end * Math.sin(at.getX(i) * 610 + end * 2) * .009)
  }
  geometry.computeVertexNormals()
  const lath = new T.Mesh(geometry, wood)
  lath.position.copy(a).add(b).multiplyScalar(.5)
  lath.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), a.sub(b).normalize())
  const hole = new T.MeshStandardMaterial({ color: '#1c130a', roughness: 1 })
  for (const s of [-1, 1]) {
    const nail = new T.Mesh(new T.CylinderGeometry(.0028, .0028, .001, 8).rotateX(Math.PI / 2), hole)
    nail.position.set(.002 * s, s * (long / 2 - .03), .0052)
    lath.add(nail)
  }
  o.add(lath)
}

// Greasy cobweb on a cable: fine hairs, gathered thickly in a few places, and loops of web slung between them.
// Every thread starts on the cable's own underside.
function cableFluff(o: T.Object3D, cable: number[][], radius: number, seed: number) {
  const r = random(seed)
  const web = new T.MeshStandardMaterial({ color: '#5c584a', roughness: 1 })
  const run = new T.CatmullRomCurve3(cable.map(p => new T.Vector3(...p)), false, 'catmullrom', .2)
  const under = (t: number) => run.getPointAt(Math.min(1, Math.max(0, t))).add(new T.Vector3(0, -radius * .8, 0))
  const by = (from: T.Vector3, x: number, y: number) => from.clone().add(new T.Vector3(x, y, 0))
  const hair = (points: T.Vector3[], thick: number) => o.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points), 8, thick, 4), web))
  const clumps = Array.from({ length: 6 }, () => .25 + r() * .72)
  for (let i = 0; i < 90; i++) {
    const from = under(clumps[i % 6] + (r() - .5) * r() * .1), long = .004 + r() * r() * .045, drift = (r() - .5) * .016
    hair([from, by(from, drift * .3, -long * .6), by(from, drift, -long)], .00025 + r() * r() * .0007)
  }
  for (let i = 0; i < 7; i++) {
    const t = .25 + r() * .6, from = under(t), to = under(t + .05 + r() * .1), sag = .012 + r() * .03
    hair([from, by(from.clone().lerp(to, .5), 0, -sag), to], .0003)
  }
}

// The house committee's notice, written out by hand with a brush pen: no two characters sit quite alike, the
// ink runs thin and heavy, and yellowed tape holds the corners over the rain stains.
function written(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, q: () => number) {
  const step = size * 1.04
  let at = x - step * (text.length - 1) / 2
  c.fillStyle = color
  for (const ch of text) {
    c.save()
    c.translate(at + (q() - .5) * size * .14, y + (q() - .5) * size * .2)
    c.transform(.88 + q() * .2, (q() - .5) * .14, -.1 - q() * .14, .9 + q() * .18, 0, 0)
    c.globalAlpha = .72 + q() * .28
    c.fillText(ch, 0, 0)
    c.restore()
    at += step
  }
}

// Rain stains creep down from the top and one corner is torn away.
function printNotice(c: CanvasRenderingContext2D, q: () => number) {
  c.textAlign = 'center'
  const hand = '"DFKai-SB", "KaiTi", "STKaiti", "AR PL UKai HK", cursive, serif'
  c.font = '42px ' + hand
  written(c, '\u5404\u4f4f\u6236\u6ce8\u610f\u4e8b\u9805', 224, 54, 42, '#8c2a1c', q)
  c.strokeStyle = 'rgba(140,42,28,.8)'; c.lineWidth = 3
  for (const y of [70, 75]) { c.beginPath(); c.moveTo(70, y + q() * 4); c.quadraticCurveTo(230, y - 5, 384, y + q() * 4); c.stroke() }
  c.font = '31px ' + hand
  ;['\u4e09\u6a13\u4ee5\u4e0a\u4f4f\u6236\u8acb\u52ff', '\u4e82\u62cb\u5783\u573e\u5165\u5929\u4e95\u5167', '\u4ee5\u514d\u6e20\u9053\u6de4\u585e\u767c\u81ed', '\u96fb\u8a71\u4e09\u516b\u516d\u4e8c\u56db\u4e00', '\u9055\u8005\u81ea\u8ca0\u4e00\u5207\u8cac\u4efb']
    .forEach((line, i) => written(c, line, 224 + (q() - .5) * 22, 108 + i * 36, 31 - (i % 3), '#23241f', q))
  c.font = '23px ' + hand
  written(c, '\u6a13\u5b87\u7ba1\u7406\u59d4\u54e1\u6703\u555f', 184, 292, 23, '#23241f', q)
  c.save()
  c.translate(352, 268)
  c.rotate(-.12)
  c.strokeStyle = c.fillStyle = 'rgba(170,38,24,.7)'
  c.lineWidth = 4
  c.strokeRect(-27, -27, 54, 54)
  c.font = 'bold 22px ' + hand
  for (const [i, ch] of [...'\u7ba1\u59d4\u4e4b\u5370'].entries()) c.fillText(ch, i < 2 ? 12 : -12, i % 2 ? 19 : -5)
  c.restore()
  for (const [x, len, wide] of [[64, 190, 30], [300, 120, 18], [398, 230, 24]]) {
    const run = c.createLinearGradient(0, 0, 0, len)
    run.addColorStop(0, 'rgba(92,58,24,.42)')
    run.addColorStop(.85, 'rgba(92,58,24,.2)')
    run.addColorStop(1, 'rgba(92,58,24,0)')
    c.fillStyle = run
    c.fillRect(x - wide / 2, 0, wide, len)
  }
  // Folded once to be carried up, and cockled by the damp: a lit and a shaded side to each crease.
  for (const [x0, y0, x1, y1] of [[0, 162, 448, 156], [222, 0, 230, 320], [0, 70, 130, 0], [300, 320, 448, 215]]) for (const [off, tone] of [[0, 'rgba(70,48,20,.35)'], [3, 'rgba(255,244,214,.4)']] as const) {
    c.strokeStyle = tone; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x0, y0 + off); c.lineTo(x1 + off, y1 + off); c.stroke()
  }
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(96,66,28,${.1 + q() * .35})`; c.beginPath(); c.arc(q() * 448, q() * 320, q() * q() * 4, 0, 7); c.fill() }
  tapes(c)
  // Torn corner, showing the dark tin behind.
  c.fillStyle = '#4d473a'
  c.beginPath()
  for (const [x, y] of [[448, 320], ...[...tear].reverse()]) c.lineTo(x, y)
  c.fill()
}

// The notice is pinned on a tin backing: a folded rim, a rusty screw at each corner and a rust run below each.
function noticeFixings(paper: T.Object3D, width: number, height: number) {
  const tin = new T.MeshStandardMaterial({ color: '#77705a', roughness: .55, metalness: .55 })
  const rust = new T.MeshStandardMaterial({ color: '#5a2f16', roughness: .8, metalness: .2 })
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const part = new T.Mesh(geometry, material)
    part.position.set(x, y, z)
    paper.add(part)
    return part
  }
  for (const s of [-1, 1]) {
    add(new T.BoxGeometry(width + .018, .008, .009), tin, 0, s * (height / 2 + .004), .001)
    add(new T.BoxGeometry(.008, height, .009), tin, s * (width / 2 + .005), 0, .001)
    for (const t of [-1, 1]) {
      const x = s * (width / 2 - .014), y = t * (height / 2 - .014)
      add(new T.CylinderGeometry(.0065, .0065, .004, 10).rotateX(Math.PI / 2), rust, x, y, .004)
      add(new T.BoxGeometry(.009, .0014, .0012), tin, x, y, .0064).rotation.z = s + t * .6
      add(new T.PlaneGeometry(.004, .024 + .008 * t), rust, x + .001, y - .017, .0023)
    }
  }
}

function sheetPaint(seed: number) {
  const green = paint(seed, '#323d27', 512, 512, 1.5, (c, q) => {
    // Old oil paint on sheet iron: rain tracks from every rail, blisters broken through to primer and rust,
    // and the splash of the lane caked over the foot.
    for (let i = 0; i < 130; i++) {
      const x = q() * 512, y = [0, 225, 372][i % 3] + q() * 14, long = 14 + q() * q() * 130, g = c.createLinearGradient(0, y, 0, y + long)
      g.addColorStop(0, i % 4 ? 'rgba(14,16,8,.45)' : 'rgba(190,190,158,.22)'); g.addColorStop(1, 'rgba(60,60,40,0)')
      c.fillStyle = g; c.fillRect(x, y, 1 + q() * q() * 7, long)
    }
    for (let i = 0; i < 120; i++) {
      const x = i % 2 ? q() * 512 : [0, 150, 300, 318, 512][i % 5] + (q() - .5) * 22, y = 512 - q() * q() * 512, R = 1.5 + q() * q() * q() * 16
      for (const [fill, k] of [['rgba(154,158,124,.8)', 1.45], [i % 3 ? '#54301a' : '#6c4a2a', 1]] as const) {
        c.fillStyle = fill; c.beginPath()
        for (let a = 0; a < 10; a++) { const d = R * k * (.5 + q() * .8); c.lineTo(x + Math.cos(a * .63) * d, y + Math.sin(a * .63) * d) }
        c.fill()
      }
    }
    const foot = c.createLinearGradient(0, 390, 0, 512)
    foot.addColorStop(0, 'rgba(84,72,50,0)'); foot.addColorStop(1, 'rgba(70,58,38,.8)')
    c.fillStyle = foot; c.fillRect(0, 390, 512, 122)
    for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(170,160,126,${.15 + q() * .4})`; c.fillRect(q() * 512, 512 - q() * q() * q() * 170, 1 + q() * 3, 1 + q() * 2) }
  })
  green.bumpMap = green.map; green.bumpScale = 1.6; green.roughness = .62
  return green
}
