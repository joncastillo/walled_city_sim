import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A tall steel folding shutter gate (P10): pleated leaves with pierced rosettes near the head, a lock rod and a
// post at the near end. It faces +z, stands on y = 0 and is centred on x = 0.
export type FoldingGate = { width?: number, height?: number, leaves?: number, seed?: number, band?: boolean }

// One face of a pleat: old paint over steel, rubbed pale at the fold, rusty and dark at the foot.
function skin(seed: number, tone: string) {
  return canvasMap(64, 1024, c => {
    const r = random(seed)
    c.fillStyle = tone; c.fillRect(0, 0, 64, 1024)
    for (let i = 0; i < 46; i++) {
      const x = r() * 64, y = r() * 1024, R = 6 + r() * r() * 60, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, ['rgba(14,16,22,.2)', 'rgba(190,196,210,.16)', 'rgba(60,44,36,.3)'][i % 3]); g.addColorStop(1, 'rgba(60,60,70,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 34; i++) { c.fillStyle = i % 3 ? 'rgba(10,12,18,.3)' : 'rgba(200,205,220,.2)'; c.fillRect(r() * 64, r() * 1024, 1 + r() * 2, 8 + r() * r() * 70) }
    for (let i = 0; i < 160; i++) { c.fillStyle = i % 2 ? 'rgba(8,8,12,.4)' : 'rgba(215,215,225,.22)'; c.fillRect(r() * 64, r() * 1024, 1.5, 1.5) }
    // Each face is rolled: a dark hollow, then a rubbed ridge.
    const roll = c.createLinearGradient(0, 0, 64, 0)
    roll.addColorStop(0, 'rgba(4,5,8,.7)'); roll.addColorStop(.3, 'rgba(4,5,8,.15)'); roll.addColorStop(.72, 'rgba(214,220,234,.32)'); roll.addColorStop(.86, 'rgba(214,220,234,.05)'); roll.addColorStop(1, 'rgba(4,5,8,.55)')
    c.fillStyle = roll; c.fillRect(0, 0, 64, 1024)
    // Grime rubbed in by hands and years, heavier low down.
    for (let i = 0; i < 380; i++) { const y = 1024 * Math.sqrt(r()); c.fillStyle = 'rgba(6,5,6,' + (.1 + r() * .35) + ')'; c.fillRect(r() * 64, y, 1 + r() * 1.6, 4 + r() * r() * 50) }
    const foot = c.createLinearGradient(0, 760, 0, 1024)
    foot.addColorStop(0, 'rgba(18,12,8,0)'); foot.addColorStop(1, 'rgba(18,12,8,.75)')
    c.fillStyle = foot; c.fillRect(0, 760, 64, 264)
  })
}

// Ornament pierced through the leaf: square cells, each a pinwheel of holes round a ring.
function rosettes(count: number) {
  return canvasMap(64, 64 * count, c => {
    for (let k = 0; k < count; k++) {
      const x = 32, y = 32 + k * 64
      c.fillStyle = '#747986'; c.fillRect(2, y - 30, 60, 60)
      c.fillStyle = '#04050a'
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + .3; c.beginPath(); c.ellipse(x + Math.cos(a) * 18, y + Math.sin(a) * 18, 9.5, 6, a + 1.1, 0, 7); c.fill() }
      for (const [dx, dy] of [[-23, -23], [23, -23], [-23, 23], [23, 23]]) c.fillRect(x + dx - 5, y + dy - 5, 10, 10)
      c.strokeStyle = '#a8aebe'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 8, 0, 7); c.stroke()
      c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill()
    }
  })
}

// A stamped head: three columns of cuts to a leaf, round between pointed, each with its lower lip catching the
// light. A few are choked with rust and soot.
function punched(leaves: number, seed: number) {
  return canvasMap(96 * leaves, 512, c => {
    const q = random(seed)
    for (let row = 0; row < 14; row++) for (let i = 0; i < leaves * 3; i++) {
      // The narrow turned face at the right of each leaf is left whole.
      if (i % 3 === 2 && row % 2) continue
      const x = i * 32 + 14 + (q() - .5) * 1.5, y = 24 + row * 35 + (i % 3 === 1 ? 17 : 0) + (q() - .5) * 2
      const rx = (row + i) % 2 ? 8 : 6, ry = (row + i) % 2 ? 8 : 14
      const choked = q() < .08 + row * .012
      c.fillStyle = 'rgba(190,200,222,.8)'; c.beginPath(); c.ellipse(x, y + 2.5, rx, ry, 0, 0, 7); c.fill()
      c.fillStyle = choked ? '#3a2418' : '#05050a'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill()
      if ((row + i) % 2) { c.strokeStyle = 'rgba(10,11,16,.55)'; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, rx + 4, 0, 7); c.stroke() }
    }
  })
}

