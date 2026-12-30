// A small perspective illustration. Distances are in metres, with +z down the lane.
const pitch = .35, sin = Math.sin(pitch), cos = Math.cos(pitch)
const spacing = 3.6

export function laneWalk(canvas, slider, updateMap) {
  const ctx = canvas.getContext('2d')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let position = slider.valueAsNumber, last = 0, frame = 0
  function draw(time) {
    const target = slider.valueAsNumber
    const delta = target - position
    const dt = Math.min(.05, (time - last) / 1000)
    const step = reduced.matches ? Math.abs(delta) : dt * (1.5 + Math.abs(delta) * 3)
    position = Math.abs(delta) <= step ? target : position + Math.sign(delta) * step
    updateMap(position)
    if (ctx) drawStreet(ctx, position, position === target ? 0 : Math.sign(delta))
    last = time
    frame = position === target ? 0 : requestAnimationFrame(draw)
  }
  slider.addEventListener('input', () => {
    if (frame) return
    last = performance.now()
    frame = requestAnimationFrame(draw)
  })
  draw(performance.now())
}

function drawStreet(ctx, position, walking) {
  const z = spacing * position
  const cameraX = .85 * Math.cos(position * .42)
  function project([x, y, depth]) {
    const ahead = depth - z + 5.6, below = 4.4 - y
    const scale = 330 / Math.max(.2, ahead * cos + below * sin)
    return [360 + (x - cameraX) * scale, 180 + (below * cos - ahead * sin) * scale]
  }
  function polygon(color, ...points) {
    ctx.fillStyle = color
    ctx.beginPath()
    for (const point of points) ctx.lineTo(...project(point))
    ctx.closePath()
    ctx.fill()
  }
  function box(x, height, front, width, depth, colors) {
    const end = front + depth, right = x + width
    const side = x > cameraX ? x : right
    polygon(colors[0], [x, 0, front], [right, 0, front], [right, height, front], [x, height, front])
    if (x > cameraX || right < cameraX) {
      polygon(colors[1], [side, 0, front], [side, 0, end], [side, height, end], [side, height, front])
    }
    if (height < 4.4) polygon(colors[2], [x, height, front], [right, height, front], [right, height, end], [x, height, end])
  }
  const sky = ctx.createLinearGradient(0, 0, 0, 360)
  sky.addColorStop(0, '#dfbf95')
  sky.addColorStop(.2, '#99836e')
  sky.addColorStop(1, '#302d2a')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, 720, 360)
  const distant = ['#554f49', '#6b635b', '#978979']
  const warm = ['#965d37', '#be8654', '#ebba83']
  const loading = ['#72523b', '#986848', '#ce9763']
  for (let i = -8; i <= 8; i++) box(i * 3, 4 + (i * i % 7), 40 + i % 3, 2.95, 3, distant)
  polygon('#61574c', [-3, 0, z - 4], [3, 0, z - 4], [3, 0, 40], [-3, 0, 40])
  for (let i = 39; i >= z - 4; i--) {
    polygon('#534b43', [-3, 0, i], [3, 0, i], [3, 0, i + .025], [-3, 0, i + .025])
  }
  for (let i = 10; i >= 0; i--) {
    const front = i * spacing - 1.7
    if (front + spacing < z - 3) break
    const distance = i - Math.round(position)
    for (const side of [-1, 1]) {
      const x = side * (2.25 + (i % 3) * .16)
      const height = 3.2 + ((i * 7 + side + 2) % 5) * .52
      const near = Math.abs(distance) <= 1
      box(side < 0 ? x - 4 : x, height, front, 4, 3.38, near ? warm : distance === 2 ? loading : distant)
      if (!near && distance !== 2) continue
      function wall(color, start, bottom, width, h) {
        const a = front + start, b = a + width
        polygon(color, [x, bottom, a], [x, bottom, b], [x, bottom + h, b], [x, bottom + h, a])
      }
      if (!near) {
        for (let n = .2; n < 3.3; n += .38) wall('#c58c57', n, 0, .08, height)
        continue
      }
      wall('#362e29', .15, 0, 3.05, 2.4)
      for (let n = 0; n < 5; n++) {
        wall((i + n + side) % 3 ? '#966f4a' : '#edb669', .25 + n * .58, .64, .5, 1.44)
        if (height > 4) wall('#524638', .25 + n * .58, 3.18, .47, .66)
      }
      wall('#574132', .15, 1.46, 3.05, .07)
      wall('#e8b776', .15, 2.44, 3.05, .43)
      const edge = x - side * .52
      for (let n = 0; n < 9; n++) {
        const a = front + .1 + n * .35
        const color = n % 2 ? '#e2be89' : (i + side) % 2 ? '#99492f' : '#45625b'
        polygon(color, [x, 2.4, a], [x, 2.4, a + .35], [edge, 2.1, a + .35], [edge, 2.1, a])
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
