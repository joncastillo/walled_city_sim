// The south wall of the acupuncturist's home: its window sill and the wear the weather side has taken. No photo shows
// this home, so all of it is inferred: rain getting in round the casement, damp rising from the floor and rust from the
// wiring cleats (tools-project/blender/b1/acu-wiring.py). The wall itself is built with the rest of the shell.
import * as T from 'three'
import { sheet } from './rooms/meis-home/surfaces'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { flat, turned } from '../../../../components/household/acupuncture-things'

export type SouthWall = {
  // Floor and ceiling heights, the wall's two ends along x, its face along z and how far the painted face stands off it.
  floor: number, ceiling: number, west: number, east: number, z: number, lift: number,
  window: { from: number, to: number, sill: number, head: number },
  // The shell's painted finish, and the metres one repeat of its picture covers.
  paint: T.Material, span: number, tall: number,
}

// Where the paint has come away, as [metres from the west end, height of its top, width, drop]. All clear of the sill.
const patches = [[.97, .6, .13, .11], [1.88, .5, .17, .14], [1.42, .31, .11, .08], [.78, .2, .15, .1], [.56, 2.1, .14, .09]]

export function southWall(g: T.Group, wall: SouthWall) {
  sillLife(g, wall)
  stains(g, wall)
  flakes(g, wall)
  foot(g, wall)
}

// The window sill: a scallion growing in a tin and the stick that props the casement.
function sillLife(g: T.Group, { floor, z: face, window: win }: SouthWall) {
  const y = floor + win.sill, z = face - .06, x = win.from + .22
  turned(g, [[0, 0], [.048, 0], [.052, .1], [.046, .1], [.044, .012], [0, .012]], [x, y, z], flat('sill-tin', '#8a8f86', .45, .6))
  const leaf = flat('sill-leaf', '#4e7a34', .8)
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, lean = .02 + (i % 3) * .018
    const blade = new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(x + Math.cos(a) * .02, y + .07, z + Math.sin(a) * .02),
      new T.Vector3(x + Math.cos(a) * .03, y + .18, z + Math.sin(a) * .03), new T.Vector3(x + Math.cos(a) * (.04 + lean), y + .2 + (i % 4) * .025, z + Math.sin(a) * lean)), 8, .0042, 5)
    g.add(new T.Mesh(blade, leaf))
  }
  const stick = new T.Mesh(new T.CylinderGeometry(.009, .009, .4, 7).rotateZ(Math.PI / 2), flat('stock-wood', '#5a3c22', .75, 0, 2))
  stick.position.set(win.to - .3, y + .012, z)
  stick.rotation.y = .12
  g.add(stick)
}

