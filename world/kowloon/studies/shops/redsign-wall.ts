import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { T, box, rod, wire, canvasMap, random, place, label } from './kit'

// Masonry, stair and meter of the P28 corner (public/references/study-1.jpg).

const blob = (c: CanvasRenderingContext2D, r: () => number, x: number, y: number, rx: number, ry: number, colour: string, dy = 0) => {
  c.fillStyle = colour
  c.beginPath()
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * 6.283, d = .6 + r() * .6
    c.lineTo(x + Math.cos(a) * rx * d, y + dy + Math.sin(a) * ry * d)
  }
  c.fill()
}

// Sooted render: flaked patches with a lit lower lip, runs from above and a salt line from rising damp.
const sooty = new Map<number, T.MeshStandardMaterial>()
export function sootedRender(seed: number) {
  if (!sooty.has(seed)) {
    const map = canvasMap(512, 1024, c => {
      const r = random(seed * 97 + 5)
      c.fillStyle = '#3a352e'
      c.fillRect(0, 0, 512, 1024)
      for (let i = 0; i < 150; i++) blob(c, r, r() * 512, r() * 1024, 10 + r() * 60, 14 + r() * 90, i % 3 ? '#14100c2c' : '#6a605022')
      // Flaking paint in clusters of small ragged chips.
      for (let i = 0; i < 9; i++) {
        const cx = r() * 512, cy = r() * 1024
        for (let k = 0; k < 14; k++) {
          const x = cx + (r() - .5) * 80, y = cy + (r() - .5) * 110, rx = 3 + r() ** 2 * 18, ry = 3 + r() ** 2 * 22, shape = seed * 900 + i * 20 + k
          blob(c, random(shape), x, y, rx, ry, '#8a7e6866', 3)
          blob(c, random(shape), x, y, rx, ry, i % 3 ? '#58504290' : '#5c3e2c90')
        }
      }
      for (let i = 0; i < 40; i++) {
        const x = r() * 512, y = r() * 600, run = c.createLinearGradient(0, y, 0, y + 100 + r() * 400)
        run.addColorStop(0, '#0c0a0860')
        run.addColorStop(1, '#0c0a0800')
        c.fillStyle = run
        c.fillRect(x, y, 3 + r() * 14, 500)
      }
      for (let i = 0; i < 260; i++) blob(c, r, r() * 512, 800 + Math.sin(i) * 18 + r() * 34, 2 + r() * 9, 2 + r() * 6, '#b8ac9438')
      for (let i = 0; i < 9000; i++) {
        c.fillStyle = i % 2 ? '#c8bca41c' : '#08060440'
        c.fillRect(r() * 512, r() * 1024, 1 + r() * 3, 1 + r() * 3)
      }
    })
    sooty.set(seed, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: .9 }))
  }
  return sooty.get(seed)!
}

// The blue-washed wall beside the flight. The lamp's pool on it is painted into its own light, since the
// study keeps only one real lamp.
export function landingWall(width: number, height: number) {
  const W = 1024, H = Math.round(W * height / width)
  const paint = (lit: boolean) => canvasMap(W, H, c => {
    const r = random(2815)
    c.fillStyle = '#6c8688'
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 260; i++) blob(c, r, r() * W, r() * H, 14 + r() * 70, 10 + r() * 60, i % 3 ? '#2a3a3c20' : '#a8bcba1c')
    // Ragged paper left by scraped posters, in three columns, with ghosts of print.
    for (let i = 0; i < 90; i++) {
      const x = W * .3 + (i % 3) * W * .17 + (r() - .5) * W * .1, y = H * .16 + r() ** 1.3 * H * .34, w = 8 + r() * 30, h = 12 + r() * 60
      blob(c, random(i + 7), x, y, w, h, '#1c282a50', 4)
      blob(c, random(i + 7), x, y, w, h, ['#a8aa9460', '#5c665e80', '#3a403880', '#8a6a5250'][i % 4])
      if (i % 3 === 0) for (let k = 0; k < 5; k++) {
        c.fillStyle = '#20241e90'
        c.fillRect(x - w * .5 + r() * 6, y - h * .4 + k * 9, w * (.4 + r() * .6), 3)
      }
    }
    // A chalky dado line, scuffs at shoulder height and damp climbing from the landing.
    c.fillStyle = '#b4c4c030'
    c.fillRect(0, H * .72, W, 7)
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = i % 3 ? '#14202250' : '#c8d4d040'
      c.lineWidth = 1 + r() * 3
      const x = r() * W, y = H * .6 + r() * H * .4
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 90, y + (r() - .5) * 22)
      c.stroke()
    }
    const damp = c.createLinearGradient(0, H * .65, 0, H)
    damp.addColorStop(0, '#0e161400')
    damp.addColorStop(1, '#0e1614d0')
    c.fillStyle = damp
    c.fillRect(0, H * .65, W, H * .35)
    for (let i = 0; i < 26; i++) {
      c.fillStyle = '#101a1c38'
      c.fillRect(r() * W, 0, 3 + r() * 10, 80 + r() * 420)
    }
    for (let i = 0; i < 7000; i++) {
      c.fillStyle = i % 2 ? '#e0ece81c' : '#0a101030'
      c.fillRect(r() * W, r() * H, 1 + r() * 3, 1 + r() * 3)
    }
    if (!lit) return
    c.globalCompositeOperation = 'multiply'
    const pool = c.createRadialGradient(W * .84, 0, 60, W * .7, H * .1, W * .95)
    pool.addColorStop(0, '#dff4ff')
    pool.addColorStop(.45, '#7a9aa8')
    pool.addColorStop(1, '#141c20')
    c.fillStyle = pool
    c.fillRect(0, 0, W, H)
  })
  const map = paint(false)
  return new T.Mesh(new T.PlaneGeometry(width, height), new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8,
    roughness: .86, emissive: '#ffffff', emissiveMap: paint(true), emissiveIntensity: .5 }))
}