export function foldingGate(o: T.Object3D, { width = 1.3, height = 2.5, leaves = 8, seed = 7, band = false }: FoldingGate = {}) {
  const r = random(seed), pitch = width / leaves, fold = pitch * .55
  const steel = (map: T.Texture) => new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: .52, metalness: .45 })
  const faces = [0, 1, 2].map(i => [steel(skin(seed + i, '#55575e')), steel(skin(seed + 10 + i, '#34363c'))])
  const flowers = new T.MeshStandardMaterial({ map: rosettes(5), alphaTest: .5, roughness: .5, metalness: .3 })
  const dark = '#15161b', edge = '#4a4e58'
  // Each leaf is a broad face turned a little one way and a narrow one turned back.
  for (let i = 0; i < leaves; i++) {
    const x = -width / 2 + i * pitch
    for (const [at, w, z, turn, finish] of [[x + pitch * .31, pitch * .62, 0, -1, faces[i % 3][0]], [x + pitch * .81, pitch * .38, 0, 1, faces[(i + 1) % 3][1]]] as const) {
      const span = Math.hypot(w, fold)
      const m = new T.Mesh(new T.PlaneGeometry(span, height), finish)
      m.position.set(at, height / 2, z)
      m.rotation.y = turn * Math.atan2(fold, w)
      o.add(m)
    }
    rod(o, [x + pitch * .62, .03, fold / 2], [x + pitch * .62, height, fold / 2], .006, edge)
    rod(o, [x, .03, -fold / 2], [x, height, -fold / 2], .008, dark)
    // Pierced head, on the broad face and lying with it.
    const panel = new T.Mesh(new T.PlaneGeometry(pitch * .46, pitch * .46 * 5), flowers)
    panel.position.set(x + pitch * .31, height - pitch * .46 * 2.5 - .09 - r() * .02, .004)
    panel.rotation.y = -Math.atan2(fold, pitch * .62)
    o.add(panel)
    // Rivets on the fold at three heights.
    for (const v of [.18, .52, .83]) box(o, [x + pitch * .62, height * v, fold / 2 + .006], [.012, .012, .008], '#8b8f9c')
  }
  // Hinge straps pin neighbouring leaves together across every other fold, with a stud at each end.
  const strap = new T.MeshStandardMaterial({ color: '#5d626d', roughness: .42, metalness: .6 })
  const stud = new T.SphereGeometry(.009, 8, 6)
  for (let i = 1; i < leaves; i += 2) for (const v of [.09, .44, .66, .93]) {
    const x = -width / 2 + i * pitch, y = height * v + (r() - .5) * .012
    const plate = new T.Mesh(new T.BoxGeometry(pitch * .66, .028, .007), strap)
    plate.position.set(x, y, fold / 2 + .007)
    o.add(plate)
    for (const s of [-1, 1]) {
      const head = new T.Mesh(stud, strap)
      head.position.set(x + s * pitch * .26, y, fold / 2 + .012)
      o.add(head)
    }
  }
  // Some gates carry a dense band of punched holes right across the head.
  if (band) {
    const holes = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .5, metalness: .3, map: punched(leaves, seed + 90) })
    holes.bumpMap = holes.map; holes.bumpScale = 1.2
    const m = new T.Mesh(new T.PlaneGeometry(width, .62), holes); m.position.set(0, height - .36, fold / 2 + .012); o.add(m)
  }
  // Head track and sill.
  box(o, [0, height + .03, 0], [width + .1, .07, .12], dark)
  box(o, [0, .018, .01], [width + .06, .036, .11], '#14151a')
  // The near post with its lock rod, keepers and padlock.
  const post = -width / 2 - .08
  const metal = (color: string, roughness = .45) => new T.MeshStandardMaterial({ color, roughness, metalness: .35 })
  box(o, [post, height / 2, 0], [.13, height, .09], steel(skin(seed + 30, '#3e4048')))
  box(o, [post - .07, height / 2, .02], [.02, height, .11], metal('#3a3c44'))
  // The post has its own pierced head, like the leaves.
  const crown = new T.Mesh(new T.PlaneGeometry(.085, .425), flowers); crown.position.set(post, height - .31, .047); o.add(crown)
  const bright = metal('#80848f', .25), black = metal('#1d1e24', .5)
  rod(o, [post + .02, .2, .065], [post + .02, height * .58, .065], .011, bright)
  for (const v of [.25, .38, .48, .57]) { box(o, [post + .02, height * v, .062], [.055, .022, .024], black); box(o, [post + .042, height * v + .012, .074], [.014, .014, .012], bright) }
  box(o, [post + .03, height * .6, .075], [.09, .06, .035], metal('#5a5c66'))
  rod(o, [post + .07, height * .6, .09], [post + .12, height * .6, .09], .012, bright)
  box(o, [width / 2 + .05, height / 2, -.01], [.08, height, .08], '#24262d')
}
