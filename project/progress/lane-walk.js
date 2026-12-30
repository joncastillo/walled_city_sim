import { laneLoading } from './lane-loading.js'

const spacing = 3.6

export function laneWalk(canvas, slider, updateMap) {
  const ctx = canvas.getContext('2d')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const sample = laneLoading(Number(slider.max) + 1, slider.valueAsNumber)
  let previous = slider.valueAsNumber, timer, frame

  function draw() {
    clearTimeout(timer)
    frame = 0
    const now = performance.now(), position = slider.valueAsNumber
    const { here, states, next } = sample(position, now)
    const walking = reduced.matches ? 0 : Math.sign(position - previous)
    previous = position
    updateMap(here, states)
    slider.setAttribute('aria-valuetext', 'Stop ' + (here + 1) + ' of ' + states.length +
      (states.includes('pending') ? ', loading nearby details' : ', nearby details ready'))
    if (ctx) drawStreet(ctx, position, walking, states)
    const wait = Math.min(next - now, walking ? 125 : Infinity)
    if (Number.isFinite(wait)) timer = setTimeout(paint, Math.ceil(wait))
  }
  function paint() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  slider.addEventListener('input', paint)
  draw()
}

// This lane illustrates streaming. Its shop signs are examples, not location evidence.
const businesses = [
  ['\u8336\u9910\u5ef3', '#b43e27'], ['\u7406\u9aee', '#346c62'], ['\u96dc\u8ca8', '#f5ce77'],
  ['\u9eb5\u5bb6', '#ac3b26'], ['\u91ab\u52d9\u6240', '#325c57'], ['\u51b0\u5ba4', '#803527'],
]

