// Where the acupuncturist's home meets itself: the skirting, and the dirt that lies where it would on a floor and
// ceiling whose pictures only repeat. No photo shows this home: all of it is a provisional analogue.
import * as T from 'three'
import { skirting } from '../../../../components/architecture/skirting'
import { grime, printed } from '../../../../components/household/acupuncture-things'
import { canvasMap } from '../../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

type Rect = { west: number, east: number, north: number, south: number }

// A trowelled cement skirting, painted a dark brown-red, knocked through to the grey and furred with dust.
function paint() {
  const finish = printed('acu-skirting', 1024, 128, (c, r) => {
    c.fillStyle = '#4b2d22'; c.fillRect(0, 0, 1024, 128)
    grime(c, r, 1024, 128, 1.4)
    for (let i = 0; i < 90; i++) {
      const x = r() * 1024, y = i % 3 ? 4 + r() * 24 : 30 + r() * 80, s = 2 + r() ** 3 * 14
      c.fillStyle = i % 4 ? '#77705f' : '#9a907a'
      c.beginPath()
      for (let k = 0; k < 7; k++) c.lineTo(x + Math.cos(k * .9) * s * (.5 + r()), y + Math.sin(k * .9) * s * (.3 + r() * .5))
      c.fill()
    }
    // The broom leaves a grey line of dust and hair along the foot.
    const foot = c.createLinearGradient(0, 128, 0, 80)
    foot.addColorStop(0, 'rgba(112,100,78,.85)'); foot.addColorStop(1, 'rgba(112,100,78,0)')
    c.fillStyle = foot; c.fillRect(0, 80, 1024, 48)
  }, .5)
  // The extrusion's UVs are in metres: the picture covers 1 m along and 12.5 cm up.
  finish.map!.repeat.set(1, 8)
  return finish
}

// One run of skirting along the foot of a wall face, from a to b, 'inward' pointing into the room. 'juts' carries
// it on past b round an outside corner.
export function homeSkirting(g: T.Object3D, [a, b]: [number[], number[]], [ix, iz]: [number, number], juts = false) {
  const length = Math.hypot(b[0] - a[0], b[2] - a[2]), more = juts ? .02 : 0
  const dx = (b[0] - a[0]) / length, dz = (b[2] - a[2]) / length, mid = (length + more) / 2
  const run = skirting(length + more, paint(), Math.round(Math.abs(a[0] * 31 + a[2] * 17) * 10) + 1, .095, .16)
  run.position.set(a[0] + dx * mid, a[1], a[2] + dz * mid)
  run.rotation.y = Math.atan2(ix, iz)
  run.receiveShadow = true
  g.add(run)
}

