import { random } from '../../../../engine/objects'

// Paints a flat roof's finish as seen from above. All drawing is in metres of the roof plan.
export type ScreedPlan = {
  // The plan's bounds as [west, east, north, south].
  bounds: [number, number, number, number]
  // Feet of walls as [x0, z0, x1, z1]: dirt, damp and moss gather there.
  walls: [number, number, number, number][]
  // The outlet the rain runs to, as [x, z].
  outlet: [number, number]
}
export type ScreedMaps = { colour: HTMLCanvasElement, height: HTMLCanvasElement, rough: HTMLCanvasElement }
// A strip of tarred cloth laid over a bay joint: its two ragged edges as [x, z], point for point.
export type Strip = { left: [number, number][], right: [number, number][] }

const scale = 280

export function paintScreed({ bounds: [west, east, north, south], walls, outlet }: ScreedPlan, seed: number): ScreedMaps & { strips: Strip[] } {
  const r = random(seed), wide = east - west, deep = south - north
  const sheet = (fill: string) => {
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(wide * scale)
    canvas.height = Math.round(deep * scale)
    const c = canvas.getContext('2d')!
    c.fillStyle = fill
    c.fillRect(0, 0, canvas.width, canvas.height)
    c.setTransform(scale, 0, 0, scale, -west * scale, -north * scale)
    c.lineCap = c.lineJoin = 'round'
    return c
  }
  const colour = sheet('#8c8270'), height = sheet('#808080'), rough = sheet('#e6e6e6')
  const anywhere = () => [west + r() * wide, north + r() * deep] as [number, number]
  const blot = (c: CanvasRenderingContext2D, x: number, z: number, size: number, rgb: string, alpha: number) => {
    const fade = c.createRadialGradient(x, z, 0, x, z, size)
    fade.addColorStop(0, `rgba(${rgb},${alpha})`)
    fade.addColorStop(1, `rgba(${rgb},0)`)
    c.fillStyle = fade
    c.fillRect(x - size, z - size, size * 2, size * 2)
  }
  // Broad unevenness of a hand-laid screed, then sand grain and pits.
  for (let i = 0; i < 700; i++) {
    const [x, z] = anywhere(), dark = i % 2 === 0
    blot(colour, x, z, .12 + r() ** 2 * .8, dark ? '62,52,36' : '176,164,138', .1 + r() * .17)
    blot(height, x, z, .08 + r() * .25, dark ? '40,40,40' : '210,210,210', .15)
  }
  for (let i = 0; i < wide * deep * 500; i++) {
    const [x, z] = anywhere(), size = .002 + r() ** 5 * .009, pit = r() < .6
    colour.fillStyle = pit ? 'rgba(44,38,28,.4)' : 'rgba(182,172,150,.24)'
    colour.beginPath()
    colour.arc(x, z, size, 0, Math.PI * 2)
    colour.fill()
    height.fillStyle = pit ? '#565656' : '#aaaaaa'
    height.fillRect(x, z, size * 2, size * 2)
  }
  // Strokes left by the broom that swept the wet screed, lying in bands.
  for (let i = 0; i < wide * deep * 260; i++) {
    const [x, z] = anywhere(), turn = .55 + Math.sin(x * 1.3) * .3 + Math.sin(z * .9) * .25, long = .06 + r() * .16
    colour.strokeStyle = height.strokeStyle = i % 2 ? 'rgba(52,44,32,.17)' : 'rgba(190,181,160,.13)'
    colour.lineWidth = height.lineWidth = .003 + r() * .006
    for (const c of [colour, height]) {
      c.beginPath()
      c.moveTo(x, z)
      c.lineTo(x + Math.cos(turn) * long, z + Math.sin(turn) * long)
      c.stroke()
    }
  }
  // A ragged closed outline round (x, z).
  const ragged = (c: CanvasRenderingContext2D, x: number, z: number, rx: number, rz: number, k: number) => {
    const edge = random(k)
    c.beginPath()
    const points = Array.from({ length: 34 }, (_, i) => {
      const a = i / 34 * Math.PI * 2, out = .82 + edge() * .24 + .16 * Math.sin(a * 2 + k) + .08 * Math.sin(a * 5 + k)
      return [x + Math.cos(a) * rx * out, z + Math.sin(a) * rz * out]
    })
    c.moveTo(points[0][0], points[0][1])
    for (let i = 1; i <= points.length; i++) {
      const at = points[i % points.length], next = points[(i + 1) % points.length]
      c.quadraticCurveTo(at[0], at[1], (at[0] + next[0]) / 2, (at[1] + next[1]) / 2)
    }
    c.closePath()
    c.fill()
  }
  // Later cement repairs, then patches of roofing tar.
  for (let i = 0; i < 6; i++) {
    const [x, z] = anywhere(), rx = .14 + r() * .4, rz = .1 + r() * .3, k = 100 + i
    colour.fillStyle = 'rgba(52,44,30,.3)'
    ragged(colour, x, z, rx + .014, rz + .014, k)
    colour.fillStyle = i % 2 ? 'rgba(150,140,118,.46)' : 'rgba(96,86,68,.42)'
    ragged(colour, x, z, rx, rz, k)
    height.fillStyle = '#9a9a9a'
    ragged(height, x, z, rx, rz, k)
  }
  for (let i = 0; i < 7; i++) {
    const [x, z] = anywhere(), rx = .08 + r() * .3, rz = .05 + r() * .18, k = 200 + i
    // Brushed on in two coats, greyed by the sun and gritty.
    colour.fillStyle = 'rgba(58,51,42,.34)'
    ragged(colour, x, z, rx * 1.18, rz * 1.18, k + 1)
    colour.fillStyle = 'rgba(46,42,36,.62)'
    ragged(colour, x, z, rx, rz, k)
    for (let j = 0; j < 90; j++) {
      const a = r() * Math.PI * 2, out = Math.sqrt(r()) * .9
      colour.fillStyle = j % 3 ? 'rgba(150,139,116,.3)' : 'rgba(24,21,17,.4)'
      colour.fillRect(x + Math.cos(a) * rx * out, z + Math.sin(a) * rz * out, .006 + r() * .012, .005 + r() * .01)
    }
    height.fillStyle = '#a8a8a8'
    ragged(height, x, z, rx, rz, k)
    rough.fillStyle = '#7c7c7c'
    ragged(rough, x, z, rx, rz, k)
  }
  // A crack wanders on from where it starts; most have had tar brushed along them.
  const line = (points: [number, number][], width: number, tone: string, c = colour) => {
    c.strokeStyle = tone
    for (let i = 1; i < points.length; i++) {
      c.lineWidth = width * (.55 + Math.abs(Math.sin(i * 2.7 + points[0][0] * 9)) * .9)
      c.beginPath()
      c.moveTo(...points[i - 1])
      c.lineTo(...points[i])
      c.stroke()
    }
  }
  const wander = (x: number, z: number, heading: number, steps: number): [number, number][] => {
    const points: [number, number][] = [[x, z]]
    for (let i = 0; i < steps; i++) {
      heading += (r() - .5) * 1.1
      x += Math.cos(heading) * .07
      z += Math.sin(heading) * .07
      points.push([x, z])
    }
    return points
  }
  for (let i = 0; i < 16; i++) {
    const [x, z] = anywhere(), path = wander(x, z, r() * Math.PI * 2, 6 + Math.floor(r() * 18))
    if (i % 3 === 0) {
      line(path, .046, 'rgba(62,54,44,.3)')
      line(path, .022, 'rgba(46,41,34,.72)')
      line(path, .006, 'rgba(20,17,13,.6)')
      line(path, .024, '#8a8a8a', rough)
      line(path, .022, '#9c9c9c', height)
    } else {
      line(path, .006, 'rgba(36,33,28,.85)')
      line(path, .008, '#2c2c2c', height)
    }
  }
  // Bay joints sealed with strips of cloth bedded in bitumen, laid in lengths and patched over the years.
  const strips: Strip[] = []
  const strip = (x0: number, z0: number, x1: number, z1: number, half: number) => {
    const long = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / long, uz = (z1 - z0) / long
    const count = Math.ceil(long / .06), phase = r() * 6.3
    const left: [number, number][] = [], right: [number, number][] = []
    for (let i = 0; i <= count; i++) {
      const s = i / count * long, drift = Math.sin(s * 2.1 + phase) * .012
      for (const [edge, side] of [[left, 1], [right, -1]] as const) {
        const off = drift + side * half * (.86 + r() * .28)
        edge.push([x0 + ux * s - uz * off, z0 + uz * s + ux * off])
      }
    }
    strips.push({ left, right })
  }
  for (let x = west + 2.2; x < east - .8; x += 2.3) strip(x, north, x, south, .055)
  strip(west, north + deep * .66, east, north + deep * .66, .062)
  const outline = (c: CanvasRenderingContext2D, { left, right }: Strip) => {
    c.beginPath()
    for (const p of left) c.lineTo(...p)
    for (let i = right.length - 1; i >= 0; i--) c.lineTo(...right[i])
    c.closePath()
  }
  for (const tape of strips) {
    const { left, right } = tape
    // The bitumen that squeezed out past the cloth.
    outline(colour, tape)
    colour.strokeStyle = 'rgba(30,25,19,.55)'
    colour.lineWidth = .03
    colour.stroke()
    colour.fillStyle = '#3b3731'
    colour.fill()
    outline(height, tape)
    height.fillStyle = '#a4a4a4'
    height.fill()
    outline(rough, tape)
    rough.fillStyle = '#969696'
    rough.fill()
    for (let i = 0; i < left.length - 1; i++) {
      const at = (t: number, s: number): [number, number] => {
        const x = left[i][0] + (right[i][0] - left[i][0]) * t, z = left[i][1] + (right[i][1] - left[i][1]) * t
        const nx = left[i + 1][0] + (right[i + 1][0] - left[i + 1][0]) * t, nz = left[i + 1][1] + (right[i + 1][1] - left[i + 1][1]) * t
        return [x + (nx - x) * s, z + (nz - z) * s]
      }
      // Sun-greyed crown, the weave showing through, grit caught in the soft tar and crazing across it.
      const [mx, mz] = at(.5, .5)
      blot(colour, mx, mz, .045, '128,118,100', .12 + r() * .22)
      for (let k = 0; k < 9; k++) {
        const [x, z] = at(r(), r())
        colour.fillStyle = k % 3 ? 'rgba(165,153,128,.45)' : 'rgba(14,12,9,.6)'
        colour.fillRect(x, z, .003 + r() * .006, .003 + r() * .005)
      }
      for (const t of [.2, .4, .6, .8]) line([at(t, 0), at(t, 1)], .0025, 'rgba(150,138,114,.14)', height)
      if (r() < .45) {
        const craze: [number, number][] = [at(.08 + r() * .2, r()), at(.35 + r() * .3, r()), at(.72 + r() * .2, r())]
        line(craze, .0035, 'rgba(12,10,8,.8)')
        line(craze, .005, '#565656', height)
      }
    }
    // Where an edge has let go it shows as a dark slot with dry dust beside it.
    for (let i = 2; i < left.length - 6; i += 9 + Math.floor(r() * 14)) {
      const edge = (r() < .5 ? left : right).slice(i, i + 3 + Math.floor(r() * 3))
      line(edge, .026, 'rgba(180,166,136,.26)')
      line(edge, .009, 'rgba(10,8,6,.85)')
      line(edge, .012, '#383838', height)
    }
  }
  // Newer black dabs where a strip has leaked and been brushed again.
  for (let i = 0; i < 9; i++) {
    const tape = strips[i % strips.length], j = Math.floor(r() * tape.left.length)
    const x = (tape.left[j][0] + tape.right[j][0]) / 2, z = (tape.left[j][1] + tape.right[j][1]) / 2, k = 300 + i
    const rx = .04 + r() * .08, rz = .035 + r() * .06
    colour.fillStyle = 'rgba(21,19,16,.82)'
    ragged(colour, x, z, rx, rz, k)
    rough.fillStyle = '#646464'
    ragged(rough, x, z, rx, rz, k)
    for (let drop = 0; drop < 7; drop++) {
      colour.beginPath()
      colour.arc(x + (r() - .5) * .42, z + (r() - .5) * .42, .003 + r() * .009, 0, Math.PI * 2)
      colour.fill()
    }
  }
  // Rings left where water stands and dries, round the outlet and in two hollows.
  for (const [x, z, size] of [[outlet[0], outlet[1] - .15, .62], [west + wide * .34, north + deep * .55, .5], [west + wide * .76, north + deep * .8, .42]]) {
    blot(colour, x, z, size, '40,40,34', .42)
    blot(rough, x, z, size * .7, '90,90,90', .7)
    for (let ring = 0; ring < 3; ring++) {
      const radius = size * (.55 + ring * .16)
      const edge: [number, number][] = Array.from({ length: 40 }, (_, i) => {
        const a = i / 39 * Math.PI * 2, out = radius * (.9 + .14 * Math.sin(a * 3 + ring) + .05 * r())
        return [x + Math.cos(a) * out, z + Math.sin(a) * out * .8]
      })
      line(edge, .045, `rgba(176,162,130,${.07 - ring * .015})`)
      line(edge, .012, `rgba(176,162,130,${.09 - ring * .02})`)
    }
  }
  // Silt tongues left by rain running to the outlet, thicker and darker the nearer they are to it.
  for (let i = 0; i < 110; i++) {
    const a = r() * Math.PI * 2, out = .12 + r() ** 1.5 * 1.5
    const x = outlet[0] + Math.cos(a) * out, z = outlet[1] + Math.sin(a) * out
    const long = .05 + r() * .18, bend = (r() - .5) * .05
    const path: [number, number][] = [[x, z],
      [x - Math.cos(a) * long / 2 - Math.sin(a) * bend, z - Math.sin(a) * long / 2 + Math.cos(a) * bend],
      [x - Math.cos(a) * long, z - Math.sin(a) * long]]
    const near = 1 - out / 1.7
    line(path, .008 + r() * .016, i % 3 ? `rgba(56,45,30,${.14 + near * .3})` : `rgba(178,161,126,${.1 + near * .16})`)
  }
  // Rust where tins and pots have stood.
  for (let i = 0; i < 7; i++) {
    const [x, z] = anywhere(), size = .05 + r() * .09
    blot(colour, x, z, size * 1.5, '122,72,36', .34)
    colour.strokeStyle = 'rgba(112,62,30,.5)'
    colour.lineWidth = .012
    colour.beginPath()
    colour.arc(x, z, size, r() * 3, r() * 3 + 4)
    colour.stroke()
  }
  // Wall feet: a soft shade, black damp and a little moss.
  for (const [x0, z0, x1, z1] of walls) {
    const long = Math.hypot(x1 - x0, z1 - z0)
    for (let i = 0; i < long / .05; i++) {
      const t = i / (long / .05), x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t
      blot(colour, x, z, .2 + r() * .1, '20,19,15', .2)
      if (r() < .3) blot(colour, x + (r() - .5) * .16, z + (r() - .5) * .16, .03 + r() * .07, '42,56,28', .6)
      if (r() < .25) blot(colour, x + (r() - .5) * .3, z + (r() - .5) * .3, .02 + r() * .05, '186,178,156', .4)
    }
  }
  grain(colour.canvas, r, .2)
  grain(height.canvas, r, .34)
  return { colour: colour.canvas, height: height.canvas, rough: rough.canvas, strips }
}

// Sand and mottle over everything already painted, so that repairs and tar share the screed's surface.
function grain(canvas: HTMLCanvasElement, r: () => number, strength: number) {
  const c = canvas.getContext('2d')!, image = c.getImageData(0, 0, canvas.width, canvas.height), data = image.data
  const layers = [[2, .5], [7, .3], [31, .34], [137, .3]].map(([cell, weight]) => {
    const across = Math.ceil(canvas.width / cell) + 2
    const values = Float32Array.from({ length: across * (Math.ceil(canvas.height / cell) + 2) }, () => r() * 2 - 1)
    return { cell, weight, across, values }
  })
  for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
    let sum = 0
    for (const { cell, weight, across, values } of layers) {
      const fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, at = iy * across + ix
      const top = values[at] + (values[at + 1] - values[at]) * u
      const low = values[at + across] + (values[at + across + 1] - values[at + across]) * u
      sum += weight * (top + (low - top) * v)
    }
    const i = (y * canvas.width + x) * 4, lift = 1 + sum * strength
    data[i] *= lift
    data[i + 1] *= lift
    data[i + 2] *= lift
  }
  c.putImageData(image, 0, 0)
}
