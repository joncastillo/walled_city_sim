function draw() {
  for (const e of enemies) {
    const boss = e.id === 3
    if (e.id === 4) reader(e)
    else animal(e.x, e.y, e.id === 2, boss ? 7 : 3, e.flash > 0)
    if (boss) {
      rect(50, 70, 380, 10, ink)
      rect(52, 72, (376 * e.hp) / e.max, 6, red)
      if (e.y < 80) text('WARNING / PACK LEADER', 240, 266, 25, red)
    }
  }
  for (const o of loot) {
    glow(o.x, o.y, 9, gold)
    rect(o.x - 2, o.y - 5, 4, 10, '#b25832')
  }
  for (const p of sparks) rect(p.x, p.y, 4, 4, p.color)
  drawMail()
  postman(player.x, player.y, 2.5, t, toss?.side)
  rect(player.x - 3, player.y - 3, 6, 6, aqua)
  if (shield > 0) {
    c.beginPath()
    c.arc(player.x, player.y, 27, 0, 7)
    c.strokeStyle = aqua
    c.lineWidth = 2
    c.stroke()
  }
  if (burst > 0) {
    c.beginPath()
    c.arc(player.x, player.y, 10 + (0.5 - burst) * 1500, 0, 7)
    c.strokeStyle = white
    c.lineWidth = 6
    c.stroke()
  }
  for (const s of shots) {
    if (s.hostile) {
      glow(s.x, s.y, 7, red)
      rect(s.x - 3, s.y - 3, 6, 6, white)
    } else {
      newspaper(s.x, s.y, t * 18 + s.y * 0.01, 1.1)
    }
  }
  rect(0, 0, 480, 42, '#070921ee')
  for (let i = 0; i < 6; i++) rect(11 + i * 15, 13, 12, 16, i < life ? aqua : '#414359')
  text('X ' + pulses, 143, 22, 18, aqua)
  text('$' + coins, 218, 22, 18, gold)
  text('MAIL ' + delivered + '/' + quota, 308, 22, 16, delivered >= quota ? aqua : gold)
  text(String(score).padStart(6, '0'), 422, 22, 17)
  drawStack()
  if (slowed > 0) text('SLOW', player.x, player.y + 39, 14, gold)
  if (elapsed < 2) text(routes[level - 1], 240, 303, 28, gold)
}
function frame(now) {
  const dt = Math.min(0.04, (now - previous) / 1000)
  previous = now
  if (!mode || mode === 'home') {
    t += dt
    scroll += dt * (mode === 'home' ? 94 : speed)
  }
  if (!mode) update(dt)
  lane(scroll)
  if (mode === 'home') banner(t)
  else draw()
  requestAnimationFrame(frame)
}
home()
requestAnimationFrame(frame)
