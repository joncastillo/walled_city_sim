// A pinned cotton towel in a breeze. The canvas has no background. Its grid
// moves in 3D with a fixed time step, gravity, damping and stretch limits.
export function laundry(canvas) {
  const context = canvas.getContext('2d')
  const panel = canvas.closest('.about-panel')
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const n = 17, m = 25, row = n + 1
  const points = [], links = []
  const { sin, cos, hypot } = Math
  const rope = x => 32 + .09 * (x - 136) + 18 * (1 - ((x - 138) / 134) ** 2)
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const u = i / n, v = j / m, x = 54 + u * 169, y = rope(x) + v * 245
    const z = 7 * sin(u * 17 + .7 * v) + 4 * cos(u * 26 - v)
    const pin = j === 0 && (i === 1 || i === n - 1)
    const p = { x, y, z, u, v, a: x, b: y, c: z, mass: pin ? 0 : 1 }
    const connect = (k, strength, length) => links.push([p, points[points.length - k], strength, length])
    if (i) connect(1, .95, 10.7)
    if (j) connect(row, .98, 9.84)
    if (j && i) connect(row + 1, .35, 14.5)
    if (j && i < n) connect(row - 1, .35, 14.5)
    if (i > 1) connect(2, .18, 21.2)
    if (j > 1) connect(2 * row, .2, 19.7)
    points.push(p)
  }
  let phase = 0
  function step() {
    phase += 1 / 48
    const gust = .7 + .34 * sin(phase * 1.3) + .26 * sin(phase * 3.9)
    for (const p of points) {
      if (!p.mass) continue
      const x = p.x, y = p.y, z = p.z
      const air = gust * (.5 + .5 * sin(phase * 5 - p.v * 6 + p.u * 3))
      p.x += (x - p.a) * .968 + .084 * air
      p.y += (y - p.b) * .964 + .24 - .057 * air
      p.z += (z - p.c) * .968 + gust * .17 * sin(phase * 4.2 - p.v * 4.8 + p.u * 3.2) + .065 * air
      p.a = x; p.b = y; p.c = z
    }
    for (let k = 0; k < 5; k++) for (const [p, q, stiffness, size] of links) {
      const x = q.x - p.x, y = q.y - p.y, z = q.z - p.z
      const force = stiffness * (1 - size / (hypot(x,y,z) || 1)) / (p.mass + q.mass)
      const a = p.mass * force, b = q.mass * force
      p.x += a * x; p.y += a * y; p.z += a * z
      q.x -= b * x; q.y -= b * y; q.z -= b * z
    }
  }

  canvas.width = 600
  canvas.height = 680
  context.scale(2, 2)
  function draw() {
    context.clearRect(0,0,300,340)
    for (const [dy, colour] of [[1.7, '#432b1b'], [0, '#c2a074'], [-1, '#f0dca7']]) {
      context.strokeStyle = colour
      context.lineWidth = 1.4
      context.beginPath()
      for (let x = 0; x <= 300; x += 4) context.lineTo(x,rope(x) + dy)
      context.stroke()
    }
    for (const p of points) {
      p.s = p.x + .39 * p.z
      p.t = p.y - .085 * p.z
    }
    context.lineWidth = .86
    context.lineJoin = 'round'
    for (let j = 0; j < m; j++) {
      const stripe = [1, 3, 20, 21, 23].includes(j), hem = j === m - 1 || j === 0
      for (let i = 0; i < n; i++) {
        const k = j * row + i, p = points[k], q = points[k+1], r = points[k+row+1], s = points[k+row]
        const dx = (q.z + r.z - p.z - s.z) / 21
        const dy = (s.z + r.z - p.z - q.z) / 20
        const light = Math.max(.12, (.68 + .64 * dx + .32 * dy) / hypot(1, dx, dy))
        const L = (.48 + .5 * light) * (hem || !i || i === n-1 ? .83 : 1)
        context.fillStyle = context.strokeStyle = stripe
          ? 'hsl(4 52% ' + (L * 47) + '%)' : 'hsl(38 40% ' + (L * 87) + '%)'
        context.beginPath()
        context.moveTo(p.s,p.t); context.lineTo(q.s,q.t)
        context.lineTo(r.s,r.t); context.lineTo(s.s,s.t)
        context.closePath(); context.fill(); context.stroke()
      }
    }
    for (const i of [1, n-1]) {
      const p = points[i]
      context.save(); context.translate(p.s,p.t); context.rotate(i === 1 ? -.15 : .12)
      context.fillStyle = '#805325'; context.fillRect(-4,-19,8,35)
      context.fillStyle = '#efb970'; context.fillRect(-3,-19,5,34)
      context.fillStyle = '#565751'; context.fillRect(-4,-2,8,3)
      context.restore()
    }
  }

  let visible = false, timer, last
  function sync() {
    clearInterval(timer)
    if (!visible || panel.inert || document.hidden) return
    draw()
    if (calm.matches) return
    last = performance.now()
    timer = setInterval(() => {
      const now = performance.now()
      for (let i = 0; i < 4 && last < now; i++) { step(); last += 1000 / 48 }
      if (last < now - 100) last = now
      draw()
    }, 1000 / 24)
  }
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() }).observe(canvas)
  new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ['inert'] })
  calm.addEventListener('change', sync)
  document.addEventListener('visibilitychange', sync)
}
