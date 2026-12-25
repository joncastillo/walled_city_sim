// The floor and ceiling of the 1 / F passage: worn 100 mm cement tiles, and a distempered concrete soffit that still
// shows its form boards. No photo shows this passage, so both are inferred from other stairs of the city (P38, U15).
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// The passage's inner faces, its floor and ceiling heights, and where its doors and window are.
export type Passage = {
  west: number, east: number, north: number, south: number, floor: number, ceiling: number,
  // Along x on the north and south walls, along z on the west and east.
  stairDoor: { from: number, to: number }, frontDoor: { from: number, to: number },
  sideDoor: { from: number, to: number }, window: { from: number, to: number },
}
export type Add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => T.Mesh

type Pen = CanvasRenderingContext2D
type Random = () => number

// A tide line: a round that swells and pinches smoothly, with a fine tremble.
function tideLine(r: Random, x: number, y: number, far: number, squash = .75) {
  const a = r() * 7, b = r() * 7, c = r() * 7
  return Array.from({ length: 64 }, (_, i): [number, number] => {
    const t = i / 64 * Math.PI * 2
    const reach = far * (1 + .2 * Math.sin(2 * t + a) + .13 * Math.sin(3 * t + b) + .06 * Math.sin(7 * t + c) + (r() - .5) * .05)
    return [x + Math.cos(t) * reach, y + Math.sin(t) * reach * squash]
  })
}
// A ragged round, for chips and patches. The same points serve the colour and the relief.
function ragged(r: Random, x: number, y: number, far: number, squash = .75) {
  return Array.from({ length: 18 }, (_, i): [number, number] => {
    const a = i / 18 * Math.PI * 2, reach = far * (.6 + r() * .65)
    return [x + Math.cos(a) * reach, y + Math.sin(a) * reach * squash]
  })
}
function fill(c: Pen, points: [number, number][], style: string, dx = 0, dy = 0) {
  c.fillStyle = style
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x + dx, y + dy)
  c.fill()
}
function soft(c: Pen, x: number, y: number, far: number, colour: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, far)
  g.addColorStop(0, `rgba(${colour},${alpha})`)
  g.addColorStop(1, `rgba(${colour},0)`)
  c.fillStyle = g
  c.fillRect(x - far, y - far, far * 2, far * 2)
}
// Draws the colour, relief and gloss pictures together, so a chip is the same chip in all three.
function pictures(w: number, h: number, draw: (colour: Pen, height: Pen, rough: Pen) => void) {
  let height!: T.CanvasTexture, rough!: T.CanvasTexture
  // Nested, so all three are painted before any of them is shrunk for a phone.
  const map = canvasMap(w, h, colour => {
    height = canvasMap(w, h, up => { rough = canvasMap(w, h, gloss => draw(colour, up, gloss)) })
  })
  height.colorSpace = rough.colorSpace = T.NoColorSpace
  return { map, bumpMap: height, roughnessMap: rough }
}

// Pixels per metre of floor; a tile is 100 mm.
const PX = 600, TILE = 60

