// The limewash behind the packing table, seen at arm's length: brush drag and pinholes, splashes of syrup, the
// rubbed band where goods are pushed back, tally strokes, and flakes of old wash lifting off the render. P36 shows
// only a pale wall; all of this wear is inferred. It lies just clear of the wall, under the painted words and slip.
import { T, place, random, canvasMap } from './kit'

const WALL = .7
// The stretch dressed: along the wall from z FAR to NEAR, and from the table top up.
const NEAR = -1.2, FAR = -3.25, LOW = .72, HIGH = 1.72
// Lifted flakes [z, y, half width], clear of the painted words, the slip and the cable.
const FLAKES = [[-1.35, 1.14, .034], [-1.5, .85, .018], [-1.63, 1.23, .022], [-1.79, 1.34, .03], [-2.17, 1.23, .018],
  [-2.5, 1.5, .017], [-2.56, 1.17, .044], [-2.71, 1.38, .027], [-2.93, .86, .024], [-3.06, 1.21, .037]] as const

// The broken outline of one flake, about its middle, in metres.
function outline(n: number, size: number) {
  const r = random(910 + n)
  const width = .68 + r() * .68, height = 1.3 - width * .49
  const skew = (r() - .5) * .65, phase = r() * Math.PI * 2
  // Broad fractures with smaller bites along their edges. Keep the points in angular order.
  return Array.from({ length: 32 }, (_, i) => {
    const a = (i + r() * .6) * Math.PI / 16
    const d = size * (.81 + .14 * Math.sin(3 * a + phase) + .1 * Math.cos(5 * a) - .32 * r() ** 4)
    const y = Math.sin(a) * height
    return new T.Vector2((Math.cos(a) * width + skew * y) * d, y * d)
  })
}

function wear(relief: boolean) {
  const W = 2048, H = 1000, px = W / (NEAR - FAR)
  return canvasMap(W, H, c => {
    const r = random(3601)
    // Canvas u runs with +z, towards the street.
    const u = (z: number) => (z - FAR) * px, v = (y: number) => (HIGH - y) / (HIGH - LOW) * H
    c.clearRect(0, 0, W, H)
    if (relief) { c.fillStyle = '#808080'; c.fillRect(0, 0, W, H) }
    const soft = (tone: string, x: number, y: number, rx: number, ry: number) => {
      c.save()
      c.translate(x, y)
      c.scale(rx, ry)
      const fade = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      fade.addColorStop(0, tone)
      fade.addColorStop(1, tone.slice(0, 7) + '00')
      c.fillStyle = fade
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    // Drag of a stiff brush, in short crossing strokes that thin out towards the ends of the stretch.
    for (let i = 0; i < 2600; i++) {
      const x = 80 + r() * (W - 160), y = r() * H, a = (r() - .5) * 1.1 + (i % 3 ? 0 : 1.5), long = 14 + r() * 60
      c.strokeStyle = relief ? (i % 2 ? '#c8c8c838' : '#38383838') : (i % 2 ? '#f4eedc1c' : '#4a40301a')
      c.lineWidth = 1 + r() * 2.5
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + Math.cos(a) * long / 2, y + Math.sin(a) * long / 2 + (r() - .5) * 8, x + Math.cos(a) * long, y + Math.sin(a) * long)
      c.stroke()
    }
    // Grit and pinholes in the wash.
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = relief ? (i % 3 ? '#202020b0' : '#e8e8e8a0') : (i % 3 ? '#2c241870' : '#f6f0e060')
      const s = 1 + r() ** 3 * 3
      c.fillRect(50 + r() * (W - 100), r() * H, s, s)
    }
    // Bare grey render where a flake has lifted and part has dropped away below it.
    FLAKES.forEach(([z, y, size], n) => {
      const grit = random(3900 + n)
      const drift = (grit() - .5) * size
      const loss = size * (.35 + grit() * .72)
      c.save()
      c.beginPath()
      outline(n, size * 1.12).forEach((p, i) => {
        const x = u(z + p.x + drift), at = v(y + p.y - loss)
        if (i) c.lineTo(x, at)
        else c.moveTo(x, at)
      })
      c.closePath()
      c.strokeStyle = relief ? '#aaaaaa' : '#ded2b694'
      c.lineWidth = 2
      c.stroke()
      c.fillStyle = relief ? '#484848' : '#847b69ed'
      c.fill()
      c.clip()
      // Sand in the exposed render. Use the same grains for colour and relief.
      for (let i = 0; i < size * size * 900000; i++) {
        const x = u(z + drift + (grit() - .5) * size * 3)
        const at = v(y - loss + (grit() - .5) * size * 2.4)
        const s = .6 + grit() ** 2 * 2.6
        c.fillStyle = relief ? (i % 3 ? '#242424bc' : '#969696b0') : (i % 3 ? '#473e3280' : '#e8dfbc94')
        c.fillRect(x, at, s, s * .7)
      }
      if (!relief) soft('#281d12cd', u(z), v(y - size * .31), size * px * 1.34, size * px * 1.1)
      c.restore()
    })
    // Hairline cracks running out of the flakes.
    for (const [z, y, size] of FLAKES) for (let k = 0; k < 2; k++) {
      let x = u(z + (k ? size : -size)), at = v(y)
      c.strokeStyle = relief ? '#303030' : '#3a32246c'
      c.lineWidth = 1.2
      c.beginPath()
      c.moveTo(x, at)
      for (let i = 0; i < 7; i++) c.lineTo(x += (k ? 1 : -1) * r() * 16, at += (r() - .4) * 22)
      c.stroke()
    }
    if (relief) return
    // Shoulders of sacks and boxes have rubbed a greasy band just over the table.
    for (let i = 0; i < 180; i++) soft('#3c2a1430', 100 + r() * (W - 200), v(.75 + r() ** 2 * .17), 20 + r() * 80, 8 + r() * 34)
    // Syrup flicked off the fruit: spots, the bigger ones with a short run.
    for (const [z, y] of [[-1.55, .85], [-2.36, .84], [-2.74, .9]]) for (let i = 0; i < 46; i++) {
      const x = u(z + (r() - .5) * .34), at = v(y + (r() - .4) * r() * .26), s = 1 + r() ** 4 * 8
      c.fillStyle = r() < .5 ? '#5a1e0aa0' : '#7a401488'
      c.beginPath()
      c.ellipse(x, at, s * .8, s, 0, 0, 7)
      c.fill()
      if (s > 4) c.fillRect(x - 1, at, 2, s * (2 + r() * 5))
    }
    // Counts of bags kept in pencil, five strokes to a character.
    c.strokeStyle = '#3a363090'
    c.lineWidth = 2
    for (let i = 0; i < 7; i++) {
      const x = u(-1.99) + i % 4 * 34, at = v(1.2) + Math.floor(i / 4) * 40
      const strokes = [[2, 2, 24, 1], [13, 2, 13, 27], [13, 14, 23, 14], [5, 13, 5, 27], [0, 28, 27, 27]]
      for (const [a, b, d, e] of strokes.slice(0, i === 6 ? 3 : 5)) { c.beginPath(); c.moveTo(x + a, at + b); c.lineTo(x + d, at + e + r() * 2); c.stroke() }
    }
    // Yellowed stubs of tape and torn paper where earlier slips hung.
    for (const [z, y] of [[-1.93, 1.36], [-2.04, 1.37], [-2.63, 1.55]]) {
      c.save()
      c.translate(u(z), v(y))
      c.rotate((r() - .5) * .5)
      c.fillStyle = '#9a7c3c80'
      c.fillRect(-20, -9, 40, 18)
      c.fillStyle = '#d8d0b4b0'
      c.fillRect(-12, 3, 17 + r() * 9, 8)
      c.restore()
    }
  })
}