// One clear sheet just proud of the paint, cut round the window: everything that has run, grown or cracked on it.
function stains(g: T.Group, wall: SouthWall) {
  const { floor, ceiling, west, east, z, lift, window: win } = wall
  const long = east - west, high = ceiling - floor, from = win.from - west, to = win.to - west
  const out = z - lift - .0012, on = sheet()
  for (const [a, b, low, up] of [[0, from, 0, high], [to, long, 0, high], [from, to, 0, win.sill], [from, to, win.head, high]]) {
    if (b - a < .001 || up - low < .001) continue
    const corners: [number, number][] = [[b, low], [a, low], [a, up], [b, up]]
    on.quad(corners.map(([s, y]): [number, number, number] => [west + s, floor + y, out]), corners.map(([s, y]) => [s / long, y / high]))
  }
  const scale = 512
  const map = canvasMap(Math.round(long * scale), Math.round(high * scale), c => {
    const r = random(3051)
    // Draw in metres: along from the west end, and up from the floor.
    c.setTransform(c.canvas.width / long, 0, 0, -c.canvas.height / high, 0, c.canvas.height)
    const shade = (x0: number, y0: number, x1: number, y1: number, alpha: number) => {
      const fade = c.createLinearGradient(x0, y0, x1, y1)
      fade.addColorStop(0, `rgba(38,30,18,${alpha})`); fade.addColorStop(.35, `rgba(38,30,18,${alpha * .4})`); fade.addColorStop(1, 'rgba(38,30,18,0)')
      c.fillStyle = fade; c.fillRect(0, 0, long, high)
    }
    // Dirt and soft shade gathered into the two corners, under the slab and along the floor.
    shade(0, 0, .2, 0, .45); shade(long, 0, long - .14, 0, .5); shade(0, high, 0, high - .24, .42); shade(0, 0, 0, .14, .5)
    const dot = (x: number, y: number, size: number, ink: string) => {
      c.fillStyle = ink; c.beginPath(); c.arc(x, y, size, 0, Math.PI * 2); c.fill()
    }
    // A wandering line, drawn a step at a time so that it thins and fades to nothing.
    const trail = (x: number, y: number, heading: number, length: number, width: number, ink: string, alpha: number, wander: number) => {
      let turn = heading
      c.lineCap = 'butt'
      for (let i = 0, steps = Math.ceil(length / .012); i < steps; i++) {
        const left = 1 - i / steps
        turn += (r() - .5) * wander + (heading - turn) * .3
        const next = [x + Math.cos(turn) * .012, y + Math.sin(turn) * .012]
        c.strokeStyle = `rgba(${ink},${alpha * (.25 + .75 * left)})`
        c.lineWidth = width * (.35 + .65 * left)
        c.beginPath(); c.moveTo(x, y); c.lineTo(next[0], next[1]); c.stroke()
        ;[x, y] = next
      }
    }
    // Rain gets in round the frame and leaves the sill at its two ends first, under the apron board.
    const under = win.sill - .1
    // A soft wash: a fading tongue of overlapping blots, wider than any one run inside it.
    const wash = (x: number, y: number, length: number, width: number, ink: string, alpha: number) => {
      for (let d = 0; d < length; d += width * .18) {
        const left = 1 - d / length, size = width * (.45 + .55 * left) * (.8 + r() * .4), px = x + (r() - .5) * width * .3
        const soft = c.createRadialGradient(px, y - d, 0, px, y - d, size)
        soft.addColorStop(0, `rgba(${ink},${alpha * left})`); soft.addColorStop(1, `rgba(${ink},0)`)
        c.fillStyle = soft; c.fillRect(px - size, y - d - size, size * 2, Math.min(size * 2, under - y + d + size))
      }
    }
    for (let i = 0; i < 14; i++) {
      const at = i < 5 ? from + (r() - .5) * .09 : i < 10 ? to - r() * .07 : from + r() * (to - from)
      const length = i < 10 ? .2 + r() * .42 : .05 + r() * .14
      wash(at, under, length, .022 + r() * .035, '96,68,32', .13)
      if (i % 2 === 0) trail(at, under, -Math.PI / 2, length * .8, .003 + r() * .004, '72,48,22', .3, .25)
    }
    // Rising damp: a darker foot under a brown tide line, with salt blooming along it.
    for (const [level, alpha] of [[.24, .6], [.36, .25]]) {
      const line: [number, number][] = []
      let y = level
      for (let x = 0; x <= long + .03; x += .03) {
        y += (r() - .5) * .032 + (level - y) * .18
        line.push([x, y])
      }
      c.beginPath(); c.moveTo(0, 0); line.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(long, 0); c.closePath()
      c.fillStyle = `rgba(52,42,24,${alpha * .32})`; c.fill()
      c.beginPath(); line.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y))
      c.strokeStyle = `rgba(100,70,32,${alpha})`; c.lineWidth = .006; c.stroke()
      for (let i = 0; i < 700 * alpha; i++) {
        const [x, top] = line[Math.floor(r() * line.length)]
        dot(x + (r() - .5) * .04, top + .004 + r() * r() * .06, .0012 + r() * r() * .006, `rgba(222,216,196,${.2 + r() * .45})`)
      }
    }
    // Black mould where the air never moves.
    for (const [x, y, spread, count] of [[.04, .08, .2, 260], [long - .02, .12, .15, 220], [long - .03, high - .05, .16, 200], [.05, high - .06, .2, 160], [to + .02, win.sill - .16, .09, 90]]) {
      for (let i = 0; i < count; i++) {
        const a = r() * Math.PI * 2, far = r() * r() * spread
        dot(x + Math.cos(a) * far, y + Math.sin(a) * far, .0012 + r() * r() * .007, `rgba(30,34,22,${.2 + r() * .5})`)
      }
    }
    // Cracks that start at the corners of the opening, and a short one along the slab.
    for (const [x, y, heading, length] of [[from - .04, win.head + .05, 2.35, .34], [to, win.head + .05, 1.2, .26], [from - .05, win.sill - .11, -2.2, .42], [.3, high - .03, -.15, .5]]) {
      trail(x + .003, y - .003, heading, length, .004, '206,198,176', .35, .9)
      trail(x, y, heading, length, .0042, '46,36,24', .85, .9)
    }
    // Rust weeping from the cleats and clips of the wiring above the window.
    for (const at of [.12, .5, 1.15, 1.75]) {
      const y = high - .25, length = .08 + r() * .2
      for (let i = 0; i < 40; i++) dot(at + (r() - .5) * .045 * r(), y + (r() - .5) * .03, .0015 + r() * .006, `rgba(124,58,20,${.15 + r() * .3})`)
      for (let d = 0; d < length; d += .006) dot(at + (r() - .5) * .006, y - d, .004 + .01 * (1 - d / length), `rgba(132,68,26,${.14 * (1 - d / length)})`)
    }
    // Bare plaster where the paint has gone, shadowed under the broken edge above and lit on the one below.
    for (const [x, top, wide, drop] of patches) {
      const y = top - drop / 2
      const edge = Array.from({ length: 22 }, (_, i) => {
        const a = i / 22 * Math.PI * 2, size = .7 + r() * .45
        return [x + Math.cos(a) * wide / 2 * size, y + Math.sin(a) * drop / 2 * size]
      })
      const trace = (dy: number) => { c.beginPath(); edge.forEach(([px, py], i) => i ? c.lineTo(px, py + dy) : c.moveTo(px, py + dy)); c.closePath() }
      trace(-.004); c.fillStyle = 'rgba(226,218,192,.75)'; c.fill()
      trace(.003); c.fillStyle = 'rgb(62,52,36)'; c.fill()
      trace(0); c.fillStyle = 'rgb(150,136,110)'; c.fill()
      c.save(); c.clip()
      for (let i = 0; i < 260; i++) dot(x + (r() - .5) * wide * 1.2, y + (r() - .5) * drop * 1.2, .001 + r() * r() * .006,
        i % 3 ? `rgba(92,76,52,${.25 + r() * .4})` : `rgba(206,194,164,${.3 + r() * .4})`)
      c.restore()
    }
  })
  const mesh = on.mesh(new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .88 }))
  g.add(mesh)
}