// A clear sheet laid just off a surface, painted in the building's metres: x east, z south.
function stain(g: T.Object3D, room: Rect, y: number, up: boolean, roughness: number,
  draw: (c: CanvasRenderingContext2D, r: () => number) => void, seed: number) {
  const wide = room.east - room.west, deep = room.south - room.north, scale = 200
  const map = canvasMap(Math.round(wide * scale), Math.round(deep * scale), c => {
    c.scale(scale, scale)
    // Seen from below the sheet is turned over, so its picture is too.
    if (!up) { c.translate(0, deep); c.scale(1, -1) }
    c.translate(-room.west, -room.north)
    draw(c, random(seed))
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const mesh = new T.Mesh(new T.PlaneGeometry(wide, deep).rotateX(up ? -Math.PI / 2 : Math.PI / 2),
    new T.MeshStandardMaterial({ map, roughness, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }))
  mesh.position.set((room.west + room.east) / 2, y + (up ? .0006 : -.0006), (room.north + room.south) / 2)
  mesh.receiveShadow = true
  g.add(mesh)
}

function blot(c: CanvasRenderingContext2D, x: number, z: number, radius: number, ink: string, alpha: number) {
  const fade = c.createRadialGradient(x, z, 0, x, z, radius)
  fade.addColorStop(0, `rgba(${ink},${alpha})`); fade.addColorStop(1, `rgba(${ink},0)`)
  c.fillStyle = fade
  c.fillRect(x - radius, z - radius, radius * 2, radius * 2)
}

// Dark gathering along the four walls, deepest in the corners, broken up so no edge runs ruled.
function edges(c: CanvasRenderingContext2D, r: () => number, room: Rect, ink: string, alpha: number, reach: number) {
  for (const [ax, az, bx, bz] of [[room.west, room.north, room.east, room.north], [room.east, room.north, room.east, room.south],
    [room.east, room.south, room.west, room.south], [room.west, room.south, room.west, room.north]]) {
    const long = Math.hypot(bx - ax, bz - az)
    for (let s = 0; s < long; s += .045)
      blot(c, ax + (bx - ax) * s / long, az + (bz - az) * s / long, reach * (.45 + r() * .9), ink, alpha * (.4 + r() * .6))
  }
  for (const [x, z] of [[room.west, room.north], [room.east, room.north], [room.east, room.south], [room.west, room.south]])
    blot(c, x, z, reach * 3.5, ink, alpha)
}

// The washroom stands in the home's south-east corner from 'wc' on: dirt gathers at its two walls, and none of the
// home's sheet may lie inside it, over its own floor and ceiling.
type Jut = { west: number, north: number }
function washroom(c: CanvasRenderingContext2D, r: () => number, home: Rect, wc: Jut, ink: string, alpha: number, reach: number) {
  for (let z = wc.north; z < home.south; z += .045) blot(c, wc.west, z, reach * (.45 + r() * .9), ink, alpha * (.4 + r() * .6))
  for (let x = wc.west; x < home.east; x += .045) blot(c, x, wc.north, reach * (.45 + r() * .9), ink, alpha * (.4 + r() * .6))
  c.clearRect(wc.west, wc.north, home.east - wc.west, home.south - wc.north)
}

export function floorWear(g: T.Object3D, y: number, home: Rect, wc: Jut, corner: Rect, door: { from: number, to: number }) {
  stain(g, home, y, true, .8, (c, r) => {
    edges(c, r, home, '42,32,20', .42, .11)
    // The way walked from the door to the table, and on to the stove, the bunks and the desk by the window.
    const { west: w, east: e, north: n } = home, hall = [e, (door.from + door.to) / 2], table = [w + 1.72, n + 2.05]
    for (const [from, to] of [[hall, table], [table, [e - .7, n + 1.75]], [table, [w + 1.15, n + 3.7]], [[w + 1.15, n + 3.7], [w + 1.45, n + 4.55]]]) {
      const long = Math.hypot(to[0] - from[0], to[1] - from[1])
      for (let s = 0; s < long; s += .05) {
        const x = from[0] + (to[0] - from[0]) * s / long + (r() - .5) * .16, z = from[1] + (to[1] - from[1]) * s / long + (r() - .5) * .16
        blot(c, x, z, .2 + r() * .1, '128,112,86', .055)
        for (let k = 0; k < 3; k++) {
          c.fillStyle = `rgba(52,40,24,${.14 + r() * .22})`
          c.fillRect(x + (r() - .5) * .4, z + (r() - .5) * .4, .004 + r() * .012, .003 + r() * .007)
        }
      }
    }
    // Carried in on shoes at the door; oil spat from the wok; water from under the refrigerator; stool feet.
    blot(c, e - .12, hall[1], .5, '48,36,22', .34)
    for (let i = 0; i < 170; i++) {
      const a = r() * 7, far = r() * r() * .65
      c.fillStyle = `rgba(62,40,14,${.15 + r() * .35})`
      c.beginPath(); c.arc(e - .5 + Math.cos(a) * far, n + 1.75 + Math.sin(a) * far, .002 + r() * r() * .012, 0, 7); c.fill()
    }
    blot(c, e - .55, n + 1.75, .45, '70,48,18', .24)
    blot(c, w + .55, n + .98, .42, '104,60,30', .34)
    for (let i = 0; i < 26; i++) {
      const x = table[0] + (r() - .5) * .9, z = table[1] + (r() - .5) * 1.3
      c.strokeStyle = `rgba(196,184,156,${.14 + r() * .2})`; c.lineWidth = .002 + r() * .002
      c.beginPath(); c.moveTo(x, z); c.lineTo(x + (r() - .5) * .14, z + (r() - .5) * .1); c.stroke()
    }
    washroom(c, r, home, wc, '42,32,20', .42, .11)
  }, 61)
  // The corner is a store: swept less, and dusted with what the herbs shed.
  stain(g, corner, y, true, .92, (c, r) => {
    edges(c, r, corner, '58,44,22', .55, .15)
    for (let i = 0; i < 40; i++) blot(c, corner.west + r() * (corner.east - corner.west), corner.north + r() * (corner.south - corner.north), .05 + r() * .16, '128,104,58', .14)
  }, 67)
}

export function ceilingWear(g: T.Object3D, y: number, home: Rect, wc: Jut, corner: Rect) {
  stain(g, home, y, false, .95, (c, r) => {
    edges(c, r, home, '64,50,30', .34, .14)
    // Smoke from the wok rises and spreads over the stove; a warm film over the table where the lamp's heat carries dust.
    for (let i = 0; i < 40; i++) blot(c, home.east - .35 - r() * r() * .9, home.north + 1.75 + (r() - .5) * 1.1, .1 + r() * .25, '48,32,14', .11)
    blot(c, home.west + 1.3, home.north + 2.35, .5, '74,56,30', .22)
    washroom(c, r, home, wc, '64,50,30', .34, .14)
  }, 83)
  stain(g, corner, y, false, .95, (c, r) => edges(c, r, corner, '54,46,28', .42, .18), 89)
}
