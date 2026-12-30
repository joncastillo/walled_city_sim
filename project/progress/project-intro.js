const amber = '#edae69'
const mint = '#82c9ad'
const clamp = value => Math.max(0, Math.min(1, value))
const ease = value => {
  const t = clamp(value)
  return t * t * (3 - 2 * t)
}
const mix = (from, to, t) => from + (to - from) * t

function backdrop(ctx) {
  ctx.clearRect(0, 0, 640, 220)
  const light = ctx.createRadialGradient(326, 115, 12, 326, 115, 285)
  light.addColorStop(0, '#3b3024')
  light.addColorStop(1, '#1a1818')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, 640, 220)
  ctx.fillStyle = '#8b776b42'
  for (let y = 14; y < 220; y += 16) {
    for (let x = 15; x < 640; x += 16) ctx.fillRect(x, y, 1.5, 1.5)
  }
}

// A schematic backbone: alpha helices, three beta strands and the loops between them.
const backbone = [
  { kind: 'helix', start: [122, 158], end: [264, 87], turns: 3.5, color: '#75b8df', shade: '#274c77' },
  { kind: 'loop', points: [[264, 87], [280, 61], [298, 28], [312, 39]] },
  { kind: 'sheet', start: [312, 39], end: [376, 124], color: '#e3c970' },
  { kind: 'loop', points: [[376, 124], [396, 154], [417, 145], [401, 112]] },
  { kind: 'sheet', start: [401, 112], end: [342, 34], color: '#d4ba67' },
  { kind: 'loop', points: [[342, 34], [323, 11], [359, 12], [371, 29]] },
  { kind: 'sheet', start: [371, 29], end: [436, 113], color: '#f0d486' },
  { kind: 'loop', points: [[436, 113], [460, 144], [494, 122], [502, 151]] },
  { kind: 'helix', start: [502, 151], end: [342, 176], turns: 3.5, color: '#82d6af', shade: '#315e55' },
]

function blendPoint(a, b, t) {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t)]
}

function curvePoint([a, b, c, d], t) {
  const ab = blendPoint(a, b, t)
  const bc = blendPoint(b, c, t)
  const cd = blendPoint(c, d, t)
  return blendPoint(blendPoint(ab, bc, t), blendPoint(bc, cd, t), t)
}

function stroke(ctx, points, color, width) {
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for (const point of points.slice(1)) ctx.lineTo(...point)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
}

function protein(ctx, time) {
  backdrop(ctx)
  const spread = ease((time - 1) / 5) * (1 - ease((time - 8) / 3.5))
  for (const [index, segment] of backbone.entries()) {
    const { kind, start, end, turns, color, shade } = segment
    const morph = (point, u) => {
      const t = (index + u) / backbone.length
      return blendPoint(point, [46 + 548 * t, 113 + 29 * Math.sin(t * Math.PI * 4)], spread)
    }
    if (kind === 'sheet') {
      const [ax, ay] = morph(start, 0)
      const [bx, by] = morph(end, 1)
      const dx = bx - ax, dy = by - ay
      const length = Math.hypot(dx, dy) || 1
      const point = (t, offset) => [ax + dx * t - dy * offset / length, ay + dy * t + dx * offset / length]
      const half = mix(9, 2.8, spread)
      const shoulder = mix(14, 2.8, spread)
      const arrow = [point(0, -half), point(.73, -half), point(.73, -shoulder), point(1, 0),
        point(.73, shoulder), point(.73, half), point(0, half)]
      ctx.beginPath()
      ctx.moveTo(...arrow[0])
      for (const corner of arrow.slice(1)) ctx.lineTo(...corner)
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
      stroke(ctx, [point(.05, -half * .66), point(.68, -half * .66)], '#fff0b9', mix(1.7, .7, spread))
      continue
    }
    const steps = kind === 'helix' ? 84 : 24
    const samples = Array.from({ length: steps + 1 }, (_, step) => {
      const u = step / steps
      if (kind === 'loop') return morph(curvePoint(segment.points, u), u)
      const center = blendPoint(start, end, u)
      const angle = u * turns * Math.PI * 2
      const envelope = Math.sin(Math.PI * u) ** .45
      const wave = Math.sin(angle) * 27 * envelope
      const depth = Math.cos(angle) * 8 * envelope
      const direction = Math.atan2(end[1] - start[1], end[0] - start[0])
      return morph([center[0] - Math.sin(direction) * wave + Math.cos(direction) * depth,
        center[1] + Math.cos(direction) * wave + Math.sin(direction) * depth], u)
    })
    if (kind === 'loop') {
      stroke(ctx, samples, '#b5ab8d', 5)
      continue
    }
    stroke(ctx, samples, '#14191c', mix(18, 8, spread))
    for (let step = 1; step <= steps; step++) {
      const face = Math.cos(step / steps * turns * Math.PI * 2)
      stroke(ctx, [samples[step - 1], samples[step]], face < -.3 ? shade : color,
        mix(10 + 4 * Math.abs(face), 5.5, spread))
    }
  }
}

const updates = [
  { x: 55, y: 40, tx: 410, ty: 112, color: mint, shape: 'shop' },
  { x: 145, y: 92, tx: 443, ty: 123, color: amber, shape: 'sign' },
  { x: 59, y: 163, tx: 478, ty: 168, color: '#cb978b', shape: 'crates' },
  { x: 225, y: 154, tx: 553, ty: 155, color: '#b5bb77', shape: 'lamp' },
]

