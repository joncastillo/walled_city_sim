import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, rod, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The figures of a house number as straight nail strokes, in a box 1 wide and 1.6 tall.
const DIGITS: Record<string, number[][]> = {
  '1': [[.2, .35, .55, 0, .5, 1.6]],
  '2': [[.12, .3, .4, 0, .8, .1, .85, .45, .1, 1.55, .95, 1.5]],
  '3': [[.12, .12, .8, 0, .4, .7, .85, .95, .75, 1.45, .1, 1.55]],
  '6': [[.8, .02, .35, .5, .1, 1.1, .3, 1.58, .8, 1.45, .82, 1, .5, .85, .15, 1.05]],
  '9': [[.82, .4, .55, .75, .2, .65, .18, .2, .6, 0, .82, .4, .72, 1, .45, 1.6]],
}

function cut(c: CanvasRenderingContext2D, text: string, x: number, y: number, r: () => number) {
  for (const ch of text) {
    for (const line of DIGITS[ch]) {
      c.beginPath()
      for (let i = 0; i < line.length; i += 2) c.lineTo(x + line[i] * 30 + (r() - .5) * 4, y + line[i + 1] * 30 + (r() - .5) * 4)
      c.stroke()
    }
    x += 39
  }
}

const pictures = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

// The front of the post, 200 mm wide at z = .07, with ragged pieces knocked out along both leading edges, most
// at barrow height. Each is a real hollow up to 11 mm deep with a dark torn lip round a floor of paler wood. The jambs cover
// the outer few millimetres, so the face's own edges are never seen.
function chippedFace(height: number, seed: number, paint: T.MeshStandardMaterial, keep: number[][]) {
  const q = random(seed)
  const chips = Array.from({ length: 34 }, (_, i) => {
    const wide = .006 + q() * q() * .014, side = i % 2 ? 1 : -1
    return { x: side * (.094 - wide * (.6 + q() * .6)), y: .1 + q() * q() * (height - .2), wide, long: wide * (1.4 + q() * 2.2), deep: .005 + q() * .006, turn: q() * 7 }
    // Nothing is knocked from under a nail head: each needs the face to sit on.
  }).filter(c => keep.every(([x, y]) => Math.hypot((x - c.x) / (c.wide * 1.4 + .009), (y - c.y) / (c.long * 1.4 + .009)) > 1))
  // Columns are close together near the edges, where the hollows are, and wide apart across the middle.
  const edge = Array.from({ length: 24 }, (_, k) => .1 - k * .0018)
  const across = [...edge.map(x => -x), -.04, 0, .04, ...edge.reverse()]
  const rows = Math.ceil(height / .004)
  const at: number[] = [], uv: number[] = [], color: number[] = [], index: number[] = []
  for (let j = 0; j <= rows; j++) {
    const y = height * j / rows
    for (const x of across) {
      let depth = 0, bare = 0
      for (const c of chips) {
        const dx = (x - c.x) / c.wide, dy = (y - c.y) / c.long
        if (Math.abs(dx) > 1.5 || Math.abs(dy) > 1.5) continue
        const a = Math.atan2(dy, dx)
        const reach = Math.hypot(dx, dy) / (1 + .22 * Math.sin(a * 3 + c.turn) + .16 * Math.sin(a * 7 + c.turn * 2))
        if (reach >= 1) continue
        // Steep torn sides and a splintered floor.
        const inside = Math.min(1, (1 - reach) * 2.6)
        depth = Math.max(depth, c.deep * inside * (.8 + .2 * Math.sin(x * 1900 + c.turn)))
        bare = Math.max(bare, inside)
      }
      const splinter = 1 + .2 * Math.sin(x * 2300 + Math.sin(y * 140) * 1.5)
      // Dirt sits in the step at the lip; the splintered floor inside it is paler than the old paint.
      const lip = bare > 0 && bare < .7
      at.push(x, y, .07 - depth)
      uv.push((x + .1) / .2, y / height)
      if (lip) color.push(.38, .34, .32)
      else if (bare > 0) color.push(1.75 * splinter, 1.75 * splinter, 1.7 * splinter)
      else color.push(1, 1, 1)
    }
  }
  const n = across.length
  for (let j = 0; j < rows; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i
    index.push(a, a + 1, a + n + 1, a, a + n + 1, a + n)
  }
  const g = new T.BufferGeometry()
  for (const [name, data, size] of [['position', at, 3], ['uv', uv, 2], ['color', color, 3]] as const) g.setAttribute(name, new T.Float32BufferAttribute(data, size))
  g.setIndex(index)
  g.computeVertexNormals()
  const skin = paint.clone()
  skin.vertexColors = true
  return new T.Mesh(g, skin)
}

