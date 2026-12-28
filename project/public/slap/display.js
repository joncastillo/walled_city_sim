function bar(x, y, w, value, color) {
  box(x - 4, y - 4, w + 8, 24, ink)
  box(x, y, w, 16, '#57324f')
  box(x, y, w * value, 16, color)
  for (let i = 1; i < 10; i++) box(x + (i * w) / 10, y, 2, 16, ink)
}
function title() {
  c.save()
  c.translate(480, 248)
  c.rotate(-0.085)
  for (const [word, y, size, color] of [
    ['SLAP', -40, 118, gold],
    ['ESTATE', 54, 81, white],
  ]) {
    label(word, 0, y + 10, size, pink, 18, 'Impact, Arial')
    label(word, 0, y, size, color, 8, 'Impact, Arial')
  }
  label('KWONG MING STREET', 0, -118, 21, mint, 8)
  c.restore()
  label('UNCLE FAT    VS    AUNTIE PERM', 480, 408, 24, white, 8)
}
function hud() {
  box(0, 0, 960, 92, '#120e25ee')
  label('UNCLE FAT    /    ' + hp, 191, 26, 24, mint)
  label(foe + '    /    AUNTIE PERM', 769, 26, 24, pink)
  bar(26, 48, 330, hp / (bought[0] ? 125 : 100), mint)
  bar(604, 48, 330, foe / max, pink)
  label('ROUND 0' + (stage + 1), 480, 32, 27, gold)
  label(levels[stage].toUpperCase(), 480, 63, 16)
  box(0, 463, 960, 77, '#120e25f5')
  label(heat === 100 ? 'SUPER READY' : 'HEAT ' + heat, 103, 490, 19, gold)
  bar(31, 509, 144, heat / 100, gold)
  const left = end - time,
    ratio = left / (end - start)
  if (phase === 'wind') {
    const color = left <= windowSize() ? mint : gold
    label(names[attack] + '   /   ' + chain + ' TO BLOCK', 480, 493, 30, color)
    bar(291, 515, 378, ratio, color)
    oval(480, 253, 49, 49, ink)
    c.strokeStyle = color
    c.lineWidth = 7
    c.beginPath()
    c.arc(480, 253, 49 + ratio * 52, 0, 7)
    c.stroke()
    label(left <= windowSize() ? 'NOW' : 'WAIT', 480, 254, 27, color)
    label(heat === 100 ? 'S / SUPER' : 'SPACE / BLOCK', 813, 504, 23, color)
  } else if (phase === 'open') {
    combo.forEach((n, i) => {
      const x = 480 + (i - (combo.length - 1) / 2) * 119
      box(x - 56, 471, 112, 41, i === step ? mint : '#44365a')
      label(i < step ? 'OK' : ['A Left', 'D Right', 'W Up'][n], x, 493, 23, i === step ? ink : white)
    })
    bar(245, 520, 470, ratio, gold)
    label('COUNTER!', 480, 161, 38, mint, 9)
  } else label(phase === 'ready' ? 'GET READY' : time < flash ? message : 'RESET', 480, 503, 34, gold)
}
function extend(age) {
  return Math.max(0, 1 - Math.abs(age - 0.085) / 0.105)
}
let prev = 0,
  ambient = 0
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000)
  prev = now
  if (!mode) {
    time += dt
    tick()
  }
  if (!mode || mode === 'intro') ambient += dt
  const home = mode === 'intro' || !phase || stage === 3,
    hurt = time - hit < 0.25,
    slap = time - ouch < 0.25
  c.save()
  if (!home && (hurt || slap)) c.translate(Math.sin(time * 112) * 5, Math.cos(time * 97) * 4)
  c.drawImage(alley, 0, 0)
  for (let i = 0; i < 90; i++) box((i * 1531) % 960, (i * 231 + ambient * 470) % 540, 1, 15, '#b3dfff55')
  const swing = phase === 'impact' || slap
  function draw(lady) {
    const x = home ? 158 : 265
    fighter(
      lady,
      lady ? 960 - x : x,
      266,
      ambient,
      lady ? attack : move,
      home ? 0 : lady ? (swing ? extend(time - start + 0.08) : 0) : extend(time - strike),
      !home && (lady ? hurt : slap),
      !home && !lady && time - guard < 0.39,
      !home && lady && phase === 'wind',
      lady || (message === 'SMACK!' && time < flash),
    )
  }
  if (swing) {
    draw(false)
    draw(true)
  } else {
    draw(true)
    draw(false)
  }
  if (!home && message === 'RENT STRIKE!' && time < flash) {
    c.save()
    c.translate(580, 235)
    for (let i = 0; i < 36; i++) {
      c.rotate(Math.PI / 18)
      box(110 + 150 * (flash - time), 0, 450, i % 3 === 0 ? 9 : 3, i % 2 ? gold : white)
    }
    c.restore()
  }
  if (!home && (hurt || slap)) {
    c.translate(hurt ? 596 : 364, 260)
    for (let i = 0; i < 13; i++) {
      c.rotate(6.28 / 13)
      box(45, 0, 20 + (i % 3) * 15, 6, gold)
    }
    label(message && flash > time ? message : 'POW!', 0, 0, 34, white, 9)
  }
  c.restore()
  if (home || mode === 'between' || (mode === 'shop' && !foe)) title()
  else hud()
  for (let i = 0; i < 3; i++) {
    keys[i].classList.toggle('cue', !mode && phase === 'open' && combo[step] === i)
  }
  keys[3].classList.toggle('cue', !mode && phase === 'wind' && end - time <= windowSize())
  keys[3].classList.toggle('on', !mode && time - guard < 0.39)
  keys[4].classList.toggle('on', !mode && heat === 100 && phase === 'wind')
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
