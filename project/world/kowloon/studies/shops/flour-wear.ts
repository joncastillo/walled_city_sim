import { T, random, place, canvasMap } from './kit'

type Wear = { flour?: number; dirt?: number; rust?: boolean; carton?: boolean; grain?: boolean; smooth?: boolean }

// A painted surface that has been handled for years: stains, scratches, flour settled along the top and, on
// cartons, folded flaps, parcel tape and faded print. Procedural, so no two seeds match.
// The same surface asked for twice is one material, so it bakes into one draw call.
const made = new Map<string, T.MeshStandardMaterial>()

export function grimy(tone: string, seed: number, wear: Wear = {}) {
  const key = JSON.stringify([tone, seed, wear])
  if (!made.has(key)) made.set(key, paint(tone, seed, wear))
  return made.get(key)!
}

function paint(tone: string, seed: number, { flour = .5, dirt = .7, rust = false, carton = false, grain = false, smooth = false }: Wear) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed * 131 + 11)
    c.fillStyle = tone
    c.fillRect(0, 0, 256, 256)
    const blot = (color: string, x: number, y: number, rx: number, ry: number) => {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, rx, ry, r() * 3, 0, Math.PI * 2)
      c.fill()
    }
    // A wall spans metres, so it takes no speckle.
    for (let i = 0; i < (smooth ? 0 : 3000); i++) blot(i % 2 ? '#ffffff0e' : '#0000001c', r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2)
    if (grain) for (let y = 0; y < 256; y += 4) {
      c.fillStyle = '#6a604818'
      c.fillRect(0, y, 256, 1)
      c.fillRect(y, 0, 1, 256)
    }
    for (let i = 0; i < 260 * dirt; i++) blot('#1a130a14', r() * 256, 256 - r() ** 2 * 256, 4 + r() * 22, 3 + r() * 16)
    for (let i = 0; i < 40 * dirt; i++) {
      c.fillStyle = '#140e0826'
      c.fillRect(r() * 256, r() * 140, 1 + r() * 4, 20 + r() * 100)
    }
    if (rust) for (let i = 0; i < 90; i++) blot(i % 3 ? '#6a2e1038' : '#2a140870', r() * 256, r() * 256, 1 + r() * 11, 1 + r() * 7)
    if (carton) {
      c.fillStyle = '#d8c49a40'
      c.fillRect(108, 0, 34, 256)
      c.strokeStyle = '#2a1c0c90'
      c.lineWidth = 2
      for (const y of [34, 222]) {
        c.beginPath()
        c.moveTo(0, y)
        c.lineTo(256, y + r() * 8 - 4)
        c.stroke()
      }
      c.fillStyle = seed % 2 ? '#5a241c90' : '#1f2c3c90'
      for (let row = 0; row < 3; row++) for (let x = 30 + r() * 30; x < 200; x += 16) c.fillRect(x, 80 + row * 22, 9 + r() * 5, row ? 8 : 14)
      c.strokeRect(24, 68, 190, 82)
    }
    for (let i = 0; i < 120 * dirt; i++) {
      const x = r() * 256, y = r() * 256
      c.strokeStyle = i % 2 ? '#e8dfc830' : '#20180e40'
      c.lineWidth = .5 + r()
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + r() * 40 - 20, y + r() * 14 - 7)
      c.stroke()
    }
    for (let i = 0; i < 1500 * flour; i++) {
      const edge = i % 3
      const x = r() * 256, y = edge === 0 ? r() ** 3 * 70 : edge === 1 ? 256 - r() ** 3 * 46 : r() * 256
      blot(edge === 2 ? '#e6ddc812' : '#e6ddc830', x, y, 1 + r() * 4, 1 + r() * 3)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .93 })
}