// The jamb beside a folding gate and the stretch of wall past it: a rendered post scratched with numbers, a drain
// pipes, a red daub, thick cables, the sand banked at the foot and the steps beside it (P24 and moma96, right). It faces +z, stands on y = 0 and
// the post is centred on x = 0; the wall runs to the right.
export function gatePost(o: T.Object3D, { height = 2.6, wall = .55, seed = 53, ground = true }: { height?: number, wall?: number, seed?: number, ground?: boolean } = {}) {
  const r = random(seed)
  const render = (s: number, base: string, mark?: (c: CanvasRenderingContext2D) => void) => {
    const map = canvasMap(256, 1024, c => {
      const q = random(s)
      c.fillStyle = base; c.fillRect(0, 0, 256, 1024)
      for (let i = 0; i < 180; i++) {
        const x = q() * 256, y = q() * 1024, R = 3 + q() * q() * 70, g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, ['rgba(30,20,22,.34)', 'rgba(230,214,205,.24)', 'rgba(96,52,40,.22)'][i % 3]); g.addColorStop(1, 'rgba(80,70,70,0)')
        c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      }
      for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(16,10,12,' + q() * .7 + ')'; c.beginPath(); c.arc(q() * 256, q() * 1024, q() * q() * 4.5, 0, 7); c.fill() }
      for (let i = 0; i < 5000; i++) { c.fillStyle = i % 2 ? 'rgba(20,14,14,.35)' : 'rgba(240,228,220,.18)'; c.fillRect(q() * 256, q() * 1024, 1.6, 1.6) }
      mark?.(c)
      const foot = c.createLinearGradient(0, 740, 0, 1024)
      foot.addColorStop(0, 'rgba(14,8,10,0)'); foot.addColorStop(1, 'rgba(14,8,10,.85)')
      c.fillStyle = foot; c.fillRect(0, 740, 256, 284)
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.5, roughness: .85 })
  }
  const slab = (x: number, w: number, d: number, z: number, m: T.Material) => {
    const part = new T.Mesh(new T.BoxGeometry(w, height, d), m)
    part.position.set(x, height / 2, z)
    o.add(part)
  }
  const timber = render(seed + 1, '#82592f', c => {
    const u = random(seed + 12)
    for (let i = 0; i < 34; i++) {
      const x = u() * 256, y = u() * 1024, R = 8 + u() * u() * 60, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 3 ? 'rgba(122,58,20,.42)' : 'rgba(176,132,70,.34)'); g.addColorStop(1, 'rgba(120,80,40,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    for (let i = 0; i < 60; i++) { const x = u() * 256, y = u() * 900, f = c.createLinearGradient(0, y, 0, y + 130); f.addColorStop(0, 'rgba(70,30,14,.4)'); f.addColorStop(1, 'rgba(70,30,14,0)'); c.fillStyle = f; c.fillRect(x, y, 1 + u() * 3, 130) }
    // Faint chalk marks in a column, long past reading.
    c.strokeStyle = 'rgba(226,212,180,.5)'; c.lineWidth = 2.5; c.lineCap = 'round'
    for (let k = 0; k < 7; k++) for (let i = 0; i < 4; i++) {
      const x = 96 + u() * 50, y = 420 + k * 46 + u() * 30
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + u() * 30 - 8, y + u() * 12, x + u() * 34 - 10, y + u() * 30 - 8); c.stroke()
    }
    // Numbers cut in with a nail: a dark groove with a pale torn lip.
    c.lineCap = 'round'; c.lineJoin = 'round'
    for (const [dx, dy, tone, wide] of [[2, 3, 'rgba(226,200,170,.55)', 4], [0, 0, 'rgba(34,18,14,.85)', 3.5]] as const) {
      c.strokeStyle = tone; c.lineWidth = wide
      const n = random(seed + 8)
      cut(c, '126', 74 + dx, 255 + dy, n); cut(c, '39', 96 + dx, 326 + dy, n)
    }
    c.strokeStyle = 'rgba(40,24,22,.75)'; c.lineWidth = 4
    const q = random(seed + 7)
    for (let i = 0; i < 16; i++) { const x = 40 + q() * 170, y = 260 + q() * 190; c.beginPath(); c.moveTo(x, y); c.lineTo(x + q() * 60 - 20, y + q() * 40 - 10); c.stroke() }
    // Long scores from crates and barrows, pale where they cut through the paint.
    for (let i = 0; i < 26; i++) {
      const x = q() * 256, y = 300 + q() * 640, long = 20 + q() * q() * 220, lean = (q() - .5) * 30
      c.lineWidth = 1 + q() * 2.5
      for (const [dx, tone] of [[0, 'rgba(232,212,182,.55)'], [2.5, 'rgba(30,16,12,.45)']] as const) { c.strokeStyle = tone.replace(/[\d.]+\)$/, a => String(parseFloat(a) * .6) + ')'); c.beginPath(); c.moveTo(x + dx, y); c.lineTo(x + dx + lean, y + long); c.stroke() }
    }
    // Paint flaked away to grey render, each scar shadowed along its top.
    for (let i = 0; i < 16; i++) {
      const x = i % 2 ? q() * 30 : 226 + q() * 30, y = 60 + q() * 900, R = 8 + q() * q() * 34
      const scar = (dy: number, tone: string) => { c.fillStyle = tone; c.beginPath(); const s = random(seed + 70 + i); for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, d = R * (.4 + s() * .8); c.lineTo(x + Math.cos(a) * d * .7, y + dy + Math.sin(a) * d * 1.7) } c.fill() }
      scar(-3, 'rgba(26,16,12,.8)'); scar(0, '#9a8c80')
    }
  })
  slab(0, .2, .128, -.006, timber)
  // Old nail and screw heads left from signs, each bleeding rust.
  const nail = new T.MeshStandardMaterial({ color: '#57463c', roughness: .5, metalness: .65 })
  const weep = new T.MeshStandardMaterial({ roughness: .85, transparent: true, depthWrite: false, map: canvasMap(32, 256, c => {
    const u = random(seed + 79)
    for (let i = 0; i < 12; i++) {
      const x = 16 + (u() - .5) * 16, long = 60 + u() * u() * 190, f = c.createLinearGradient(0, 0, 0, long)
      f.addColorStop(0, 'rgba(84,38,16,.6)'); f.addColorStop(1, 'rgba(92,48,24,0)')
      c.fillStyle = f; c.fillRect(x, 0, 1 + u() * 5, long)
    }
  }) })
  const dome = new T.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2)
  const headAt = (x: number, y: number, radius: number) => {
    const head = new T.Mesh(dome, nail)
    head.position.set(x, y, .07); head.scale.set(radius, radius, radius * .8); o.add(head)
  }
  const nails: number[][] = []
  const q = random(seed + 77)
  for (let i = 0; i < 11; i++) {
    const x = (i % 2 ? .072 : -.074) + (q() - .5) * .012, y = .25 + i * (height - .4) / 11 + q() * .09
    headAt(x, y, .006 + q() * .003)
    nails.push([x, y])
    const long = .03 + q() * .1, run = new T.Mesh(new T.PlaneGeometry(.009 + q() * .007, long), weep)
    run.position.set(x, y - long / 2 - .004, .0708); o.add(run)
  }
  // Heavier nails stand proud of the post.
  for (const [x, y] of [[-.06, 2.08], [.05, 1.62], [-.045, .96], [.06, .58]]) { headAt(x, y, .009); nails.push([x, y]) }
  // The face with its knocked edges, laid on the core.
  o.add(chippedFace(height, seed + 79, timber, nails))
  // The jambs are old steel sections: black paint blistered and flaking to rust, heaviest at the foot.
  const steel = canvasMap(64, 1024, c => {
    const u = random(seed + 91)
    c.fillStyle = '#29252a'; c.fillRect(0, 0, 64, 1024)
    for (let i = 0; i < 420; i++) {
      const x = u() * 64, y = 1024 * (i % 3 ? Math.sqrt(u()) : u()), R = 1 + u() * u() * 13
      c.fillStyle = ['rgba(104,56,30,.55)', 'rgba(76,40,24,.7)', 'rgba(132,126,122,.22)', 'rgba(8,6,8,.45)'][i % 4]
      c.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, d = R * (.4 + u()); c.lineTo(x + Math.cos(a) * d * .7, y + Math.sin(a) * d) } c.fill()
    }
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? 'rgba(6,4,6,.5)' : 'rgba(176,150,130,.2)'; c.fillRect(u() * 64, u() * 1024, 1 + u(), 1 + u() * 2) }
  })
  const jamb = new T.MeshStandardMaterial({ map: steel, bumpMap: steel, bumpScale: 2, roughness: .66, metalness: .35 })
  const fixing = new T.SphereGeometry(.0075, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2)
  for (const [x, w, d, z] of [[-.12, .045, .15, 0], [.122, .055, .12, -.02]]) {
    const part = new T.Mesh(new RoundedBoxGeometry(w, height, d, 2, .006), jamb)
    part.position.set(x, height / 2, z); o.add(part)
    for (let y = .17; y < height; y += .43) {
      const head = new T.Mesh(fixing, jamb)
      head.position.set(x, y, z + d / 2); head.scale.z = .7; o.add(head)
    }
  }
  slab(.13 + wall / 2, wall, .1, -.08, render(seed + 2, '#bca49a', c => {
    const q = random(seed + 9)
    // A figure 7 slapped on with a loaded brush: separate bristle tracks that run dry at the end, and two drips.
    c.lineCap = 'round'
    const stroke = (from: number[], bend: number[], to: number[], wide: number) => {
      for (let i = 0; i < 26; i++) {
        const off = (i / 25 - .5) * wide + (q() - .5) * 3, stop = .7 + q() * .3 - (i % 5 ? 0 : .12)
        c.strokeStyle = `rgba(${132 + Math.round(q() * 36)},${20 + Math.round(q() * 14)},30,${.4 + q() * .4})`
        c.lineWidth = 2 + q() * 3.5; c.beginPath(); c.moveTo(from[0] + off * .25, from[1] + off)
        for (let t = .1; t <= stop; t += .1) c.lineTo((1 - t) ** 2 * from[0] + 2 * t * (1 - t) * bend[0] + t * t * to[0] + off * t, (1 - t) ** 2 * from[1] + 2 * t * (1 - t) * bend[1] + t * t * to[1] + off * (1 - t))
        c.stroke()
      }
    }
    stroke([52, 578], [104, 556], [166, 566], 24)
    stroke([160, 566], [120, 620], [96, 722], 28)
    c.fillStyle = 'rgba(138,22,30,.8)'
    for (const [x, y, long] of [[66, 586, 54], [101, 712, 36]]) { c.fillRect(x, y, 4, long); c.beginPath(); c.arc(x + 2, y + long, 4.5, 0, 7); c.fill() }
    // The render has lifted through the paint since.
    for (let i = 0; i < 160; i++) { c.fillStyle = 'rgba(172,146,138,.7)'; c.fillRect(45 + q() * 130, 540 + q() * 190, 1 + q() * 4, 1 + q() * 3) }
    // Black mould gathers under the head of the wall.
    for (let i = 0; i < 700; i++) { c.fillStyle = 'rgba(28,18,18,' + (.18 + q() * .45) + ')'; c.beginPath(); c.arc(q() * 256, q() * q() * 330, q() * q() * 3.5, 0, 7); c.fill() }
  }))
  // Mould and old splashes mottle the wall past the post.
  const mould = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .9, map: canvasMap(256, 1024, c => {
    const q = random(seed + 57)
    for (let i = 0; i < 2200; i++) { c.fillStyle = 'rgba(30,18,18,' + (.15 + q() * .45) + ')'; c.beginPath(); c.arc(q() * 256, q() * 1024, q() * q() * q() * 5.5, 0, 7); c.fill() }
    for (let i = 0; i < 46; i++) { const x = q() * 256, y = q() * 1024, R = 10 + q() * 46, f = c.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, i % 2 ? 'rgba(52,30,30,.4)' : 'rgba(225,215,205,.34)'); f.addColorStop(1, 'rgba(100,90,90,0)'); c.fillStyle = f; c.fillRect(x - R, y - R, R * 2, R * 2) }
  }) })
  const marks = new T.Mesh(new T.PlaneGeometry(wall - .02, height), mould); marks.position.set(.13 + wall / 2, height / 2, -.027); o.add(marks)
  // Two pipes down the wall: a black one and, in front, a grey one that drops through a cone joint into a fat
  // drain at the foot. One bright clip holds both.
  const pipe = new T.MeshStandardMaterial({ color: '#686b76', roughness: .34, metalness: .5 })
  const black = new T.MeshStandardMaterial({ color: '#17151a', roughness: .42, metalness: .35 })
  const drain = new T.MeshStandardMaterial({ color: '#33333a', roughness: .5, metalness: .4 })
  const run = (x: number, from: number, to: number, radius: number, m: T.Material, z = .025, top = radius) => {
    const part = new T.Mesh(new T.CylinderGeometry(top, radius, to - from, 16), m)
    part.position.set(x, (from + to) / 2, z)
    o.add(part)
  }
  run(.163, .12, height, .019, black, .006)
  run(.215, .56, height, .024, pipe)
  run(.215, .465, .565, .052, pipe, .028, .027)
  run(.215, .1, .465, .052, drain, .028)
  for (const [y, radius] of [[.467, .056], [.1, .058], [2.04, .029]]) run(.215, y - .012, y + .012, radius, pipe, .028)
  const clip = new T.MeshStandardMaterial({ color: '#c4c6cc', roughness: .28, metalness: .8 })
  run(.215, 1.497, 1.523, .0275, clip)
  for (const [x, w] of [[.19, .09], [.253, .03]]) {
    const ear = new T.Mesh(new T.BoxGeometry(w, .016, .008), clip)
    ear.position.set(x, 1.51, x > .22 ? .02 : .0185); o.add(ear)
  }
  for (const x of [.14, .262]) rod(o, [x, 1.51, .018], [x, 1.51, .03], .007, clip, 8)
  // Very thick rubber cables, smooth and black, dulled with dust toward the floor, sweeping down behind the steps.
  const skin = canvasMap(1024, 64, c => {
    const q = random(seed + 63)
    c.fillStyle = '#17131a'; c.fillRect(0, 0, 1024, 64)
    // Faint mould lines run along the sheath.
    for (const y of [9, 24, 41, 53]) { c.fillStyle = 'rgba(92,82,96,.16)'; c.fillRect(0, y, 1024, 2) }
    for (let i = 0; i < 5000; i++) { const x = 1024 * (1 - q() ** 2.2); c.fillStyle = `rgba(122,104,90,${.05 + q() * .15})`; c.fillRect(x, q() * 64, 1 + q() * q() * 4, 1) }
    for (let i = 0; i < 30; i++) { c.fillStyle = 'rgba(150,140,130,.14)'; c.fillRect(q() * 1024, q() * 64, 4 + q() * 24, 1) }
  })
  skin.wrapS = T.RepeatWrapping
  // Along the tube u runs from the head to the floor, so the dust thickens at the far end.
  const grain = canvasMap(512, 64, c => {
    const q = random(seed + 64)
    c.fillStyle = '#b4b4b4'; c.fillRect(0, 0, 512, 64)
    for (let i = 0; i < 2600; i++) { const v = 90 + Math.round(q() * 165); c.fillStyle = `rgba(${v},${v},${v},.55)`; c.fillRect(q() * 512, q() * 64, 1 + q() * q() * 12, 1 + q() * 2) }
  })
  grain.colorSpace = T.NoColorSpace
  const rubber = new T.MeshStandardMaterial({ map: skin, bumpMap: grain, bumpScale: 1.2, roughnessMap: grain, roughness: .72 })
  const tape = new T.MeshStandardMaterial({ color: '#3b3632', map: grain.clone(), bumpMap: grain, bumpScale: 2, roughness: .88 })
  tape.map!.colorSpace = T.SRGBColorSpace
  const tie = new T.MeshStandardMaterial({ color: '#8a8890', roughness: .38, metalness: .75 })
  const paths = [.056, .05, .044].map((radius, k) => {
    const path = new T.CatmullRomCurve3([[.84 - k * .085, height, .03], [.842 - k * .086, 1.95, .033 + k * .028], [.835 - k * .09, 1.55, .04 + k * .045], [.812 - k * .098, 1.22, .05 + k * .047], [.76 - k * .1, .92, .06 + k * .05], [.52 - k * .075, .38, .09 + k * .035], [.36 - k * .065, .028, .12 + k * .06]].map(p => new T.Vector3(...p)))
    o.add(new T.Mesh(new T.TubeGeometry(path, 90, radius, 16), rubber))
    const cap = new T.Mesh(new T.CircleGeometry(radius, 16), rubber)
    cap.position.copy(path.getPointAt(1))
    cap.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), path.getTangentAt(1))
    o.add(cap)
    return { path, radius }
  })
  // Turns of cloth tape, lapped and a little askew, bind the sheath where it has split.
  for (const [k, from] of [[0, .43], [2, .3]]) {
    const { path, radius } = paths[k]
    for (let i = 0; i < 6; i++) {
      const t = from + i * .007, turn = new T.Mesh(new T.CylinderGeometry(radius + .0012 + (i % 2) * .0006, radius + .0012 + (i % 2) * .0006, .019, 16, 1, true), tape)
      turn.position.copy(path.getPointAt(t))
      turn.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), path.getTangentAt(t).negate())
      turn.rotateZ((i % 3 - 1) * .035)
      o.add(turn)
    }
  }
  // Flat iron straps bent over all three hold them to the wall. Each is pulled taut across whatever stands proudest.
  const rusty = canvasMap(128, 128, c => {
    const q = random(seed + 93)
    c.fillStyle = '#6d645c'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 2600; i++) { c.fillStyle = ['rgba(112,62,32,.3)', 'rgba(74,42,26,.35)', 'rgba(160,156,148,.16)', 'rgba(22,18,18,.25)'][i % 4]; c.fillRect(q() * 128, q() * 128, 1 + q() * q() * 7, 1 + q() * q() * 4) }
  })
  // The extruded outline is measured in metres, so the map repeats along it.
  rusty.wrapS = rusty.wrapT = T.RepeatWrapping
  rusty.repeat.set(7, 7)
  const strapIron = new T.MeshStandardMaterial({ map: rusty, bumpMap: rusty, bumpScale: 1.2, roughness: .6, metalness: .4 })
  for (const y of [1.55, .8]) {
    const tall = .03, over: { x: number, z: number, wide: number, r: number }[] = []
    for (const { path, radius } of paths) for (let i = 0; i <= 600; i++) {
      const p = path.getPointAt(i / 600)
      if (Math.abs(p.y - y) > tall / 2 + .004) continue
      // A slanting cable cuts the strap's level as a wider oval.
      // Grown by 5 mm all round, so the iron clears the sheath on the sides as well as the front.
      over.push({ x: p.x, z: p.z, r: radius + .005, wide: radius / Math.max(.3, Math.abs(path.getTangentAt(i / 600).y)) + .005 })
    }
    // The render face ends at `step`; past it the tan wall stands further back, and that wall ends at `end`.
    const first = Math.min(...over.map(c => c.x - c.wide)), last = Math.max(...over.map(c => c.x + c.wide))
    const step = .13 + wall, end = step + .3
    const face = (x: number) => x > step ? -.0405 : -.0265
    const left = first - .075, right = Math.min(last + .06, end)
    const points = [new T.Vector2(left, face(left))]
    for (let x = first; x <= Math.min(last, right - .004); x += .002) {
      let z = face(x)
      for (const c of over) { const u = (x - c.x) / c.wide; if (Math.abs(u) <= 1) z = Math.max(z, c.z + c.r * Math.sqrt(1 - u * u)) }
      points.push(new T.Vector2(x, z))
    }
    points.push(new T.Vector2(right, face(right)))
    const taut: T.Vector2[] = []
    for (const p of points) {
      while (taut.length > 1) {
        const a = taut[taut.length - 2], b = taut[taut.length - 1]
        if ((b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x) < 0) break
        taut.pop()
      }
      taut.push(p)
    }
    // Feet lie flat on the wall at both ends; the profile is in x and z, then stood up to the strap's height.
    const line = [new T.Vector2(left, face(left)), new T.Vector2(left + .035, face(left)), ...taut.slice(1, -1), new T.Vector2(Math.max(right - .016, taut[taut.length - 2].x + .001), face(right)), new T.Vector2(right, face(right))]
    const shape = new T.Shape([...line, ...line.map(p => new T.Vector2(p.x, p.y + .006)).reverse()])
    const strap = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: tall, bevelEnabled: false }).rotateX(Math.PI / 2), strapIron)
    strap.position.y = y + tall / 2
    o.add(strap)
    for (const x of [left + .016, right - .008]) rod(o, [x, y, face(x) + .006], [x, y, face(x) + .014], .0075, tie, 8)
  }
  // A dull clamp grips the run near the head, screwed to the wall on both sides.
  for (const { path, radius } of paths) {
    let t = 0
    while (t < 1 && path.getPointAt(t).y > height - .2) t += .005
    const band = new T.Mesh(new T.CylinderGeometry(radius + .004, radius + .004, .034, 16, 1, true), tie)
    band.position.copy(path.getPointAt(t))
    band.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), path.getTangentAt(t))
    o.add(band)
  }
  for (const x of [.58, .91]) {
    const lug = new T.Mesh(new T.BoxGeometry(.04, .034, .012), tie)
    lug.position.set(x, height - .2, -.022); o.add(lug)
    rod(o, [x, height - .2, -.018], [x, height - .2, -.006], .008, tie, 8)
  }
  const batten = new T.Mesh(new T.BoxGeometry(.25, .034, .014), new T.MeshStandardMaterial({ color: '#6e4026', roughness: .8 }))
  batten.position.set(.33, .475, .012); batten.rotation.z = -.52; o.add(batten)
  const tan = new T.Mesh(new T.BoxGeometry(.3, height - .02, .09), render(seed + 3, '#6c5644'))
  tan.position.set(.13 + wall + .152, (height - .02) / 2, -.087); o.add(tan)
  // Water stains run down from the head of the wall and the post.
  const stain = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .9, map: canvasMap(512, 1024, c => {
    const q = random(seed + 31)
    for (let i = 0; i < 90; i++) {
      const x = q() * 512, top = q() * q() * 500, len = 80 + q() * 460, w = 2 + q() * q() * 26, f = c.createLinearGradient(0, top, 0, top + len)
      f.addColorStop(0, 'rgba(20,10,14,' + (.15 + q() * .4) + ')'); f.addColorStop(1, 'rgba(20,10,14,0)'); c.fillStyle = f; c.fillRect(x, top, w, len)
    }
    const head = c.createLinearGradient(0, 0, 0, 420); head.addColorStop(0, 'rgba(12,6,10,.8)'); head.addColorStop(1, 'rgba(12,6,10,0)'); c.fillStyle = head; c.fillRect(0, 0, 512, 420)
  }) })
  for (const [x, w, z] of [[0, .2, .0715], [.13 + wall / 2, wall, -.029]]) { const m = new T.Mesh(new T.PlaneGeometry(w, height), stain); m.position.set(x, height / 2, z); o.add(m) }
  // A torn charm paper stuck by the pipes, a scrap of older red paper under its edge.
  const map = new T.TextureLoader().load(pictures['./textures/charm-paper.webp'])
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8
  const sheet = (w: number, h: number, x: number, y: number, z: number, turn: number, m: T.Material) => {
    const g = new T.PlaneGeometry(w, h, 4, 6), v = g.attributes.position
    // The pasted middle lies flat and the free corners lift.
    for (let i = 0; i < v.count; i++) v.setZ(i, ((v.getX(i) / w) ** 2 * (v.getY(i) / h) ** 2) * .12)
    g.computeVertexNormals()
    const part = new T.Mesh(g, m); part.position.set(x, y, z); part.rotation.z = turn; o.add(part)
  }
  sheet(.1, .17, .305, 2.09, -.023, -.09, new T.MeshStandardMaterial({ map, alphaTest: .5, roughness: .85 }))
  sheet(.04, .085, .247, 2.075, -.021, .22, new T.MeshStandardMaterial({ color: '#631c1a', roughness: .85, side: T.DoubleSide }))
  if (!ground) return
  // Wet paving: a roughness map leaves pools that mirror the lamps.
  const pools = canvasMap(256, 256, c => {
    const q = random(seed + 41); c.fillStyle = '#8c8c8c'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) { const x = q() * 256, y = q() * 256, R = 6 + q() * q() * 46, f = c.createRadialGradient(x, y, 0, x, y, R); f.addColorStop(0, 'rgba(16,16,16,.9)'); f.addColorStop(1, 'rgba(16,16,16,0)'); c.fillStyle = f; c.fillRect(x - R, y - R, R * 2, R * 2) }
  })
  pools.colorSpace = T.NoColorSpace
  const paving = new T.PlaneGeometry(1.9, .9, 90, 44).rotateX(-Math.PI / 2), v = paving.attributes.position
  for (let i = 0; i < v.count; i++) { const x = v.getX(i), z = v.getZ(i); v.setY(i, Math.sin(x * 23 + z * 17) * Math.sin(x * 9 - z * 29) * .006 + (r() - .5) * .004) }
  paving.computeVertexNormals()
  // The damp dies away in ragged blots, so no straight edge shows on the floor.
  const fade = canvasMap(256, 128, c => {
    const q = random(seed + 43); c.fillStyle = '#000'; c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 260; i++) {
      const x = 40 + q() * 176, y = 30 + q() * 68, R = 8 + q() * 20, f = c.createRadialGradient(x, y, 0, x, y, R)
      f.addColorStop(0, 'rgba(255,255,255,.5)'); f.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = f; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
  })
  fade.colorSpace = T.NoColorSpace
  const wet = new T.Mesh(paving, new T.MeshStandardMaterial({ color: '#3a3836', roughness: .75, roughnessMap: pools, alphaMap: fade, metalness: .25, transparent: true, opacity: .6, depthWrite: false }))
  wet.position.set(-.2, .008, .44); o.add(wet)
  o.add(siltBank(wet, seed))
}