// Paint still hanging from the top of each bare patch, curling off the wall. Its face is the wall's own paint at that
// spot; its back is the plaster it took with it.
function flakes(g: T.Group, { floor, west, z, lift, paint, span, tall }: SouthWall) {
  const r = random(417), on = sheet()
  for (const [x, top, wide, drop] of patches) {
    const curl = .012 + r() * .014, lean = (r() - .5) * .3
    const rows = Array.from({ length: 6 }, (_, j) => {
      const t = j / 5
      return Array.from({ length: 6 }, (_, i) => {
        const torn = j === 5 ? (r() - .5) * .01 : 0
        const s = x + (i / 5 - .5) * wide * .8 * (1 - .45 * t * t) + lean * t * drop + torn
        const y = top - .006 - t * drop * (.5 + .07 * Math.sin(i * 1.3 + x * 9)) + torn * .6
        return { at: [west + s, floor + y, z - lift - .002 - curl * t * t * (.7 + .3 * i / 5)] as [number, number, number], uv: [s / span, y / tall] as [number, number] }
      })
    })
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) {
      const cell = [rows[j + 1][i + 1], rows[j + 1][i], rows[j][i], rows[j][i + 1]]
      on.quad(cell.map(p => p.at), cell.map(p => p.uv))
    }
  }
  const front = on.mesh(paint)
  const back = flat('south-flake-back', '#b3a586', .95).clone()
  back.side = T.BackSide
  front.castShadow = true
  g.add(front, new T.Mesh(front.geometry, back))
}

// Where the wall meets the tiles: a rough cement fillet, broken in places, and the flakes and grit fallen beside it.
function foot(g: T.Group, { floor, west, east, z, lift }: SouthWall) {
  const r = random(613), on = sheet(), face = z - lift, steps = Math.ceil((east - west) / .025)
  let high = .026, out = .019
  const nodes = Array.from({ length: steps + 1 }, (_, i) => {
    high = Math.max(.018, Math.min(.033, high + (r() - .5) * .005))
    out = Math.max(.015, Math.min(.023, out + (r() - .5) * .003))
    // Knocked out here and there, a few centimetres at a time.
    const broken = i % 31 > 27
    return { x: west + (east - west) * i / steps, high: broken ? high * .35 : high, out }
  })
  type Node = typeof nodes[number]
  const rows: ((n: Node) => [number, number, number])[] = [
    n => [n.x, floor + .002, face - n.out], n => [n.x, floor + n.high * .7, face - n.out * .7], n => [n.x, floor + n.high, face - .001],
  ]
  for (let i = 0; i < steps; i++) for (let row = 0; row < 2; row++) {
    const a = nodes[i], b = nodes[i + 1]
    const corners = [rows[row](b), rows[row](a), rows[row + 1](a), rows[row + 1](b)]
    on.quad(corners, corners.map(([x, y, depth]) => [x * 3, (y - depth) * 6]))
  }
  g.add(on.mesh(flat('south-fillet', '#665e4c', .95, 0, 2)))
  const chip = new T.CircleGeometry(1, 5), one = new T.Object3D()
  for (const [n, color] of ['#66836f', '#a89a7c'].entries()) {
    const fallen = new T.InstancedMesh(chip, new T.MeshStandardMaterial({ color, roughness: .9 }), 60)
    for (let i = 0; i < 60; i++) {
      // Most lie under the patch they fell from; the rest is grit swept against the wall.
      const [at, , wide] = patches[i % 4]
      const x = i < 36 ? west + at + (r() - .5) * wide * 1.6 : west + .02 + r() * (east - west - .04)
      one.position.set(x, floor + .007 + n * .0005 + r() * .002, face - .024 - r() * r() * (i < 36 ? .12 : .04))
      one.rotation.set(-Math.PI / 2 + (r() - .5) * .35, 0, r() * 6)
      const size = i < 8 ? .012 + r() * .01 : .003 + r() * .007
      one.scale.set(size, size * (.4 + r() * .5), 1)
      one.updateMatrix()
      fallen.setMatrixAt(i, one.matrix)
    }
    fallen.receiveShadow = true
    g.add(fallen)
  }
}
