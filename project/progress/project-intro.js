import { drawProteinRibbon } from './protein-ribbon.js'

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
  drawProteinRibbon(ctx, time)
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

function bulldozer(ctx, x, alpha) {
  ctx.save()
  ctx.translate(x, 168)
  ctx.globalAlpha = alpha
  ctx.fillStyle = '#181a1a'
  ctx.beginPath()
  ctx.roundRect(-16, 0, 57, 15, 7)
  ctx.fill()
  ctx.fillStyle = '#7c7561'
  for (const wheel of [-8, 1, 10, 19, 28, 35]) {
    ctx.beginPath()
    ctx.arc(wheel, 7, 3, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#c98332'
  ctx.fillRect(-16, -12, 57, 14)
  ctx.fillRect(8, -26, 26, 15)
  ctx.fillStyle = '#fac16e'
  ctx.fillRect(6, -28, 31, 4)
  ctx.fillStyle = '#526466'
  ctx.fillRect(10, -23, 8, 10)
  ctx.fillRect(21, -23, 10, 10)
  ctx.fillStyle = '#463e31'
  ctx.fillRect(-5, -21, 4, 9)
  ctx.strokeStyle = '#edac58'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(-8, -5)
  ctx.lineTo(-29, 7)
  ctx.stroke()
  ctx.fillStyle = '#b9916c'
  ctx.beginPath()
  ctx.moveTo(-35, -4)
  ctx.lineTo(-27, -2)
  ctx.lineTo(-25, 12)
  ctx.lineTo(-36, 13)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function debris(ctx, { tx: x, ty: y, color, shape }, displacement) {
  const t = clamp(displacement / 57)
  if (t <= 0 || t >= 1) return
  ctx.save()
  ctx.fillStyle = color
  ctx.globalAlpha = 1 - t
  for (let i = 0; i < 7; i++) {
    const startX = x + (i % 3 - 1) * 10
    const startY = y - (shape === 'shop' ? 14 : 3) - (i % 4) * 5
    ctx.fillRect(startX - t * (20 + i * 5), startY - 34 * Math.sin(Math.PI * t) + 15 * t, 3 + i % 3, 3)
  }
  ctx.restore()
}

function volunteers(ctx, time) {
  const build = time * .50
  const clearing = ease((time - 7.7) / 3.9)
  const dozerX = mix(670, 325, clearing)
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
    const arrival = clamp((build - .3 - i * .58) / 1.32)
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
    const edge = update.tx + (update.shape === 'shop' ? 56 : 20)
    const displacement = edge - (dozerX - 34)
    const assembled = ease((build - 1.62 - i * .58) / .35)
    sceneObject(ctx, update, assembled * (1 - ease(displacement / 30)))
    debris(ctx, update, displacement)
  }
  if (clearing > 0 && clearing < 1) bulldozer(ctx, dozerX, 1 - ease((clearing - .85) / .15))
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
    volunteers(volunteerContext, time)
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
      volunteers(volunteerContext, 7.4)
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