// A board or bench top lying deep in flour, with finger trails and scraps of dough.
export function floured(seed: number) {
  const map = canvasMap(512, 512, c => {
    const r = random(seed)
    c.fillStyle = '#9a8c6c'
    c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = ['#e9e2cf2c', '#f4eedd44', '#6a583820', '#cbbf9f30'][i % 4]
      c.beginPath()
      c.ellipse(r() * 512, r() * 512, 2 + r() * 20, 2 + r() * 12, r() * 3, 0, Math.PI * 2)
      c.fill()
    }
    for (let i = 0; i < 40; i++) {
      const x = r() * 512, y = r() * 512
      c.strokeStyle = '#5a492c50'
      c.lineWidth = 2 + r() * 5
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + r() * 80 - 40, y + r() * 80 - 40, x + r() * 140 - 70, y + r() * 60 - 30)
      c.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .97 })
}

// Sheeted dough: pale, creased across, floury, with torn edges.
export function sheetMap() {
  return canvasMap(512, 512, c => {
    const r = random(404)
    c.clearRect(0, 0, 512, 512)
    c.fillStyle = '#cdbc88'
    c.beginPath()
    c.moveTo(8, 0)
    for (let y = 0; y <= 512; y += 16) c.lineTo(6 + r() * 10, y)
    for (let y = 512; y >= 0; y -= 16) c.lineTo(506 - r() * 10, y)
    c.closePath()
    c.fill()
    c.globalCompositeOperation = 'source-atop'
    for (let y = 8; y < 512; y += 9 + r() * 26) {
      const sag = r() * 26 - 13
      for (const [shift, color] of [[0, '#7a66384a'], [3, '#f6ecca66']] as const) {
        c.strokeStyle = color
        c.lineWidth = 1 + r() * 3
        c.beginPath()
        c.moveTo(0, y + shift)
        c.quadraticCurveTo(256, y + sag + shift, 512, y + r() * 10 + shift)
        c.stroke()
      }
    }
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = i % 3 ? '#f3ecd866' : '#8a744230'
      c.beginPath()
      c.ellipse(r() * 512, r() * 512, .6 + r() * r() * 9, .6 + r() * r() * 6, 0, 0, Math.PI * 2)
      c.fill()
    }
  })
}

// Flour thrown up the lower walls, black soot and damp coming down from the ceiling, on both sides and the back.
export function wallWear(g: T.Object3D, width: number, depth: number, height: number) {
  const wear = (seed: number) => new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1, map: canvasMap(1024, 512, c => {
    const r = random(seed)
    c.clearRect(0, 0, 1024, 512)
    const blot = (color: string, x: number, y: number, rx: number, ry: number) => {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
      c.fill()
    }
    const soot = c.createLinearGradient(0, 0, 0, 300)
    soot.addColorStop(0, '#080604d8')
    soot.addColorStop(1, '#08060400')
    c.fillStyle = soot
    c.fillRect(0, 0, 1024, 300)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = '#0c090630'
      c.fillRect(r() * 1024, 0, 2 + r() * 14, 80 + r() * 340)
    }
    // Soft drifts built from many fine specks, so no single mark reads as a circle.
    for (let i = 0; i < 26000; i++) blot('#d8cfb618', r() * 1024, 512 - r() ** 2.2 * 260, .8 + r() * 4, .8 + r() * 3)
    for (let i = 0; i < 70; i++) {
      const x = r() * 1024, y = 512 - r() * 150, reach = 30 + r() * 90, drift = c.createRadialGradient(x, y, 0, x, y, reach)
      drift.addColorStop(0, '#d8cfb630')
      drift.addColorStop(1, '#d8cfb600')
      c.fillStyle = drift
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    for (let i = 0; i < 20; i++) {
      let x = r() * 1024, y = 120 + r() * 380
      const color = i % 3 ? '#8a826870' : '#201a1070'
      for (let j = 0; j < 26; j++) {
        blot(color, x, y, 2 + r() * 8, 2 + r() * 7)
        x += r() * 16 - 8
        y += r() * 14 - 7
      }
    }
  }) })
  place(g, new T.Mesh(new T.PlaneGeometry(depth, height), wear(61)), -width / 2 + .004, height / 2, -depth / 2, Math.PI / 2)
  place(g, new T.Mesh(new T.PlaneGeometry(depth, height), wear(62)), width / 2 - .004, height / 2, -depth / 2, -Math.PI / 2)
  place(g, new T.Mesh(new T.PlaneGeometry(width, height), wear(63)), 0, height / 2, -depth + .004)
}
