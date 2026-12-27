import * as T from 'three'
import { rod, wire, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

// Old newspaper cut into squares and spiked on a nail, for a wash room with no roll. Metres. The origin is where the
// nail enters the wall, the wall is the plane z = 0 and the sheets hang down it facing +Z. The print is invented
// marks, not words.

let paper: T.MeshStandardMaterial | undefined, grime: T.MeshBasicMaterial | undefined, rust: T.Material | undefined

// A page of small upright columns, two headlines, a coarse screened picture and the brown marks of damp.
function print() {
  return paper ??= new T.MeshStandardMaterial({ roughness: .95, vertexColors: true, side: T.DoubleSide, map: canvasMap(512, 512, c => {
    const r = random(1989)
    c.fillStyle = '#d2cab2'
    c.fillRect(0, 0, 512, 512)
    // A character is a few strokes in a square: enough to read as print without saying anything.
    const glyph = (x: number, y: number, size: number, ink: string) => {
      c.fillStyle = ink
      const stroke = Math.max(1, size / 8)
      for (let k = 0; k < (size > 12 ? 9 : 5); k++) {
        const across = k % 2 === 0, long = size * (.35 + r() * .65)
        c.fillRect(x + r() * (size - (across ? long : stroke)), y + r() * (size - (across ? stroke : long)), across ? long : stroke, across ? stroke : long)
      }
    }
    for (let x = 4; x < 508; x += 10) for (let y = 4; y < 506; y += 8) if (r() > .07) glyph(x, y, 7, '#5a5446')
    // Rules between the stories, on the paper left clear for them.
    for (const y of [164, 342]) {
      c.fillStyle = '#d2cab2'; c.fillRect(0, y - 4, 512, 9)
      c.fillStyle = '#39342a'; c.fillRect(0, y, 512, 2)
    }
    for (const [x0, y0, many, size, ink] of [[20, 24, 9, 34, '#1f1c17'], [236, 236, 8, 30, '#8a3428'], [44, 384, 6, 24, '#1f1c17']] as const) {
      c.fillStyle = '#d2cab2'; c.fillRect(x0 - 6, y0 - 6, many * (size + 4) + 8, size + 12)
      for (let k = 0; k < many; k++) glyph(x0 + k * (size + 4), y0, size, ink)
    }
    // Two press pictures: people against a street wall, lost in the coarse screen.
    for (const [x0, y0, wide, high] of [[300, 72, 150, 84], [40, 208, 128, 110]]) {
      c.fillStyle = '#d2cab2'; c.fillRect(x0 - 4, y0 - 4, wide + 8, high + 8)
      const heads = [[.24, .36], [.52, .28], [.76, .42]]
      for (let x = 2; x < wide; x += 3) for (let y = 2; y < high; y += 3) {
        const person = heads.some(([hx, hy]) => Math.hypot(x - hx * wide, y - hy * high) < high * .12
          || ((x - hx * wide) / (wide * .11)) ** 2 + ((y - (hy + .5) * high) / (high * .38)) ** 2 < 1)
        const dark = person ? .75 + r() * .25 : .18 + .25 * (y / high) + (Math.floor(x / 17) % 2) * .12 + r() * .1
        c.fillStyle = '#4a453a'
        c.beginPath(); c.arc(x0 + x, y0 + y, .3 + dark * 1.5, 0, 7); c.fill()
      }
    }
    for (let i = 0; i < 14; i++) {
      const x = r() * 512, y = r() * 512, size = 8 + r() * 34
      c.fillStyle = 'rgba(132,96,42,.12)'
      c.strokeStyle = 'rgba(112,76,30,.3)'
      c.lineWidth = 1.5
      c.beginPath(); c.ellipse(x, y, size, size * (.5 + r() * .5), r() * 3, 0, 7); c.fill(); c.stroke()
    }
  }) })
}

// The wall round the nail: the shade under the bunch, and the smears of wet fingers reaching for it.
function smear() {
  return grime ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(128, 160, c => {
    const r = random(311)
    const blot = (x: number, y: number, size: number, alpha: number) => {
      const fall = c.createRadialGradient(x, y, 0, x, y, size)
      fall.addColorStop(0, `rgba(38,30,16,${alpha})`)
      fall.addColorStop(1, 'rgba(38,30,16,0)')
      c.fillStyle = fall
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    blot(66, 86, 52, .34)
    for (let i = 0; i < 60; i++) blot(22 + r() * 84, 36 + r() * 100, 3 + r() * 9, .06 + r() * .1)
  }) })
}

// One sheet of the bunch. 'order' counts from the wall outwards; each lies clear of the one behind.
function sheet(order: number, front: boolean, r: () => number) {
  const wide = .114 + r() * .02, high = .126 + r() * .024, turn = (r() - .5) * .3, skew = (r() - .5) * .012
  const side = r() < .5 ? -1 : 1, ox = r() * .55, oy = r() * .5, tone = .86 + r() * .14
  const geometry = new T.PlaneGeometry(1, 1, 8, 10), at = geometry.attributes.position, uv = geometry.attributes.uv
  const colours: number[] = []
  for (let i = 0; i < at.count; i++) {
    const s = at.getX(i), down = .5 - at.getY(i)
    // Cut with a kitchen knife: no edge runs quite straight.
    const nickX = Math.abs(s) > .49 ? (r() - .5) * .004 : 0, nickY = down > .99 || down < .01 ? (r() - .5) * .004 : 0
    const u = s * wide + nickX
    // Hung from one point, the upper corners fold down and the foot swings out from the wall.
    let y = .012 - down * high - .014 * 4 * s * s * (1 - down) + nickY, x = u + skew * down, curl = 0
    if (front) {
      curl = Math.max(0, (down - .55) / .45) * Math.max(0, (s * side - .1) / .4)
      y += curl * curl * .016
    }
    ;[x, y] = [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)]
    // Depth goes by where the point hangs, not by where it is on its own sheet, so turned sheets do not cross.
    const hung = Math.min(1.1, Math.max(0, (.012 - y) / .15))
    const z = .0022 + order * .0009 + hung * hung * (.002 + order * .0012) + hung * (.0018 * Math.sin(hung * 8) + .0012 * Math.sin(x * 60))
      + curl * curl * .024
    at.setXYZ(i, x, y, z)
    uv.setXY(i, ox + (s + .5) * .42, oy + (1 - down) * .48)
    // Yellowed overall, browner at the foot where the splash reaches.
    const damp = Math.max(0, down - .6)
    colours.push(tone * (1 - damp * .25), tone * (.99 - damp * .4), tone * (.95 - damp * .65))
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, print())
  mesh.receiveShadow = true
  return mesh
}

export function newspaperSquares(seed: number, count = 11) {
  const g = new T.Group(), r = random(seed * 97 + 7)
  const wall = new T.Mesh(new T.PlaneGeometry(.23, .29), smear())
  wall.position.set(0, -.07, .0012)
  g.add(wall)
  for (let i = 0; i < count; i++) g.add(sheet(i, i === count - 1, r))
  // A nail driven at a slant, its head standing just proud of the last sheet.
  const out = .0036 + count * .0009
  rust ??= aged('#5a3e2c')
  wire(g, [[0, -.003, 0], [0, 0, out * .6], [0, .002, out]], .0016, rust)
  rod(g, [0, .0019, out - .0006], [0, .0023, out + .0012], .0045, rust, 10)
  return g
}