function computer(ctx, { x, y, color, shape }) {
  const width = shape === 'lamp' ? 27 : 44
  ctx.fillStyle = '#15191a'
  ctx.strokeStyle = color
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(x - width / 2, y - 13, width, 27, 3)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = color
  ctx.fillRect(x - width / 2 + 6, y - 4, width / 2, 2)
  ctx.fillRect(x - width / 2 + 6, y + 2, width / 3, 2)
  ctx.fillRect(x - 12, y + 17, 24, 2)
}

function sceneObject(ctx, { tx: x, ty: y, shape }, alpha) {
  ctx.save()
  ctx.translate(x, y)
  ctx.globalAlpha = alpha
  if (shape === 'shop') {
    ctx.fillStyle = '#a57c63'
    ctx.fillRect(-43, -54, 83, 101)
    ctx.fillStyle = '#584a49'
    ctx.fillRect(40, -54, 17, 101)
    ctx.fillStyle = '#28292c'
    ctx.fillRect(-33, -42, 23, 19)
    ctx.fillRect(1, -42, 27, 19)
    ctx.fillRect(-33, 0, 61, 47)
    ctx.fillStyle = '#8c4734'
    ctx.fillRect(-48, -9, 92, 14)
    ctx.fillStyle = '#d9aa69'
    ctx.fillRect(-29, 16, 50, 4)
  }
  if (shape === 'sign') {
    ctx.fillStyle = '#a34c39'
    ctx.fillRect(0, -33, 34, 19)
    ctx.fillStyle = '#f8dc96'
    for (let i = 0; i < 3; i++) ctx.fillRect(5 + 8 * i, -28, 5, 9)
  }
  if (shape === 'crates') {
    for (const [dx, dy] of [[0, 0], [22, 0], [11, -15]]) {
      ctx.fillStyle = '#91603e'
      ctx.fillRect(dx, dy, 22, 15)
      ctx.strokeStyle = '#e1ad70'
      ctx.strokeRect(dx, dy, 22, 15)
    }
  }
  if (shape === 'lamp') {
    ctx.strokeStyle = '#9da89d'
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(0, 19)
    ctx.lineTo(0, -46)
    ctx.quadraticCurveTo(0, -63, -22, -59)
    ctx.stroke()
    ctx.fillStyle = '#ffe0a0'
    ctx.beginPath()
    ctx.ellipse(-24, -57, 11, 4, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function volunteers(ctx, time) {
  backdrop(ctx)
  ctx.fillStyle = '#594637'
  ctx.beginPath()
  ctx.moveTo(341, 158)
  ctx.lineTo(512, 110)
  ctx.lineTo(620, 154)
  ctx.lineTo(448, 208)
  ctx.closePath()
  ctx.fill()
  for (const [i, update] of updates.entries()) {
    const { x, y, tx, ty, color } = update
    const arrival = clamp((time - .3 - i * .58) / 1.32)
    const pathY = t => mix(y, ty, t) - 45 * Math.sin(Math.PI * t)
    ctx.beginPath()
    ctx.moveTo(x, y)
    for (let step = 1; step <= 24; step++) ctx.lineTo(mix(x, tx, step / 24), pathY(step / 24))
    ctx.strokeStyle = color + '70'
    ctx.lineWidth = 1.5
    ctx.setLineDash([4, 6])
    ctx.stroke()
    ctx.setLineDash([])
    if (arrival > 0 && arrival < 1) {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(mix(x, tx, arrival), pathY(arrival), 5, 0, Math.PI * 2)
      ctx.fill()
    }
    computer(ctx, update)
  }
  for (const [i, update] of updates.entries()) {
    sceneObject(ctx, update, ease((time - 1.62 - i * .58) / .35))
  }
}

export function projectIntro(panel) {
  const proteinContext = panel.querySelector('#protein-animation').getContext('2d')
  const volunteerContext = panel.querySelector('#volunteer-animation').getContext('2d')
  if (!proteinContext || !volunteerContext) return
  const toggle = panel.querySelector('.intro-motion')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const duration = 12
  let frame = null
  let elapsed = 0
  let previous = null
  let visible = false
  let paused = false

  function draw(time) {
    protein(proteinContext, time)
    volunteers(volunteerContext, time * .46)
  }

  function animate(now) {
    if (previous !== null) elapsed = (elapsed + Math.min(now - previous, 100) / 1000) % duration
    previous = now
    draw(elapsed)
    frame = requestAnimationFrame(animate)
  }

  function sync() {
    const running = visible && !panel.inert && !paused && !motion.matches
    toggle.hidden = motion.matches
    toggle.textContent = paused ? 'Resume animations' : 'Pause animations'
    if (running && frame === null) {
      frame = requestAnimationFrame(animate)
    } else if (!running) {
      cancelAnimationFrame(frame)
      frame = null
      previous = null
    }
    if (motion.matches) {
      protein(proteinContext, 0)
      volunteers(volunteerContext, 4.2)
    }
  }

  draw(0)
  toggle.addEventListener('click', () => {
    paused = !paused
    sync()
  })
  motion.addEventListener('change', sync)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  }).observe(panel)
  new MutationObserver(sync).observe(panel, { attributeFilter: ['inert'] })
  sync()
}