// Follow the paving triangles all the way to the thin wet edge of the sand (P24 study).
function siltBank(wet: T.Mesh<T.PlaneGeometry>, seed: number) {
  const q = random(seed + 114)
  const floor = wet.geometry.attributes.position, cells = wet.geometry.index!.array
  const positions: number[] = [], colors: number[] = [], uv: number[] = [], faces: number[] = []
  const ids = new Map<number, number>()
  const heights = new Float32Array(floor.count)
  for (let i = 0; i < floor.count; i++) {
    const x = floor.getX(i) + wet.position.x, z = floor.getZ(i) + wet.position.z
    // Leave one full paving cell clear around the post, cable ends and step.
    if (z < .115 || z > .47 || x < -.065 || x > .33 || (z < .33 && x > .14)) continue
    const reach = Math.hypot((x - .1) / .19, (z - .19) / .27)
    const tongue = Math.hypot((x - .21) / .135, (z - .36) / .085)
    const wash = Math.exp(-(((x - .055 - .019 * Math.sin(z * 35)) / .025) ** 2))
    const ridge = Math.max(0, 1 - reach + .14 * (q() - .5))
    const edge = Math.min(1, (.16 - x) / .07, (z - .09) / .06)
    heights[i] = .092 * ridge ** 1.4 * Math.max(0, edge) * (1 - .34 * wash)
      + .017 * Math.max(0, 1 - tongue + .22 * (q() - .5)) * T.MathUtils.smoothstep(z, .33, .38)
  }
  const vertex = (i: number) => {
    const existing = ids.get(i)
    if (existing !== undefined) return existing
    const id = ids.size, h = heights[i]
    ids.set(i, id)
    const x = floor.getX(i), z = floor.getZ(i)
    positions.push(x, floor.getY(i) + .0008 + h, z)
    uv.push(x * 2, z * 2)
    const dry = T.MathUtils.smoothstep(h, 0, .038)
    const tone = .42 + dry * .62 + q() * .15
    colors.push(tone, tone, tone * (1.1 - dry * .15))
    return id
  }
  for (let i = 0; i < cells.length; i += 3) {
    const a = cells[i], b = cells[i + 1], c = cells[i + 2]
    if (heights[a] || heights[b] || heights[c]) faces.push(vertex(a), vertex(b), vertex(c))
  }
  const heap = new T.BufferGeometry()
  heap.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  heap.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  heap.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  heap.setIndex(faces)
  heap.computeVertexNormals()
  const grains = canvasMap(512, 512, c => {
    c.fillStyle = '#64583e'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 38000; i++) {
      const size = 1 + 3 * q() ** 6
      c.fillStyle = q() < .68 ? 'rgba(33,26,20,.40)' : 'rgba(188,159,107,.43)'
      c.fillRect(q() * 512, q() * 512, size, size * 1.4)
    }
  })
  const bank = new T.Mesh(heap, new T.MeshStandardMaterial({
    map: grains, bumpMap: grains, bumpScale: .35, roughness: .83, vertexColors: true,
  }))
  bank.position.copy(wet.position)
  return bank
}

