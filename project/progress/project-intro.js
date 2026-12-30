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

function protein(ctx, time) {
  backdrop(ctx)
  const spread = ease((time - .55) / 2.8)
  const points = []
  for (let i = 0; i <= 100; i++) {
    const t = i / 100
    const theta = t * Math.PI * 2
    const foldedX = 320 + 127 * Math.sin(theta * 3.1) + 28 * Math.cos(theta * 7)
    const foldedY = 110 + 64 * Math.cos(theta * 4) + 13 * Math.sin(theta * 10)
    const strandY = 110 + 34 * Math.sin(theta * 2.4) + 12 * Math.sin(theta * 5.3)
    points.push([mix(foldedX, 42 + 556 * t, spread), mix(foldedY, strandY, spread)])
  }
  const tint = ctx.createLinearGradient(40, 0, 600, 0)
  tint.addColorStop(0, mint)
  tint.addColorStop(.5, '#c5d584')
  tint.addColorStop(1, amber)
  ctx.beginPath()
  ctx.moveTo(...points[0])
  for (const point of points.slice(1)) ctx.lineTo(...point)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#130f10'
  ctx.lineWidth = 16
  ctx.stroke()
  ctx.strokeStyle = tint
  ctx.lineWidth = 10
  ctx.stroke()
  ctx.fillStyle = '#fff0c5'
  for (let i = 0; i < points.length; i += 5) {
    ctx.beginPath()
    ctx.arc(...points[i], 2.1, 0, Math.PI * 2)
    ctx.fill()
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
  const replay = panel.querySelector('.intro-replay')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const duration = 4.2
  let frame
  let visible = false
  let played = false
  function draw(time) {
    protein(proteinContext, time)
    volunteers(volunteerContext, time)
  }
  function play() {
    cancelAnimationFrame(frame)
    if (motion.matches) {
      draw(duration)
      return
    }
    const start = performance.now()
    function animate(now) {
      const time = Math.min((now - start) / 1000, duration)
      draw(time)
      if (time < duration) frame = requestAnimationFrame(animate)
    }
    frame = requestAnimationFrame(animate)
  }
  function activate() {
    if (visible && !panel.inert && !played) {
      played = true
      play()
    }
  }
  draw(motion.matches ? duration : 0)
  replay.disabled = motion.matches
  replay.addEventListener('click', play)
  motion.addEventListener('change', () => {
    replay.disabled = motion.matches
    cancelAnimationFrame(frame)
    draw(duration)
  })
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (!visible) {
      cancelAnimationFrame(frame)
      if (played) draw(duration)
    }
    activate()
  }).observe(panel)
  new MutationObserver(activate).observe(panel, { attributeFilter: ['inert'] })
}
