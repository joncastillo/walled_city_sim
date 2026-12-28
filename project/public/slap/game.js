const $ = (s) => document.querySelector(s),
  panel = $('aside'),
  keys = [...document.querySelectorAll('nav button')]
const names = ['LEFT', 'RIGHT', 'UP'],
  levels = ['Fishball feud', 'Perm of fury', 'Final eviction']
let stage = 0,
  cash = 6,
  bought = [],
  mode,
  phase,
  time = 0,
  end = 0,
  start = 0,
  hp,
  foe,
  max,
  heat,
  chain,
  combo,
  step,
  attack
let guard = -2,
  lock = 0,
  flash = 0,
  message = '',
  strike = -2,
  move = 0,
  hit = -2,
  ouch = -2,
  muted = false,
  audio
function beep(freq, duration = 0.12, type = 'triangle') {
  if (muted || !audio) return
  const o = audio.createOscillator(),
    g = audio.createGain()
  o.type = type
  o.frequency.value = freq
  o.frequency.exponentialRampToValueAtTime(freq * 0.3, audio.currentTime + duration)
  g.gain.value = 0.2
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration)
  o.connect(g).connect(audio.destination)
  o.start()
  o.stop(audio.currentTime + duration)
}
function unlock() {
  if (!muted) {
    audio ??= new AudioContext()
    audio.resume()
  }
}
function menu(id, title = '', desc = '') {
  mode = id
  panel.hidden = !id
  panel.className = id === 'intro' ? '' : 'dark'
  panel.replaceChildren()
  for (const [tag, str] of [
    ['h2', title],
    ['p', desc],
  ])
    if (str) {
      const el = document.createElement(tag)
      el.textContent = str
      panel.append(el)
    }
  $('#shop').disabled = !['intro', 'between', 'lost'].includes(id)
  $('#pause').disabled = !!id && id !== 'pause'
  $('#pause').textContent = id === 'pause' ? 'Resume' : 'Pause'
  $('#cash').textContent = '$' + cash
}
function option(str, fn, disabled = false) {
  const b = document.createElement('button')
  b.textContent = str
  b.disabled = disabled
  b.onclick = () => {
    unlock()
    fn()
  }
  panel.append(b)
}
function intro() {
  phase = null
  menu('intro')
  option('FIGHT  /  ROUND 1', fight)
}
const stock = [
  ['Egg tart  +25 HP', 6],
  ['Tiger balm  +2 per hit', 10],
  ['Milk tea  +60 starting heat', 8],
]
function store(back) {
  menu('shop', 'MIDNIGHT CANTEEN', 'Upgrades last through retries and all three fights.')
  stock.forEach(([name, cost], i) =>
    option(
      name + (bought[i] ? ' / Owned' : ' / $' + cost),
      () => {
        cash -= cost
        bought[i] = true
        store(back)
      },
      bought[i] || cash < cost,
    ),
  )
  option('Back', back)
}
function between() {
  menu(
    'between',
    'ROUND ' + (stage + 1) + ' / ' + levels[stage],
    stage === 1 ? '$10 won. Auntie has weaponised her curlers.' : '$10 won. Watch for triple slaps!',
  )
  option('Fight', fight)
  option('Shop', () => store(between))
}
function lost() {
  menu(
    'lost',
    'K.O. / ROUND ' + (stage + 1),
    'Auntie says your face still owes her rent. Block on green, then copy the moves.',
  )
  option('Retry', fight)
  option('Shop', () => store(lost))
}
$('#shop').onclick = () => store({ intro, between, lost }[mode])
$('#mute').onclick = () => {
  muted = !muted
  $('#mute').textContent = muted ? 'Sound off' : 'Sound on'
  unlock()
}
function pause() {
  if (mode === 'pause') menu('')
  else if (!mode) {
    menu('pause', 'TIME OUT')
    option('Resume', pause)
  }
}
$('#pause').onclick = pause
window.onblur = () => {
  if (!mode) pause()
}
function set(next, seconds) {
  phase = next
  start = time
  end = time + seconds
}
function fight() {
  menu('')
  hp = bought[0] ? 125 : 100
  foe = max = [125, 165, 205][stage]
  heat = bought[2] ? 60 : 0
  strike = guard = ouch = hit = -2
  flash = lock = 0
  chain = 0
  set('ready', 1.5)
}
function wind() {
  if (!chain) chain = 1 + Math.floor(Math.random() * (stage === 2 ? 3 : 2))
  attack = Math.floor(Math.random() * 3)
  set('wind', [0.85, 0.72, 0.62][stage] + Math.random() * 0.32)
  beep(390)
}
function say(str) {
  message = str
  flash = time + 0.34
}
function startCounter() {
  combo = Array.from({ length: stage === 2 ? 4 : 3 }, () => Math.floor(Math.random() * 3))
  if (combo.every((n) => n === combo[0])) combo[1] = (combo[0] + 1) % 3
  step = 0
  set('open', [1.64, 1.35, 1.42][stage])
}
function damage(n) {
  foe = Math.max(0, foe - n)
  hit = time
  beep(155, 0.23, 'sawtooth')
  if (!foe) {
    if (++stage < 3) {
      cash += 10
      between()
    } else {
      menu('won', 'ESTATE CHAMPION', 'Auntie waives your rent. For twelve minutes.')
      option('New run', () => {
        stage = 0
        cash = 6
        bought = []
        intro()
      })
    }
  }
}
function act(i) {
  if (mode || phase === 'ready' || phase === 'impact' || time < lock) return
  if (i === 3) {
    guard = time
    lock = time + 0.39
    beep(230)
    return
  }
  if (i === 4) {
    if (heat < 100 || phase !== 'wind') return
    heat = 0
    move = 2
    strike = time
    chain = 0
    lock = time + 0.55
    say('RENT STRIKE!')
    set('reset', 0.75)
    damage(35)
    return
  }
  strike = time
  move = i
  lock = time + 0.115
  if (phase !== 'open') {
    lock = time + 0.44
    beep(95)
    return
  }
  if (combo[step] !== i) {
    say('WHIFF!')
    set('reset', 0.48)
    return
  }
  heat = Math.min(100, heat + 9)
  const last = ++step === combo.length
  if (last) {
    say('SMACK!')
    set('reset', 0.58)
  }
  damage((last ? 12 : 6) + (bought[1] ? 2 : 0))
}
const windowSize = () => [0.235, 0.2, 0.17][stage]
function tick() {
  if (time < end) return
  if (phase === 'ready' || phase === 'reset' || phase === 'open') wind()
  else if (phase === 'wind') {
    const perfect = end - guard <= windowSize()
    if (perfect) {
      guard = time - 0.19
      heat = Math.min(100, heat + 12)
      lock = time
      beep(930)
      say('PARRY!')
    } else {
      const blocked = end - guard < 0.39
      hp = Math.max(0, hp - (blocked ? 10 : 18 + stage * 3))
      ouch = time
      say(blocked ? 'CHIP!' : 'SLAP!')
      beep(87, 0.29, 'square')
      if (!hp) {
        set('impact', 0.26)
        lost()
        return
      }
    }
    chain--
    set('impact', 0.26)
    if (!chain && !perfect) set('reset', 0.58)
  } else if (chain) wind()
  else startCounter()
}
keys.forEach((b, i) => {
  b.onpointerdown = (e) => {
    e.preventDefault()
    unlock()
    act(i)
  }
  b.onclick = (e) => {
    if (!e.detail) act(i)
  }
})
window.onkeydown = (e) => {
  if (e.repeat) return
  if (e.code === 'KeyP' || e.code === 'Escape') {
    pause()
    return
  }
  const i = ['KeyA', 'KeyD', 'KeyW', 'Space', 'KeyS'].indexOf(e.code)
  if (!mode && i >= 0) {
    e.preventDefault()
    unlock()
    act(i)
  }
}
intro()