function drawStreet(ctx, position, walking, states) {
  const z = spacing * position
  const cameraX = .43 * Math.cos(position * .58)
  const focal = 355
  function project([x, y, depth]) {
    const scale = focal / Math.max(.08, depth - z + 5.7)
    return [360 + (x - cameraX) * scale, 173 + (2.32 - y) * scale]
  }
  function polygon(color, ...points) {
    ctx.fillStyle = color
    ctx.beginPath()
    for (const point of points) ctx.lineTo(...project(point))
    ctx.closePath()
    ctx.fill()
  }
  function line(color, width, ...points) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    for (const point of points) ctx.lineTo(...project(point))
    ctx.stroke()
  }
  function front(color, x, y, w, h, depth) {
    const [x0, y0] = project([x, y + h, depth]), [x1, y1] = project([x + w, y, depth])
    ctx.fillStyle = color
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0)
  }

  const daylight = ctx.createLinearGradient(0, 0, 0, 225)
  daylight.addColorStop(0, '#b5cbcc')
  daylight.addColorStop(.66, '#ffe7bf')
  daylight.addColorStop(1, '#cd8d51')
  ctx.fillStyle = daylight
  ctx.fillRect(0, 0, 720, 360)
  for (let i = -7; i <= 7; i++) {
    const height = 12 + (i * i % 7) * 2
    front(i % 2 ? '#968f80' : '#aaa393', i * 4 - 1, 0, 4, height, 76 - i % 3)
    front('#aaa393', i * 4, height, 1.4, 2.2, 76 - i % 3)
  }
  front('#d7c7aa88', -35, 0, 70, 30, 69)
  // A wet gutter, shallow steps and a broken strip of reflected light.
  const stone = ctx.createLinearGradient(0, 170, 0, 360)
  stone.addColorStop(0, '#cba57d')
  stone.addColorStop(.4, '#605d58')
  stone.addColorStop(1, '#302d2c')
  polygon(stone, [-6, 0, z - 5], [6, 0, z - 5], [6, 0, 78], [-6, 0, 78])
  for (const side of [-1, 1]) {
    for (const [x, w, color] of [[1.32, 1.3, '#36332e'],[1.29, .06, '#8c8373'],[1.18, .11, '#282725']]) {
      const a = x * side, b = (x + w) * side
      polygon(color, [a,0,z - 4], [b,0,z - 4], [b,0,38], [a,0,38])
    }
  }
  for (let i = 208; i >= (z - 3.5) * 5; i--) {
    const x = .55 * Math.cos(i * 1.47), d = i / 5
    line(i % 7 ? '#fff0cc42' : '#ec995d8c', 1.2, [x,0,d], [x - .14 - .09 * (i % 5),0,d])
    if (!(i % 6)) line('#1d1e1a66', 1, [-1.34,0,d], [1.36,0,d+.06])
  }

  for (let i = states.length - 1; i >= 0; i--) {
    const start = i * spacing - spacing / 2
    if (start + spacing < z - 4) break
    const detail = states[i] === 'nearby'
    const pending = states[i] === 'pending'
    const high = start + spacing
    const depth = start - z + 5.7
    for (const side of [-1, 1]) {
      const seed = i * 7 + side + 1
      const x = side * (1.89 + (seed % 3) * .135)
      const height = 15 + (seed % 8) * 2.8
      // Local coordinates run along the wall, up, and out into the lane.
      const point = (along, y, out = 0) => [x - side * out, y, start + along]
      function wall(color, along, y, w, h, out = 0) {
        polygon(color, point(along,y,out), point(along+w,y,out),
          point(along+w,y+h,out), point(along,y+h,out))
      }
      function shelf(color, along, y, w, out, drop = 0) {
        polygon(color, point(along,y), point(along+w,y),
          point(along+w,y-drop,out), point(along,y-drop,out))
      }
      const concrete = ['#977d60','#84918a','#ba9a6d','#89826e'][seed % 4]
      const shadow = i % 2 ? '#555856' : '#676762'
      front(detail ? '#4d493e' : '#454747', side < 0 ? x - 4 : x, 0, 4, height, start)
      wall(detail ? concrete : pending ? '#927759' : states[i] ? '#786d5d' : shadow, 0, 0, spacing, height)
      if (!detail) {
        wall('#24262b40', 0, 0, .06, height)
        if (states[i]) wall('#e0ac6d', .08, .08, 3.38, .055)
        continue
      }
      wall('#292821', .12, .07, 3.33, 2.54)
      wall('#412c20', .2, .1, 3.12, .64)
      wall('#f4b761', .19, 2.29, 3.14, .21)
      for (let n = 0; n < 6; n++) {
        const a = .22 + n * .52
        const doorway = n < 2
        wall(doorway ? '#18191a' : (n + seed) % 3 ? '#ad6837' : '#f5b35a', a, .72, .48, 1.48)
        if (doorway) continue
        wall('#3c281e', a, 1.43, .52, .08)
        for (let j = 0; j < 3; j++) {
          wall(['#5f5338','#a94024','#e2aa66'][(seed+n+j)%3], a + j * .145, .83, .11, .19 + .06 * j)
        }
      }
      shelf('#bf905c', 1.23, .83, 2.14, .34)
      wall('#75442a', 1.23, .11, 2.14, .72, .34)
      wall('#473124', .15, 2.52, 3.3, .48)
      wall('#fff1bd', .24, 2.59, 3.14, .087, .02)
      shelf('#23231d', 0, 3.01, 3.6, .34)
      for (let n = 0; n < 10; n++) {
        const a = .16 + n * .33
        const color = n % 2 ? '#e2b579' : seed % 2 ? '#993423' : '#356053'
        shelf(color, a, 2.55, .34, .67, .32)
        wall(color, a, 2.1, .34, .135, .67)
      }
      const levels = Math.min(height, 2.32 + (high - z + 5.7) * .49)
      for (let y = 3.2, level = 0; y < levels; y += 2.7, level++) {
        const bars = (level + seed) % 3 !== 1
        wall('#352e26', .23, y+.24, 3, 1.98)
        for (let column = 0; column < 5; column++) {
          const a = .27 + column * .59
          const shade = (column + seed + level) % 5
          wall(['#302c26','#566565','#e3ad59','#423e34','#161d1d'][shade], a, y+.3, .53, 1.82)
          wall('#715f4b', a, y+1.59, .55, .055)
          wall('#baa67d', a, y+.27, .03, 1.85)
        }
        if (bars) {
          shelf('#524639', .15, y+.2, 3.16, .4)
          wall('#6f5c46', .15, y+.09, 3.16, .18, .4)
          for (let n = 0; n < 17; n++) wall('#292927', .17+n*.19, y+.24, .031, 1.88, .4)
          for (let n = 0; n < 4; n++) wall('#363530', .15, y+.48+n*.55, 3.16, .04, .4)
          if (seed % 2) wall('#803b29', 1.34, y+.39, .62, .81, .425)
        }
        wall('#cec2a6', 2.13, y+.42, .85, .54, .56)
        for (let n = 0; n < 4; n++) wall('#686257', 2.2, y+.51+n*.085, .53, .044, .57)
      }
      wall('#3c3931', 0, .1, .125, height, .105)
      wall('#988672', .01, .11, .03, height, .12)
      for (let y = .52; y < levels; y+=1.5) wall('#1a201e', 0, y, .13, .08, .13)
      const [words, paint] = businesses[seed % businesses.length]
      const base = 2.5 + .32 * (seed % 3)
      const [sx, sy] = project(point(1.86, base + 1.7, .85))
      const unit = focal / (depth + 1.86)
      if (sx > -unit && sx < 720 + unit) {
        line('#271f1b', 3, point(1.86,base+.3), point(1.86,base+.3,.96))
        line('#271f1b', 3, point(1.86,base+1.57), point(1.86,base+1.57,.96))
        ctx.fillStyle = '#2c2118'
        ctx.fillRect(sx-.31*unit, sy-2, .62*unit, 1.82*unit)
        ctx.fillStyle = paint
        ctx.fillRect(sx-.28*unit, sy, .56*unit, 1.74*unit)
        ctx.fillStyle = paint === '#f5ce77' ? '#4f2d21' : '#ffe2a1'
        ctx.font = 'bold ' + Math.round(.48*unit) + 'px serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        for (let n = 0; n < words.length; n++) {
          ctx.fillText(words[n], sx, sy + (n+.5) * 1.74 * unit / words.length)
        }
      }
    }
    if (detail && depth > 1.6) {
      for (let n = 0; n < 3; n++) {
        const a = start + 2.1 + n*.08, h = 4.9 + n*.17 + .44 * (i % 2)
        const cable = []
        for (let k = -5; k <= 5; k++) cable.push([k*.43,h - .96 + k*k*.038, a+.1*k])
        line('#1a1b19', 1.4, ...cable)
      }
    }
  }
  drawWalker(ctx, project, z, walking)
}