function floorPictures(at: Passage) {
  const w = Math.round((at.east - at.west) * PX), h = Math.round((at.south - at.north) * PX)
  const X = (x: number) => (x - at.west) * PX, Z = (z: number) => (z - at.north) * PX
  const made = pictures(w, h, (c, up, gloss) => {
    const r = random(4127)
    c.fillStyle = '#352e24'; c.fillRect(0, 0, w, h)
    up.fillStyle = '#404040'; up.fillRect(0, 0, w, h)
    gloss.fillStyle = 'rgb(200,200,200)'; gloss.fillRect(0, 0, w, h)
    for (let i = 0; i * TILE < w; i++) for (let j = 0; j * TILE < h; j++) {
      const x = i * TILE + (r() - .5) * 2.4, y = j * TILE + (r() - .5) * 2.4, size = TILE - 3
      const lost = r() < .012, odd = r() < .03, k = .84 + r() * .26
      const base = lost ? [92, 88, 78] : odd ? [104, 100, 82] : (i + j) % 2 ? [134, 124, 101] : [114, 72, 56]
      c.fillStyle = `rgb(${base[0] * k},${base[1] * k},${base[2] * k})`
      c.fillRect(x + 1.5, y + 1.5, size, size)
      // Cement tiles wear through their colour in soft clouds and show their grit.
      for (let n = 0; n < 4; n++) soft(c, x + 8 + r() * 44, y + 8 + r() * 44, 6 + r() * 14, r() < .5 ? '196,184,156' : '40,28,18', .1 + r() * .14)
      for (let n = 0; n < 70; n++) {
        c.fillStyle = r() < .4 ? `rgba(214,203,176,${r() * .35})` : `rgba(26,18,10,${r() * .45})`
        c.fillRect(x + 2 + r() * (size - 3), y + 2 + r() * (size - 3), 1 + r() * 2, 1 + r() * 2)
      }
      if (lost) {
        // The tile is gone and the bed was smeared over, lower than its neighbours.
        up.fillStyle = '#686868'; up.fillRect(x + 1.5, y + 1.5, size, size)
        gloss.fillStyle = 'rgb(240,240,240)'; gloss.fillRect(x, y, TILE, TILE)
        continue
      }
      // A rounded arris: the face stands above the joint, some tiles a little proud or tipped.
      const stand = 165 + r() * 40
      up.fillStyle = `rgb(${stand * .75},${stand * .75},${stand * .75})`; up.fillRect(x + 1.5, y + 1.5, size, size)
      up.fillStyle = `rgb(${stand},${stand},${stand})`; up.fillRect(x + 4, y + 4, size - 5, size - 5)
      if (r() < .09) {
        const chip = ragged(r, x + (r() < .5 ? 3 : size), y + (r() < .5 ? 3 : size), 5 + r() * 12)
        fill(c, chip, '#645845'); fill(up, chip, '#5a5a5a'); fill(gloss, chip, 'rgb(240,240,240)')
      }
      if (r() < .075) {
        const points = [[x + r() * size, y], [x + 12 + r() * 36, y + 20 + r() * 20], [x + r() * size, y + size]]
        for (const [pen, style] of [[c, 'rgba(20,13,8,.55)'], [up, '#6a6a6a']] as const) {
          pen.strokeStyle = style; pen.lineWidth = 1.1
          pen.beginPath()
          for (const [px, py] of points) pen.lineTo(px, py)
          pen.stroke()
        }
      }
    }
    // One broad repair in grey cement where a pipe was once dug up, over the joints.
    const mend = ragged(r, X(at.west + .78), Z(at.north + .34), 112, .6)
    fill(c, mend, 'rgba(14,10,6,.6)', 3, 4); fill(c, mend, '#716c60'); fill(up, mend, '#c4c4c4'); fill(gloss, mend, 'rgb(232,232,232)')
    for (let i = 0; i < 700; i++) {
      c.fillStyle = r() < .5 ? 'rgba(40,36,28,.4)' : 'rgba(160,154,138,.35)'
      c.fillRect(X(at.west + .78) + (r() - .5) * 160, Z(at.north + .34) + (r() - .5) * 90, 2, 2)
    }

    // Feet run from the stair door to each home: the colour is rubbed pale and the face polished.
    const mid = (door: { from: number, to: number }) => (door.from + door.to) / 2
    const hub: [number, number] = [X(mid(at.stairDoor) - .35), Z(mid(at.sideDoor))]
    const ways: [number, number][] = [[X(mid(at.stairDoor)), 0], [X(at.west), Z(mid(at.sideDoor))], [X(mid(at.frontDoor)), h]]
    for (const [tx, ty] of ways) for (let i = 0; i < 260; i++) {
      const t = i / 260, x = hub[0] + (tx - hub[0]) * t + (r() - .5) * 150, y = hub[1] + (ty - hub[1]) * t + (r() - .5) * 130
      soft(c, x, y, 26 + r() * 30, '176,164,138', .035)
      soft(gloss, x, y, 34 + r() * 30, '105,105,105', .08)
      if (i % 2) continue
      c.strokeStyle = r() < .6 ? `rgba(205,194,168,${r() * .28})` : `rgba(22,16,10,${r() * .4})`
      c.lineWidth = .6 + r() * 1.6
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (tx - hub[0]) * .04 + (r() - .5) * 18, y + (ty - hub[1]) * .04 + (r() - .5) * 18)
      c.stroke()
    }
    // Black dirt banked along the foot of each wall, thinned where the doors sweep it.
    const open = (x: number, y: number) =>
      (y < 80 && x > X(at.stairDoor.from) && x < X(at.stairDoor.to)) || (y > h - 80 && x > X(at.frontDoor.from) && x < X(at.frontDoor.to)) ||
      (x < 80 && y > Z(at.sideDoor.from) && y < Z(at.sideDoor.to))
    for (let i = 0; i < 4200; i++) {
      const side = Math.floor(r() * 10), t = r(), off = r() ** 2.6 * 75
      const [x, y] = side < 4 ? [t * w, off] : side < 8 ? [t * w, h - off] : side < 9 ? [off, t * h] : [w - off, t * h]
      if (open(x, y) && r() < .85) continue
      soft(c, x, y, 5 + r() * r() * 24, '24,17,9', .18 + r() * .3)
      soft(gloss, x, y, 14, '240,240,240', .25)
    }
    for (const x of [0, w]) for (const y of [0, h]) soft(c, x, y, 230, '18,12,6', .8)
    // Rain blown in at the window, and what has been carried in from the stair.
    const wet = [X(at.east) - 110, Z(mid(at.window))] as const
    for (let i = 0; i < 14; i++) {
      const x = wet[0] + (r() - .35) * 180, y = wet[1] + (r() - .5) * 260, far = 22 + r() * 70
      soft(c, x, y, far, '26,22,14', .28)
      soft(gloss, x, y, far, '35,35,35', .42)
    }
    for (let i = 0; i < 46; i++) {
      const x = r() * w, y = r() * h, far = 40 + r() * r() * 160
      soft(c, x, y, far, '46,34,16', .12 + r() * .24)
    }
    // Spilt tea and oil with a dried rim, spat gum and cigarette burns.
    for (let i = 0; i < 9; i++) {
      const spill = ragged(r, r() * w, r() * h, 10 + r() * 34)
      fill(c, spill, 'rgba(34,22,8,.2)')
      c.strokeStyle = 'rgba(34,22,8,.3)'; c.lineWidth = 1.5; c.stroke()
    }
    for (let i = 0; i < 34; i++) fill(c, ragged(r, r() * w, r() * h, 3 + r() * 6), r() < .65 ? 'rgba(18,16,12,.75)' : 'rgba(176,166,144,.65)')
  })
  return new T.MeshStandardMaterial({ ...made, color: '#b0a797', bumpScale: 1.4, roughness: .92 })
}