export function tableWall(g: T.Object3D) {
  const bumpMap = wear(true)
  bumpMap.colorSpace = T.NoColorSpace
  const skin = new T.Mesh(new T.PlaneGeometry(NEAR - FAR, HIGH - LOW), new T.MeshStandardMaterial({ map: wear(false), bumpMap, bumpScale: 2,
    roughness: .92, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }))
  skin.raycast = () => {}
  place(g, skin, WALL - .0008, (LOW + HIGH) / 2, (NEAR + FAR) / 2, -Math.PI / 2)

  const grain = canvasMap(128, 128, c => {
    const r = random(3607)
    c.fillStyle = '#b4af9e'
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = i % 2 ? '#e8e2d060' : '#6a624c50'
      c.fillRect(r() * 128, r() * 128, 1 + r() * 3, 1 + r() * 2)
    }
  })
  // The flake's picture is laid in metres, so eight turns of it make one every 12.5 cm.
  grain.repeat.set(8, 8)
  const lime = new T.MeshStandardMaterial({ map: grain, bumpMap: grain, bumpScale: .8, roughness: .9 })
  FLAKES.forEach(([z, y, size], n) => {
    const shape = new T.ExtrudeGeometry(new T.Shape(outline(n, size)), { depth: .0011, bevelEnabled: false })
    shape.rotateY(-Math.PI / 2)
    // Stuck along the top, the foot curling out from the wall.
    const at = shape.attributes.position, uv = shape.attributes.uv
    const lean = (n % 3 - 1) * .27, lift = .06 + (n % 4) * .036
    for (let i = 0; i < at.count; i++) {
      const down = Math.max(0, .22 + (at.getZ(i) * lean - at.getY(i)) / size)
      at.setX(i, at.getX(i) - size * lift * down ** 2)
      uv.setXY(i, uv.getX(i) + z, uv.getY(i) + y)
    }
    shape.computeVertexNormals()
    place(g, new T.Mesh(shape, lime), WALL - .0012, y, z)
  })
}