// Six poured steps with rounded, worn nosings, chipped corners and dirt packed into the angle of each riser.
export function stairFlight(g: T.Object3D) {
  const concrete = (tone: string, seed: number) => {
    const map = canvasMap(512, 128, c => {
      const r = random(seed)
      c.fillStyle = tone
      c.fillRect(0, 0, 512, 128)
      for (let i = 0; i < 90; i++) blob(c, r, r() * 512, r() * 128, 8 + r() * 40, 4 + r() * 20, i % 3 ? '#140e0838' : '#b8a88a20')
      for (let i = 0; i < 2600; i++) {
        c.fillStyle = i % 2 ? '#d8ccb430' : '#0c080450'
        c.fillRect(r() * 512, r() * 128, 1 + r() * 3, 1 + r() * 3)
      }
    })
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: .78 })
  }
  const riser = concrete('#3c342a', 61), worn = concrete('#857660', 62)
  const grit = ['#1c1812', '#5a4c3c', '#2e261c', '#776650']
  for (let i = 0; i < 6; i++) {
    const x = -1.48 - i * .045, w = 1.5 - i * .13, top = (i + 1) * .22, front = -.09 - i * .22
    box(g, [x, top / 2 - .012, front - .11], [w, top - .024, .22], riser)
    place(g, new T.Mesh(new RoundedBoxGeometry(w + .012, .036, .25, 2, .014), worn), x, top - .018, front - .1)
    for (let k = 0; k < 30; k++) {
      const q = random(i * 40 + k + 3100), inner = k % 3
      box(g, [x - w / 2 + q() * w, top - .22 + .008, front - (inner ? -.004 - q() * .012 : .005)],
        [.012 + q() * .05, .008 + q() * .016, .008 + q() * .016], grit[k % 4]).rotation.y = q() * 3
    }
    // A broken corner on some nosings shows the dark aggregate.
    if (i % 2 === 0) box(g, [x + (i % 4 ? -1 : 1) * (w / 2 - .11), top - .012, front + .022], [.075, .024, .008], riser).rotation.z = .12
  }
}

// An old kWh meter on its board: bakelite case, glazed register, terminal cover, seals and leads.
export function meter(number: string) {
  const g = new T.Group()
  const bake = new T.MeshStandardMaterial({ color: '#22201c', roughness: .3, metalness: .25 })
  const brass = new T.MeshStandardMaterial({ color: '#9a7c3c', roughness: .4, metalness: .8 })
  const timber = sootedRender(9)
  box(g, [0, 0, -.022], [.23, .4, .022], timber)
  place(g, new T.Mesh(new RoundedBoxGeometry(.17, .25, .075, 4, .03), bake), 0, .04, .022)
  place(g, new T.Mesh(new RoundedBoxGeometry(.165, .085, .06, 3, .012), bake), 0, -.13, .012)
  // Register window in a brass bezel, with the turning disc showing in its slot.
  const face = label(number, .105, .042, '#c9c2a8', '#14120e', 322)
  place(g, face, 0, .085, .0605)
  for (const [x, y, w, h] of [[0, .11, .122, .006], [0, .06, .122, .006], [-.058, .085, .006, .056], [.058, .085, .006, .056]]) box(g, [x, y, .061], [w, h, .006], brass)
  box(g, [0, .022, .0605], [.1, .014, .002], '#05050a')
  box(g, [0, .022, .0618], [.085, .004, .002], brass)
  box(g, [.022, .022, .0622], [.008, .006, .002], '#8a1a10')
  const plate = label('5A 200V', .075, .028, '#a8a088', '#201c14', 19)
  place(g, plate, 0, -.022, .0605)
  for (const x of [-.066, .066]) for (const y of [-.062, .145]) rod(g, [x, y, .05], [x, y, .062], .006, brass, 10)
  rod(g, [0, -.13, .04], [0, -.13, .05], .008, brass, 10)
  wire(g, [[.01, -.132, .05], [.03, -.17, .055], [.012, -.19, .05]], .0012, '#8a8478')
  place(g, new T.Mesh(new T.CylinderGeometry(.009, .009, .004, 10).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#8a8a84', metalness: .7, roughness: .4 })), .012, -.19, .05)
  for (const [i, x] of [-.05, -.018, .018, .05].entries()) wire(g, [[x, -.17, .012], [x * 1.3, -.24, .008], [x * 1.6 + (i % 2) * .02, -.31, -.02]], .006, i % 2 ? '#15120e' : '#3a1c14')
  return g
}