// Places where the distemper has let go, as [along x, across from the south wall, radius] in metres.
const lifted = [[.42, .55, .15], [1.02, 1.16, .09], [2.05, .34, .12], [2.78, 1.04, .19], [3.14, .3, .08], [1.55, .82, .05]]
const CP = 500

function ceilingPictures(at: Passage) {
  const wide = at.east - at.west, deep = at.south - at.north
  const w = Math.round(wide * CP), h = Math.round(deep * CP), edges: [number, number][][] = []
  // Canvas top is the south wall: the sheet faces down.
  const made = pictures(w, h, (c, up, gloss) => {
    const r = random(5209)
    c.fillStyle = '#b4ad98'; c.fillRect(0, 0, w, h)
    up.fillStyle = '#808080'; up.fillRect(0, 0, w, h)
    gloss.fillStyle = 'rgb(236,236,236)'; gloss.fillRect(0, 0, w, h)
    // Form boards, 150 mm, each cast a shade apart with a fin of grout between them and butt joints along each.
    for (let y = 0; y < h; y += 75) {
      const tone = r()
      c.fillStyle = tone < .5 ? `rgba(70,60,40,${tone * .2})` : `rgba(235,230,210,${(tone - .5) * .22})`
      c.fillRect(0, y, w, 75)
      for (const [pen, style, dy, high] of [[c, 'rgba(48,40,26,.38)', 0, 2], [c, 'rgba(232,226,204,.3)', 2, 1.5], [up, '#b4b4b4', 0, 3]] as const) {
        pen.fillStyle = style
        for (let x = 0; x < w; x += 24) pen.fillRect(x, y + dy + (r() - .5) * 1.6, 25, high)
      }
      const butt = r() * w
      c.fillStyle = 'rgba(48,40,26,.35)'; c.fillRect(butt, y, 2, 75)
      for (let i = 0; i < 9; i++) {
        c.strokeStyle = `rgba(80,68,46,${.05 + r() * .12})`; c.lineWidth = 1
        const gy = y + 6 + r() * 63, gx = r() * w
        c.beginPath(); c.moveTo(gx, gy); c.bezierCurveTo(gx + 90, gy - 5, gx + 180, gy + 6, gx + 280 + r() * 200, gy); c.stroke()
      }
    }
    for (let i = 0; i < 9000; i++) {
      const x = r() * w, y = r() * h, dark = r() < .65
      c.fillStyle = dark ? `rgba(46,38,24,${r() * .4})` : `rgba(240,236,218,${r() * .35})`
      c.fillRect(x, y, 1 + r() * 2, 1 + r() * 2)
      if (i % 3 === 0) { up.fillStyle = dark ? '#6a6a6a' : '#989898'; up.fillRect(x, y, 2, 2) }
    }
    // Old leaks: a yellow field inside a brown tide line, one within another.
    for (const [x, y, far] of [[w * .86, h * .6, 150], [w * .3, h * .22, 95], [w * .56, h * .76, 60]]) {
      for (const share of [1, .72, .4]) {
        const tide = tideLine(r, x + (r() - .5) * 30, y + (r() - .5) * 20, far * share)
        fill(c, tide, 'rgba(128,92,36,.13)')
        c.strokeStyle = 'rgba(96,62,22,.27)'; c.lineWidth = 2 + r() * 2; c.closePath(); c.stroke()
      }
    }
    // Rust bleeding through where the bars have little cover.
    for (const x of [.6, .8, 2.4, 2.6]) {
      const y = r() * h * .6
      // A faint halo, and along the line of the bar the scale that has burst through in crumbs.
      for (let k = 0; k < 40; k++) soft(c, x * CP + (r() - .5) * 8, y + k * 6, 5 + r() * 9, '132,82,34', .07)
      for (let k = 0; k < 130; k++) {
        const along = r() * 240
        if (Math.sin(along * .07 + x * 5) < -.1) continue
        c.fillStyle = `rgba(${r() < .3 ? '48,24,10' : '122,62,24'},${.3 + r() * .5})`
        c.fillRect(x * CP + (r() - .5) * r() * 10, y + along, 1 + r() * 2.5, 1 + r() * 4)
      }
    }
    // The patches that have shed: bare grey concrete, with the thickness of the coat standing round it.
    for (const [x, y, far] of lifted) {
      const edge = ragged(r, x * CP, y * CP, far * CP, .7)
      edges.push(edge)
      fill(c, edge, 'rgba(236,230,208,.8)', 2, 3)
      fill(c, edge, 'rgba(36,28,16,.7)', -2, -3)
      fill(c, edge, '#77736a')
      fill(up, edge, '#404040')
      for (let i = 0; i < far * CP * 4; i++) {
        const a = r() * 7, reach = Math.sqrt(r()) * far * CP * .58
        c.fillStyle = r() < .5 ? 'rgba(28,26,20,.45)' : 'rgba(170,164,148,.4)'
        c.fillRect(x * CP + Math.cos(a) * reach, y * CP + Math.sin(a) * reach * .7, 1 + r() * 3, 1 + r() * 3)
      }
    }
    // Hair cracks wandering from patch to patch.
    for (let i = 0; i < 7; i++) {
      let x = r() * w, y = r() * h, a = r() * 7
      c.strokeStyle = 'rgba(40,32,20,.55)'; c.lineWidth = 1.2
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 26; k++) { a += (r() - .5) * 1.1; x += Math.cos(a) * 11; y += Math.sin(a) * 11; c.lineTo(x, y) }
      c.stroke()
    }
    // Smoke gathers in the angle with the walls, over the incense by the meters and toward the stair door.
    for (const [y, way] of [[0, 1], [h, -1]]) {
      const g = c.createLinearGradient(0, y, 0, y + way * 130)
      g.addColorStop(0, 'rgba(46,32,14,.6)'); g.addColorStop(1, 'rgba(46,32,14,0)')
      c.fillStyle = g; c.fillRect(0, Math.min(y, y + way * 130), w, 130)
    }
    for (const x of [0, w]) for (let y = 0; y <= h; y += 90) soft(c, x, y, 140, '40,28,12', .35)
    soft(c, (-2.5 - at.west) * CP, 30, 230, '34,22,8', .7)
    soft(c, ((at.stairDoor.from + at.stairDoor.to) / 2 - at.west) * CP, h, 290, '58,42,18', .4)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = `rgba(22,26,16,${.2 + r() * .5})`
      c.beginPath(); c.arc(w - r() ** 2 * 260, r() < .5 ? r() ** 2 * 190 : h - r() ** 2 * 190, .8 + r() * 2.4, 0, 7); c.fill()
    }
  })
  return { material: new T.MeshStandardMaterial({ ...made, color: '#c8c2b2', bumpScale: 1.6, roughness: 1 }), edges }
}

