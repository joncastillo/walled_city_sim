const $ = (q) => document.querySelector(q),
  panel = $('aside'),
  keys = new Set()
let mode,
  level,
  coins,
  weapon,
  life,
  pulses,
  score,
  player,
  enemies,
  shots,
  loot,
  sparks,
  elapsed,
  wave,
  cooldown,
  shield,
  burst,
  target
let t = 0,
  scroll = 0,
  previous = 0,
  audio,
  muted = false
function tone(hz, length = 0.09) {
  if (!audio || muted) return
  const o = audio.createOscillator(),
    g = audio.createGain()
  o.type = 'triangle'
  o.frequency.value = hz
  o.frequency.exponentialRampToValueAtTime(hz * 0.4, audio.currentTime + length)
  g.gain.value = 0.12
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + length)
  o.connect(g).connect(audio.destination)
  o.start()
  o.stop(audio.currentTime + length)
}
function screen(name, title, caption) {
  mode = name
  target = null
  keys.clear()
  panel.hidden = !name
  panel.className = name
  panel.replaceChildren()
  $('#pause').disabled = !!mode && mode !== 'paused'
  $('#pause').textContent = mode === 'paused' ? 'Resume' : 'P / Pause'
  for (const action of ['#pulse', '#throw', '#left', '#right']) $(action).disabled = !!mode
  for (const [tag, msg] of [
    ['h2', title],
    ['span', caption],
  ])
    if (msg) {
      const el = document.createElement(tag)
      el.textContent = msg
      panel.append(el)
    }
}
function button(name, fn, disabled = false, go = false) {
  const b = document.createElement('button')
  b.textContent = name
  b.disabled = disabled
  b.className = go ? 'go' : ''
  b.onclick = () => {
    audio ??= new AudioContext()
    audio.resume()
    fn()
  }
  panel.append(b)
}
function home() {
  screen('home')
  button(
    'START DELIVERY  >>',
    () => {
      level = 1
      coins = weapon = score = 0
      life = 6
      pulses = 2
      launch()
    },
    false,
    true,
  )
}
let ammo, refill, slowed
const capacity = () => (weapon ? 9 : 6)
let checkpoint
function launch() {
  startRoute()
  ammo = capacity()
  refill = slowed = 0
  checkpoint = { coins, score, pulses }
  player = { x: 240, y: 576 }
  enemies = []
  loot = []
  shots = []
  sparks = []
  elapsed = wave = cooldown = burst = 0
  shield = 2
  screen('')
}
function shop() {
  screen('shop', 'NIGHT POST OFFICE', '$' + coins + '  /  Health ' + life + '/6  /  Pulses ' + pulses)
  function offer(name, cost, full, buy) {
    button(
      name + '   ' + (full ? 'MAX' : '$' + cost),
      () => {
        coins -= cost
        buy()
        shop()
      },
      full || coins < cost,
    )
  }
  offer(weapon ? 'Faster refill' : 'Satchel +3 papers', weapon ? 26 : 16, weapon >= 2, () => weapon++)
  offer('Milk tea +2 HP', 4, life >= 6, () => (life = Math.min(6, life + 2)))
  offer('Extra pulse', 7, pulses >= 5, () => pulses++)
  button('ROUTE 0' + level + '  >>', launch, false, true)
}
function pause() {
  if (mode === 'paused') screen('')
  else if (!mode) {
    screen('paused', 'ON HOLD')
    button('Resume', pause, false, true)
  }
}
function pulse() {
  if (mode || !pulses || burst > 0) return
  pulses--
  burst = 0.5
  shield = Math.max(shield, 0.7)
  shots = shots.filter((s) => !s.hostile)
  for (const e of enemies) if (e.y > 0 && e.id !== 4) e.hp -= e.id === 3 ? 2 : 3
  tone(180, 0.5)
}
const throwButton = $('#throw')
throwButton.onpointerdown = (e) => {
  e.preventDefault()
  throwButton.setPointerCapture(e.pointerId)
  keys.add('TouchThrow')
  throwPaper()
}
throwButton.onlostpointercapture = () => keys.delete('TouchThrow')
function throwPaper() {
  if (mode || !ammo || cooldown > 0) return
  ammo--
  cooldown = 0.18
  fire(player.x, player.y - 16, 0, -520, false)
  tone(540, 0.06)
}
$('#pulse').onclick = pulse
$('#pause').onclick = pause
$('#sound').onclick = () => {
  muted = !muted
  $('#sound').textContent = muted ? 'Sound off' : 'Sound on'
}
window.onblur = () => {
  if (!mode) pause()
}
window.onkeydown = (e) => {
  if (e.code === 'Space' && !mode) e.preventDefault()
  if (e.repeat) return
  if (e.code === 'KeyQ') deliver(-1)
  if (e.code === 'KeyE') deliver(1)
  if (e.code === 'KeyP' || e.code === 'Escape') pause()
  if (e.code === 'Space' && !mode) throwPaper()
  if (e.code === 'KeyX') {
    if (!mode) e.preventDefault()
    pulse()
  }
  if (e.code.startsWith('Arrow')) e.preventDefault()
  keys.add(e.code)
}
window.onkeyup = (e) => keys.delete(e.code)
function drag(e) {
  const b = canvas.getBoundingClientRect()
  target = { x: ((e.clientX - b.left) * 480) / b.width, y: ((e.clientY - b.top) * 700) / b.height - 52 }
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  drag(e)
}
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) drag(e)
}
canvas.onlostpointercapture = () => (target = null)
function move(dt) {
  const held = (a, b) => Number(keys.has(a) || keys.has(b))
  const dx = target ? target.x - player.x : held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')
  const dy = target ? target.y - player.y : held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp')
  const speed = Math.min(target ? 1 : Infinity, ((slowed > 0 ? 120 : 310) * dt) / (Math.hypot(dx, dy) || 1))
  player.x = Math.max(118, Math.min(362, player.x + dx * speed))
  player.y = Math.max(138, Math.min(620, player.y + dy * speed))
  cooldown -= dt
  slowed -= dt
  if (ammo < capacity()) {
    refill += dt / (weapon === 2 ? 0.43 : 0.68)
    if (refill >= 1) {
      ammo++
      refill = ammo === capacity() ? 0 : refill - 1
    }
  }
  if (keys.has('Space') || keys.has('TouchThrow')) throwPaper()
}
function fire(x, y, vx, vy, hostile = true) {
  shots.push({ x, y, vx, vy, hostile })
}
function spawn() {
  const boss = wave === 12
  const count = boss ? 1 : wave % 3 === 2 ? 3 : 4
  for (let i = 0; i < count; i++) {
    const id = boss ? 3 : wave % 3 === 1 && i === 1 ? 4 : ((wave + i) % 2) + 1
    const x = boss ? 240 : 132 + (i * 216) / (count - 1)
    const hp = boss ? 8 + level * 4 : id === 1 ? 2 : 1
    enemies.push({
      x,
      base: x,
      y: -40 - i * 39,
      id,
      hp,
      max: hp,
      age: 0,
      reload: 1.25 + i * 0.36,
      r: boss ? 52 : 18,
      flash: 0,
    })
  }
  wave++
}
function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}
function explode(o, color, n) {
  for (let i = 0; i < n; i++)
    sparks.push({
      x: o.x,
      y: o.y,
      vx: Math.random() * 340 - 170,
      vy: Math.random() * 340 - 170,
      ttl: Math.random() * 0.45,
      color,
    })
}
function wound() {
  if (shield > 0) return
  life--
  shield = 1.25
  tone(99, 0.36)
  explode(player, red, 22)
  if (life <= 0) failRoute('DELIVERY FAILED')
}
function failRoute(reason) {
  screen('lost', reason, 'Mail ' + delivered + '/' + quota + ' / Route ' + level + ' / Score ' + score)
  button(
    'Try again',
    () => {
      life = 6
      pulses = Math.max(2, checkpoint.pulses)
      coins = checkpoint.coins
      score = checkpoint.score
      launch()
    },
    false,
    true,
  )
  button('Title', home)
}
function approach(e, dt) {
  const boss = e.id === 3
  e.age += dt
  e.flash -= dt
  if (e.id === 4) {
    e.y += dt * speed
    if (e.served) e.x += dt * (e.x < 240 ? -125 : 125)
    else if (distance(player, e) < 32) slowed = 0.55
    return
  }
  if (boss) e.x = 240 + Math.sin(e.age * 0.95) * 112
  else if (e.id === 2) e.x = Math.max(109, Math.min(371, e.base + Math.sin(e.age * 4.2) * 54))
  else if (e.y > 80 && e.y < player.y - 60) e.x += Math.sign(player.x - e.x) * dt * (32 + level * 10)
  const pace = e.id === 2 ? 174 : 126 + level * 14
  e.y = Math.min(boss ? 135 : Infinity, e.y + dt * (boss ? 95 : pace))
  if (e.id !== 2 && (e.reload -= dt) < 0 && e.y > 40 && e.y < 610) {
    const angle = Math.atan2(player.y - e.y, player.x - e.x)
    const spread = boss ? level : 0
    for (let j = -spread; j <= spread; j++) {
      const a = angle + j * 0.27,
        speed = 122 + level * 24
      fire(e.x, e.y, Math.cos(a) * speed, Math.sin(a) * speed)
    }
    e.reload = boss ? 1.17 - level * 0.16 : 3.65 - level * 0.32
  }
  if (distance(player, e) < e.r + 7) wound()
}
function update(dt) {
  elapsed += dt
  shield -= dt
  burst -= dt
  move(dt)
  mailStep(dt)
  if (mode) return
  if (wave < 12 && elapsed > 2 + wave * (2.55 - level * 0.17)) spawn()
  if (wave === 12 && doors.every((d) => d.done)) {
    if (delivered < quota) {
      failRoute('SHORT ON MAIL')
      return
    }
    spawn()
  }
  for (const e of enemies) {
    approach(e, dt)
    if (mode) return
  }
  for (const s of shots) {
    s.x += dt * s.vx
    s.y += dt * s.vy
    if (s.hostile) {
      if (distance(player, s) < 14) {
        s.dead = true
        wound()
        if (mode) return
      }
    } else
      for (const e of enemies)
        if (!e.served && e.hp > 0 && e.y > 0 && distance(s, e) < e.r + 4) {
          if (e.id === 4) {
            e.served = true
            s.dead = true
            score += 500
            shield = Math.max(shield, 1)
            announce('THANKS! +500')
            tone(1320)
            break
          }
          e.hp--
          e.flash = 0.06
          s.dead = true
          explode(s, gold, 3)
          break
        }
  }
  shots = shots.filter((s) => !s.dead && s.y > -20 && s.y < 720 && s.x > -15 && s.x < 495)
  for (const e of enemies)
    if (e.hp <= 0) {
      explode(e, gold, 25)
      tone(130, 0.18)
      score += e.id * 100
      if (e.id === 3) {
        score += 2000
        if (level === 3) {
          screen('won', 'PARCEL DELIVERED', 'All routes cleared / ' + score + ' points')
          button('Title', home, false, true)
        } else {
          coins += 8 + loot.length
          level++
          shop()
        }
        return
      }
      loot.push({ x: e.x, y: e.y })
    }
  enemies = enemies.filter((e) => e.hp > 0 && e.y < 730)
  for (const coin of loot) {
    coin.y += 108 * dt
    if (distance(player, coin) < 112) {
      coin.x += (player.x - coin.x) * dt * 6
      coin.y += (player.y - coin.y) * dt * 6
    }
    if (distance(player, coin) < 29) {
      coins++
      if ((coins - checkpoint.coins - delivered * 2) % 10 === 0) pulses = Math.min(5, pulses + 1)
      score += 50
      coin.y = 900
      tone(1200)
    }
  }
  loot = loot.filter((o) => o.y < 720)
  for (const p of sparks) {
    p.ttl -= dt
    p.x += dt * p.vx
    p.y += dt * p.vy
  }
  sparks = sparks.filter((p) => p.ttl > 0)
}