function drawWalker(ctx, project, z, walking) {
  const phase = z * Math.PI / .72
  const stride = walking * Math.sin(phase)
  const hip = .86 + Math.abs(stride) * .04
  const [x, y] = project([0, 0, z])
  ctx.fillStyle = '#19161388'
  ctx.beginPath()
  ctx.ellipse(x + 4, y, 20, 6, 0, 0, 2 * Math.PI)
  ctx.fill()
  function limb(color, width, ...joints) {
    ctx.beginPath()
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.lineCap = ctx.lineJoin = 'round'
    for (const [offset, height, depth] of joints) ctx.lineTo(...project([offset, height, z + depth]))
    ctx.stroke()
  }
  for (const side of [-1, 1]) {
    const step = side * stride, foot = .07 + .17 * Math.max(0, side * Math.cos(phase)) * Math.abs(walking)
    const dx = side * .105
    limb('#212831', 8, [dx, hip, 0], [dx, .46, step * .16 + .07], [dx, foot, step * .32])
    limb('#121416', 7, [dx, foot, step * .32], [dx, foot, step * .32 + .12])
    limb('#c7733e', 7, [side * .18, hip + .47, 0], [side * .25, hip + .22, -step * .12],
      [side * .25, hip + .02, -step * .3])
  }
  limb('#e29350', 20, [0, hip + .06, 0], [0, hip + .44, 0])
  limb('#563a2d', 15, [0, hip + .06, -.15], [0, hip + .3, -.15])
  limb('#211d1c', 17, [0, hip + .65, 0], [0, hip + .72, 0])
}