export function passageSlabs(add: Add, at: Passage) {
  const wide = at.east - at.west, deep = at.south - at.north, x = (at.west + at.east) / 2, z = (at.north + at.south) / 2
  add(new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2), floorPictures(at), x, at.floor + .004, z)
  const { material, edges } = ceilingPictures(at)
  // A little clear of the slab, and above the soot rings the lamps leave.
  add(new T.PlaneGeometry(wide, deep).rotateX(Math.PI / 2), material, x, at.ceiling - .003, z)

  // Flakes still hanging by one edge round the bare patches.
  const r = random(61)
  const paper = new T.MeshStandardMaterial({ color: '#a8a18c', roughness: 1, side: T.DoubleSide })
  for (const edge of edges) for (let i = 0; i < edge.length; i++) {
    if (r() > .42) continue
    const [ax, ay] = edge[i], [bx, by] = edge[(i + 1) % edge.length]
    const a = new T.Vector3(at.west + ax / CP, at.ceiling - .0035, at.south - ay / CP)
    const b = new T.Vector3(at.west + bx / CP, at.ceiling - .0035, at.south - by / CP)
    const inward = new T.Vector3(b.z - a.z, 0, a.x - b.x).normalize().multiplyScalar(.01 + r() * .025)
    // The patch's centre tells which side of the edge the flake curls over.
    const centre = edge.reduce((sum, [px, py]) => sum.add(new T.Vector3(at.west + px / CP, a.y, at.south - py / CP)), new T.Vector3()).divideScalar(edge.length)
    if (inward.dot(centre.sub(a)) < 0) inward.negate()
    const tip = a.clone().lerp(b, .3 + r() * .4).add(inward)
    tip.y -= .005 + r() * .022
    if (tip.x < at.west + .01 || tip.x > at.east - .01 || tip.z < at.north + .01 || tip.z > at.south - .01) continue
    const flake = new T.BufferGeometry().setFromPoints([a, b, tip])
    flake.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, .5, 1], 2))
    flake.computeVertexNormals()
    add(flake, paper, 0, 0, 0)
  }
}
