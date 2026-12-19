// What the period lane photographs show and the lane lacked: a low mat of cables and crossing pipes overhead,
// unit numbers and chalk codes at head height, warning notices, a brushed advert, and wet ground.
// All wording, numbers and names here are invented.
import * as T from 'three'
import { random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import type { Parts } from './fittings'

export function laneDressing(soup: Parts, decals: T.Mesh[], alley: [number, number][], width: number,
  skip: (x: number, z: number) => boolean, low: boolean) {
  const seg: { s: number, len: number }[] = []
  let total = 0
  for (let k = 0; k < alley.length - 1; k++) {
    const len = Math.hypot(alley[k + 1][0] - alley[k][0], alley[k + 1][1] - alley[k][1])
    seg.push({ s: total, len })
    total += len
  }
  // The point s metres along the lane, o metres left of travel.
  const at = (s: number, o: number) => {
    let k = 0
    while (k < seg.length - 1 && s > seg[k].s + seg[k].len) k++
    const [ax, az] = alley[k], [bx, bz] = alley[k + 1], t = Math.max(0, Math.min(1, (s - seg[k].s) / seg[k].len))
    const dx = (bx - ax) / seg[k].len, dz = (bz - az) / seg[k].len
    return { x: ax + (bx - ax) * t - dz * o, z: az + (bz - az) * t + dx * o, nx: -dz, nz: dx, dx, dz }
  }
  const half = width / 2, r = random(5150)
  const tube = (points: [number, number, number][], radius: number, color: string) =>
    soup.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), points.length * 4, radius, 4), color)
  const black = ['#141517', '#141517', '#26231f', '#4a4a44', '#7a7468']

  // Cables slung across from wall to wall, never below 2.3 m.
  for (let s = .6; s < total; s += (low ? 1.1 : .5) + r() * .4) {
    const y = 2.55 + r() * .75, a = at(s + r() * .5 - .25, half), m = at(s, (r() - .5) * .6), b = at(s + r() * .9 - .45, -half)
    tube([[a.x, y + r() * .2, a.z], [m.x, Math.max(2.32, y - .1 - r() * .25), m.z], [b.x, y + r() * .3 - .15, b.z]], .006 + r() * .012, black[Math.floor(r() * 5)])
  }
  // Loose runs that wander along the lane under the same height.
  for (let s0 = 1; s0 < total; s0 += low ? 5 : 2.2) {
    const points: [number, number, number][] = [], y = 2.6 + r() * .55
    let o = (r() - .5) * (width - .3)
    for (let s = s0; s <= Math.min(total, s0 + 5); s += 1) {
      o = Math.max(-half + .08, Math.min(half - .08, o + (r() - .5) * .45))
      const p = at(s, o)
      points.push([p.x, y + (r() - .5) * .22, p.z])
    }
    if (points.length > 2) tube(points, .007 + r() * .011, black[Math.floor(r() * 5)])
  }
  // Water pipes crossing overhead, with a collar at each wall and a tee here and there.
  for (let s = 3 + r() * 2; s < total; s += 2.6 + r() * 2.4) {
    const y = 2.45 + r() * .5, rad = .022 + r() * .022, a = at(s, half), b = at(s + r() * .3 - .15, -half)
    const paint = r() < .55 ? '#6b4a37' : '#77796f'
    tube([[a.x, y, a.z], [(a.x + b.x) / 2, y - .02, (a.z + b.z) / 2], [b.x, y, b.z]], rad, paint)
    for (const e of [a, b]) soup.box('#3b332b', e.x, y, e.z, .08, rad * 3.2, rad * 3.2, Math.atan2(e.dx, e.dz))
    if (r() < .5) {
      const p = at(s, (r() - .5) * .8)
      soup.add(new T.CylinderGeometry(rad * .9, rad * .9, .35, 6), paint, p.x, y + .17, p.z, 0)
    }
  }

  // Water pipe as in the postman photograph (P09): straight lengths with elbows, tees, collars, brackets and valves,
  // many to a wall, each household's own, dropping to the ground or turning into the wall at its end.
  const metal = ['#6b4632', '#8a8d85', '#4f6257', '#2b2a27', '#a89b80', '#7a5138']
  const up = new T.Vector3(0, 1, 0)
  const piece = (a: T.Vector3, b: T.Vector3, radius: number, color: string) => {
    const d = b.clone().sub(a), length = d.length()
    if (length < .01) return
    const g = new T.CylinderGeometry(radius, radius, length, low ? 5 : 7, 1, true)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, d.divideScalar(length)))
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
    soup.add(g, color)
  }
  const joint = (p: T.Vector3, radius: number, color: string) => soup.add(new T.SphereGeometry(radius * 1.45, 6, 5).translate(p.x, p.y, p.z), color)
  const spot = (s: number, o: number, y: number) => { const p = at(s, o); return new T.Vector3(p.x, y, p.z) }
  const shut = (s: number, side: number) => { const p = at(s, side * (half - .05)); return skip(p.x, p.z) }
  for (const side of [-1, 1]) {
    for (let s0 = 1 + r() * 2; s0 < total - 2; s0 += (low ? 2.4 : 1.1) + r() * 1.3) {
      const radius = .014 + r() * r() * .042, color = metal[Math.floor(r() * metal.length)]
      const y = 2.22 + r() * .85, out = half - .06 - r() * .2
      // A drop down the wall where the run starts, then lengths that follow the lane.
      let here = spot(s0, side * out, y)
      if (r() < .6 && !shut(s0, side)) {
        const foot = spot(s0, side * (half - .05), r() < .5 ? .05 : .5 + r() * 1.2), turn = spot(s0, side * (half - .05), y)
        piece(foot, turn, radius, color)
        piece(turn, here, radius, color)
        joint(turn, radius, color)
        joint(here, radius, color)
      }
      const end = Math.min(total, s0 + 2 + r() * 6)
      for (let s = s0; s < end; s += .9) {
        const next = spot(Math.min(end, s + .9), side * out, y)
        if (shut(s + .45, side) && y < 2.75) { here = next; continue }
        piece(here, next, radius, color)
        joint(here, radius * .85, '#3a3129')
        if (r() < .28) piece(next, spot(Math.min(end, s + .9), side * (half + .02), y - r() * .1), .012, '#33302a') // bracket
        if (r() < .12) { const tee = spot(Math.min(end, s + .9), side * out, y - .25 - r() * .5); piece(next, tee, radius * .8, color); joint(next, radius, color); joint(tee, radius * .8, color) }
        if (r() < .05) soup.add(new T.TorusGeometry(.055, .011, 5, 10).rotateX(Math.PI / 2).translate(next.x, next.y + radius + .03, next.z), '#7d2a20')
        here = next
      }
    }
    // Cables tied in bunches along the top of the wall, sagging between ties, with a loop of slack here and there.
    for (let s0 = .5; s0 < total - 1; s0 += (low ? 5 : 2.6) + r() * 2) {
      const y = 2.45 + r() * .8, out = half - .05 - r() * .24, length = 3 + r() * 5
      for (let k = 0; k < (low ? 3 : 7); k++) {
        const points: [number, number, number][] = [], dy = (r() - .5) * .09, dout = (r() - .5) * .07
        for (let s = s0, i = 0; s <= Math.min(total, s0 + length); s += .65, i++) {
          const p = at(s, side * (out + dout))
          points.push([p.x, y + dy - (i % 2 ? .05 + r() * .09 : 0), p.z])
        }
        if (points.length > 2) tube(points, .005 + r() * .007, black[Math.floor(r() * 5)])
      }
      if (r() < .45 && !shut(s0, side)) {
        const p = at(s0, side * (half - .07)), q = at(s0 + .25, side * (half - .1))
        tube([[p.x, y, p.z], [q.x, y - .45 - r() * .5, q.z], [p.x, y - .1, p.z]], .007, '#141517')
      }
    }
  }

  // Grime. Black creeping up from the ground and runs of damp and rust down from the pipes, painted once and repeated.
  const stain = (seed: number, from: 'foot' | 'head') => new T.MeshLambertMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,    map: canvasMap(256, 512, c => {
      const q = random(seed)
      if (from === 'foot') {
        const g = c.createLinearGradient(0, 512, 0, 120)
        g.addColorStop(0, 'rgba(8,7,5,.97)'); g.addColorStop(.45, 'rgba(18,14,9,.68)'); g.addColorStop(1, 'rgba(24,18,12,0)')
        c.fillStyle = g; c.fillRect(0, 0, 256, 512)
        for (let i = 0; i < 420; i++) { c.fillStyle = 'rgba(12,10,8,' + (.08 + q() * .3) + ')'; c.beginPath(); c.arc(q() * 256, 512 - q() * q() * 260, 1 + q() * q() * 11, 0, 7); c.fill() }
      } else {
        for (let i = 0; i < 46; i++) {
          const x = 14 + q() * 228, len = 60 + q() * q() * 420, wide = 1 + q() * q() * 20
          const g = c.createLinearGradient(0, 0, 0, len), ink = q() < .3 ? '96,48,20' : q() < .5 ? '40,52,36' : '18,14,10'
          g.addColorStop(0, 'rgba(' + ink + ',' + (.5 + q() * .42) + ')'); g.addColorStop(1, 'rgba(' + ink + ',0)')
          c.fillStyle = g; c.fillRect(x, 0, wide, len)
        }
      }
    }),
  })
  const feet = [stain(11, 'foot'), stain(12, 'foot'), stain(13, 'foot')], heads = [stain(21, 'head'), stain(22, 'head'), stain(23, 'head')]
  const patch = (material: T.Material, s: number, side: number, w: number, h: number, y: number) => {
    const p = at(s, side * (half - .045))
    if (skip(p.x, p.z)) return
    const m = new T.Mesh(new T.PlaneGeometry(w, h), material)
    m.position.set(p.x, y, p.z)
    m.rotation.y = Math.atan2(-p.nx * side, -p.nz * side)
    decals.push(m)
  }
  for (const side of [-1, 1]) for (let s = 1; s < total - 1; s += low ? 1.8 : .95) {
    patch(feet[Math.floor(r() * 3)], s, side, 1.05, 1.7, .85)
    if (r() < .75) patch(heads[Math.floor(r() * 3)], s + .3, side, .7 + r() * .5, 1.4 + r() * 1.1, 1.7 + r() * .5)
  }

  // Underfoot: an open drain along one side and the litter nobody clears, kept to the edges.
  const slot = new T.MeshLambertMaterial({ color: '#08090a' })
  for (let s = 3; s < total - 1; s += 1) {
    const a = at(s, -(half - .2))
    if (skip(a.x, a.z)) continue
    const m = new T.Mesh(new T.BoxGeometry(.14, .012, 1.01), slot)
    m.position.set(a.x, .008, a.z)
    m.rotation.y = Math.atan2(a.dx, a.dz)
    decals.push(m)
  }
  // Greyed and trodden, gathered in drifts against the walls rather than sprinkled evenly.
  const scraps = ['#8f8a7a', '#726d60', '#6d5538', '#7a3b40', '#3c5266', '#857340', '#44423a', '#a09c90']
  for (let drift = 1; drift < total - 1; drift += .8 + r() * 1.4) for (let k = 0, side = r() < .5 ? -1 : 1, count = (low ? 3 : 7) + Math.floor(r() * 9); k < count; k++) {
    const p = at(drift + (r() - .5) * .7, side * (half - .06 - r() * r() * .4))
    const color = scraps[Math.floor(r() * scraps.length)], kind = r()
    if (kind < .72) {
      const g = new T.PlaneGeometry(.04 + r() * .14, .03 + r() * .1, 2, 1)
      g.attributes.position.setZ(1, r() * .035) // crumpled
      g.rotateX(-Math.PI / 2).rotateY(r() * 7).translate(p.x, .018 + r() * .006, p.z)
      g.computeVertexNormals()
      soup.add(g, color)
    } else if (kind < .8) soup.add(new T.CylinderGeometry(.033, .033, .11, 7).rotateZ(Math.PI / 2).rotateY(r() * 7).translate(p.x, .045, p.z), color)
    else soup.add(new T.DodecahedronGeometry(.05 + r() * .09).scale(1.3, .55, 1).rotateY(r() * 7).translate(p.x, .04, p.z), ['#2a2721', '#4a4438', '#1d1f22'][Math.floor(r() * 3)])
  }

  // Head height. Each mark is one painted canvas, reused along the lane.
  const mark = (w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) =>
    new T.MeshLambertMaterial({
      map: canvasMap(256, Math.round(256 * h / w), c => draw(c, 256, Math.round(256 * h / w))),
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
    })
  const hand = '"SignBrush", "KaiTi", "Comic Sans MS", cursive'
  const write = (c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, ink: string, max = 240) => {
    c.fillStyle = ink
    c.font = `bold ${size}px ${hand}`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(text, x, y, max)
  }
  const paper = (c: CanvasRenderingContext2D, w: number, h: number) => {
    c.fillStyle = '#d9d5c6'
    c.fillRect(0, 0, w, h)
    c.fillStyle = 'rgba(120,100,60,.18)'
    c.fillRect(0, h * .72, w, h * .28)
  }
  const notices: [number, number, T.Material][] = [
    [.34, .24, mark(.34, .24, (c, w, h) => {
      paper(c, w, h)
      write(c, 'WARNING', w / 2, h * .18, 38, '#a8261c')
      write(c, 'RAT POISON LAID HERE', w / 2, h * .42, 20, '#222')
      write(c, '\u{8b66}\u{544a}', w / 2, h * .65, 34, '#a8261c')
      write(c, '\u{6b64}\u{8655}\u{653e}\u{6709}\u{9f20}\u{9925}', w / 2, h * .87, 22, '#222')
    })],
    [.24, .32, mark(.24, .32, (c, w, h) => {
      paper(c, w, h)
      write(c, '\u{505c}\u{6c34}\u{901a}\u{77e5}', w / 2, h * .14, 46, '#a8261c')
      for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(30,30,30,.6)'; c.fillRect(24, h * (.3 + i * .09), w - 48 - (i % 3) * 30, 5) }
    })],
  ]
  const numbers = ['17', '23\u{865f}', '5', '31', '2\u{6a13}', '46'].map(text =>
    [.3, .2, mark(.3, .2, (c, w, h) => write(c, text, w / 2, h / 2, 120, 'rgba(196,92,30,.92)'))] as [number, number, T.Material])
  const chalk = ['B14/07', 'C3 \u{221a}', 'A22/19', 'B9/112'].map(text =>
    [.42, .14, mark(.42, .14, (c, w, h) => write(c, text, w / 2, h / 2, 56, 'rgba(232,232,222,.75)'))] as [number, number, T.Material])
  // A tradesman's advert brushed straight on the plaster, with an arrow to the door and no real number.
  const advert: [number, number, T.Material] = [.42, 1.1, mark(.42, 1.1, (c, w, h) => {
    ;[...'\u{901a}\u{6e20}\u{88dc}\u{6f0f}'].forEach((g, i) => write(c, g, w / 2, h * (.1 + i * .17), 118, 'rgba(18,16,14,.9)'))
    write(c, '\u{4e8c}\u{6a13} \u{2193}', w / 2, h * .82, 64, 'rgba(18,16,14,.9)')
  })]
  const place = ([w, h, material]: [number, number, T.Material], s: number, side: number, y: number) => {
    // Clear of the wall's own few centimetres of unevenness, and skipped where a shop or the cross lane opens.
    const p = at(s, side * (half - .038))
    if (skip(p.x, p.z)) return
    const m = new T.Mesh(new T.PlaneGeometry(w, h), material)
    m.position.set(p.x, y, p.z)
    m.rotation.y = Math.atan2(-p.nx * side, -p.nz * side)
    m.rotation.z = (r() - .5) * .06
    decals.push(m)
  }
  let i = 0
  for (let s = 2.5; s < total; s += 1.7 + r() * 1.5, i++) {
    const side = r() < .5 ? -1 : 1, kind = i % 6
    if (kind === 0 || kind === 3) place(numbers[Math.floor(r() * numbers.length)], s, side, 1.55 + r() * .35)
    else if (kind === 1 || kind === 4) place(chalk[Math.floor(r() * chalk.length)], s, side, 1.3 + r() * .45)
    else if (kind === 2) place(notices[Math.floor(r() * 2)], s, side, 1.5 + r() * .2)
    else place(advert, s, side, 1.35)
  }

  // Standing water down the middle and along the walls: thin glossy patches that pick up the lamps.
  const wet = new T.MeshStandardMaterial({
    color: '#1d2224', roughness: .05, metalness: .35, opacity: .5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    alphaMap: canvasMap(128, 128, c => {
      c.fillStyle = '#000'
      c.fillRect(0, 0, 128, 128)
      const q = random(61)
      for (let k = 0; k < 14; k++) {
        const x = 34 + q() * 60, y = 34 + q() * 60, g = c.createRadialGradient(x, y, 0, x, y, 12 + q() * 20)
        g.addColorStop(0, 'rgba(255,255,255,.8)')
        g.addColorStop(1, 'rgba(255,255,255,0)')
        c.fillStyle = g
        c.fillRect(0, 0, 128, 128)
      }
    }),
  })
  for (let s = 1.5; s < total; s += 1.1 + r() * 1.6) {
    const p = at(s, (r() - .5) * .7)
    const m = new T.Mesh(new T.PlaneGeometry(.5 + r() * .5, .8 + r() * 1.4), wet)
    m.rotation.set(-Math.PI / 2, 0, Math.atan2(p.dx, p.dz))
    m.position.set(p.x, .014, p.z)
    decals.push(m)
  }
}