// Three worn steps climbing along the wall past the gate post, the lowest faced with scored boards, each with a
// chipped nosing. The wall face they stand against is at z = 0 and the post at x = 0.
export function stepFlight(o: T.Object3D, seed: number) {
  const r = random(seed)
  const face = (s: number, base: string, lines: boolean, nose = false) => {
    const map = canvasMap(256, 256, c => {
      const q = random(s)
      c.fillStyle = base; c.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 90; i++) { const x = q() * 256, y = q() * 256, R = 4 + q() * q() * 44, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(18,14,20,.4)' : 'rgba(196,190,200,.2)'); g.addColorStop(1, 'rgba(90,86,96,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
      for (let i = 0; i < 3000; i++) { c.fillStyle = i % 2 ? 'rgba(14,10,16,.45)' : 'rgba(200,194,206,.18)'; c.fillRect(q() * 256, q() * 256, 1.5, 1.5) }
      if (lines) for (let y = 8; y < 256; y += 13 + q() * 7) {
        c.strokeStyle = 'rgba(22,16,20,.6)'; c.lineWidth = 1 + q() * 2; c.beginPath(); c.moveTo(0, y)
        for (let x = 32; x <= 256; x += 32) c.lineTo(x, y + (q() - .5) * 5)
        c.stroke()
      }
      // Feet have rubbed the front of a tread pale, unevenly.
      if (nose) for (let i = 0; i < 700; i++) { const up = q() * q() * 52; c.fillStyle = 'rgba(178,174,170,' + (.5 * (1 - up / 56)) + ')'; c.fillRect(q() * 256, 256 - up, 2 + q() * 9, 1 + q() * 3) }
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness: .72, vertexColors: true })
  }
  const board = face(seed + 1, '#6c6668', true, true), stone = face(seed + 2, '#57545a', false), tread = face(seed + 3, '#646066', false, true)
  // A block of old concrete: arrises rounded and broken, faces pitted, the walked top hollowed. Every change is
  // inward, so a block never grows into its neighbours, and shared points move together, so it stays closed.
  const block = (w: number, h: number, d: number, x: number, y: number, z: number, m: T.Material, chip: number) => {
    const g = new T.BoxGeometry(w, h, d, Math.ceil(w / .008), Math.max(4, Math.ceil(h / .012)), Math.ceil(d / .008)), v = g.attributes.position
    const phase = x * 91 + y * 57, size = [w, h, d], round = Math.min(.009, h / 3)
    const wave = (a: number, b: number, c: number) => Math.sin(a * 61 + c * 23 + phase) * Math.sin(b * 83 - a * 29 + phase * 2) * Math.sin(c * 71 + b * 37 + phase * 3)
    for (let i = 0; i < v.count; i++) {
      const at = [v.getX(i), v.getY(i), v.getZ(i)]
      const core = at.map((n, a) => T.MathUtils.clamp(n, round - size[a] / 2, size[a] / 2 - round))
      const off = new T.Vector3(at[0] - core[0], at[1] - core[1], at[2] - core[2])
      // How far round an edge this point is: nothing in the middle of a face, most at a corner.
      const edge = Math.max(0, at.filter((n, a) => Math.abs(n - core[a]) > round * .25).length - 1)
      off.setLength(round)
      const out = off.clone().normalize()
      const broken = edge * chip * Math.max(0, wave(at[0] * .45, at[1] * .45, at[2] * .45) * 2.6)
      const pit = Math.max(0, wave(at[0] * 2.3, at[1] * 2.3, at[2] * 2.3)) * .0032
      const hollow = out.y > .7 ? .004 * Math.max(0, 1 - (at[0] / (w * .5)) ** 2) * Math.max(0, .35 + at[2] / d) : 0
      const p = new T.Vector3(...core as [number, number, number]).add(off).addScaledVector(out, -(broken + pit))
      v.setXYZ(i, p.x, p.y - hollow, p.z)
    }
    g.computeVertexNormals()
    const shade: number[] = []
    for (let i = 0; i < v.count; i++) {
      const up = y + v.getY(i), splash = T.MathUtils.smoothstep(up + wave(v.getX(i) * .3, 0, v.getZ(i) * .3) * .035, .01, .13)
      const worn = v.getY(i) > h / 2 - .012 && v.getZ(i) > d * .2 ? .18 * Math.max(0, 1 - Math.abs(v.getX(i)) / (w * .55)) : 0
      const tone = .42 + splash * .58 + worn
      shade.push(tone, tone * (.97 + splash * .03), tone * (.93 + splash * .07))
    }
    g.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
    const part = new T.Mesh(g, m); part.position.set(x, y, z); o.add(part)
  }
  // Each step stands on the floor beside the last, all backed against the wall.
  const flight = [[.49, .16, .33], [.79, .31, .27], [1.05, .46, .21]]
  flight.forEach(([from, rise, deep], i) => {
    // Each runs a little way into the next, so no slot shows between them; backs and feet are stepped 2.5 mm.
    const w = i < 2 ? flight[i + 1][0] - from + .012 : .26, z = .002 + i * .0025 + deep / 2, foot = .001 + i * .0025
    block(w, rise - .022 - foot, deep - .018, from + w / 2, (rise - .022 + foot) / 2, z - .008, stone, .007)
    // The tread oversails its riser by a finger's width.
    block(w + .006, .03, deep, from + w / 2 - .003, rise - .012, z, i ? tread : board, .008)
  })
  // Black water stands in the slot along the foot of the lowest step.
  const spill = random(seed + 5)
  const outline = new T.Shape(Array.from({ length: 28 }, (_, k) => { const a = k / 28 * Math.PI * 2, d = .62 + spill() * .38; return new T.Vector2(Math.cos(a) * .028 * d, Math.sin(a) * .18 * d) }))
  const slot = new T.Mesh(new T.ShapeGeometry(outline), new T.MeshStandardMaterial({ color: '#09070b', roughness: .08, metalness: .3, transparent: true, opacity: .62, depthWrite: false }))
  slot.rotation.x = -Math.PI / 2; slot.position.set(.46, .011, .17); o.add(slot)
  const paper = new T.MeshStandardMaterial({ color: '#d9d5cc', roughness: .8 }), filter = new T.MeshStandardMaterial({ color: '#a8713c', roughness: .8 })
  const end = (from: number, to: number, m: T.Material) => {
    const part = new T.Mesh(new T.CylinderGeometry(.0045, .0045, to - from, 8).rotateZ(Math.PI / 2), m)
    part.position.set(.9 + (from + to) / 2, flight[1][1] + .0095, .17); part.rotation.y = .5; o.add(part)
  }
  end(-.026, .014, paper); end(.014, .032, filter)
  // Grit caught in the angle of each step.
  const crumb = new T.MeshStandardMaterial({ color: '#6a5c4c', roughness: .8 })
  for (let i = 0; i < 50; i++) {
    const [from, rise, deep] = flight[i % 3]
    const m = new T.Mesh(new T.IcosahedronGeometry(.002 + r() * r() * .007, 0), crumb)
    m.position.set(from + .02 + r() * .2, rise + .006, .012 + r() * r() * deep * .6); o.add(m)
  }
}
