const routes = ['KWONG MING STREET', 'TUNG TAU TSUEN ROAD', 'THE LAST STAIRWELL']
const stops = [
  'DENTIST',
  'NOODLES',
  'TAILOR',
  'BARBER',
  'BAKERY',
  'CLINIC',
  'TEA SHOP',
  'LAUNDRY',
  'PRINTER',
  'ROOF',
]
let carts, doors, delivered, quota, streak, toss, notice, noticeEnd, speed
function startRoute() {
  quota = 4 + level
  speed = 134 + level * 14
  delivered = streak = noticeEnd = 0
  toss = null
  const pattern = ['LRRLLRLR', 'RLLRRLRRL', 'LRLLRLRRLR'][level - 1]
  carts = Array.from({ length: level + 2 }, (_, i) => ({
    x: [240, 143, 334][(level + i) % 3],
    y: -speed * (3.8 + i * 4.1),
  }))
  doors = Array.from(pattern, (d, i) => ({
    side: d === 'L' ? -1 : 1,
    x: d === 'L' ? 51 : 429,
    y: -65 - i * (2.98 - level * 0.24) * speed,
    name: stops[(i + level - 1) % 10],
    number: level * 10 + i,
  }))
}
function aligned(d) {
  return !d.done && d.y > 65 && d.y < 667 && Math.abs(d.y - player.y) < 93 - level * 10
}
function announce(msg) {
  notice = msg
  noticeEnd = elapsed + 0.85
}
function deliver(side) {
  if (mode || toss || doors.every((d) => d.done)) return
  const door = doors.find((d) => d.side === side && aligned(d))
  toss = { side, door, x: player.x, y: player.y, age: 0 }
  tone(650)
}
function mailStep(dt) {
  for (const cart of carts) {
    cart.y += speed * dt
    if (distance(cart, player) < 34) {
      wound()
      if (mode) return
    }
  }
  for (const d of doors) {
    d.y += speed * dt
    if (d.y > 670 && !d.done && toss?.door !== d) {
      d.done = true
      streak = 0
      announce('MISSED ' + d.name)
    }
  }
  if (!toss) return
  toss.age += dt
  if (toss.age < 0.3) return
  const d = toss.door
  toss = null
  if (!d) {
    streak = 0
    announce('RETURN TO SENDER')
    tone(110)
    return
  }
  d.done = d.received = true
  delivered++
  streak++
  coins += 2
  score += 250 * streak
  if (streak % 3 === 0) {
    pulses = Math.min(5, pulses + 1)
    shield = Math.max(shield, 1.5)
  }
  announce(streak % 3 === 0 ? 'EXPRESS SHIELD!' : d.name + '  +' + 250 * streak)
  tone(1260)
  explode(d, aqua, 16)
}
function drawMail() {
  for (const { x, y } of carts) {
    if (y < 0 || y > 740) continue
    rect(x - 28, y - 26, 56, 60, ink)
    rect(x - 24, y - 24, 48, 52, '#a64c2e')
    for (let j = -1; j <= 1; j++) {
      rect(x - 22, y + j * 15 - 6, 44, 12, '#eda145')
      for (let i = -1; i <= 1; i++) rect(x + i * 13 - 4, y + j * 15 - 5, 9, 10, '#ab5630')
    }
    for (const d of [-1, 1]) {
      rect(x + d * 24 - 3, y - 20, 6, 50, '#b1b6b6')
      rect(x + d * 24 - 5, y + 12, 10, 18, ink)
    }
    text('!', x, y, 30, white)
  }
  for (const d of doors) {
    if (d.y < 0 || d.y > 750) continue
    const ready = aligned(d),
      color = d.received ? aqua : ready ? gold : white
    const x = d.x,
      y = d.y
    rect(x - 48, y - 62, 96, 124, ink)
    rect(x - 44, y - 58, 88, 116, d.received ? '#175f52' : ready ? '#bb552b' : '#22576a')
    for (let i = -3; i <= 3; i++) rect(x + i * 11, y - 33, 3, 86, '#0b2238')
    text(d.name, x, y - 44, 15, color)
    rect(x - 35, y - 23, 70, 50, ink)
    rect(x - 32, y - 20, 64, 44, color)
    text(d.received ? 'OK' : d.side < 0 ? 'Q' : 'E', x, y + 3, 28, white)
    text('NO. ' + d.number, x, y + 43, 14, color)
    if (ready) {
      for (let i = 0; i < 8; i++) {
        const u = i / 8
        rect(x + (player.x - x) * u, y + (player.y - y) * u, 5, 5, gold)
      }
    }
  }
  for (const side of [-1, 1]) {
    const b = $(side < 0 ? '#left' : '#right')
    b.classList.toggle('ready', !mode && !toss && doors.some((d) => d.side === side && aligned(d)))
  }
  if (toss) {
    const u = toss.age / 0.3
    const x = toss.door?.x ?? 240 + 240 * toss.side,
      y = toss.door?.y ?? toss.y
    letter(toss.x + (x - toss.x) * u, toss.y + (y - toss.y) * u - 75 * Math.sin(u * Math.PI), 1.6)
  }
  if (elapsed < noticeEnd) text(notice, 240, 103, 21, gold)
}
$('#left').onclick = () => deliver(-1)
$('#right').onclick = () => deliver(1)
