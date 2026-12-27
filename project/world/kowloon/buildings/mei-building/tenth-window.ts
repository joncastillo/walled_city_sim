// The barred windows of the two 10/F flats, placed like the other fittings on a wall face (see onWall): the plastered
// reveal, the view out beyond the bars, a painted casement with one light standing open, a sill with its things,
// a curtain drawn well back and the damp run down below. The bars themselves are the building's (build.ts).
// The view is a painted stand-in for rooftops and neighbours, not a record of what these windows faced. All inferred.
import * as T from 'three'
import { fromSky } from '../../../../../engine/lighting/day-sources'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { add, bar, block, curtain, finish } from './flat-kit'
import { still } from './flat-shell'

// Distances out from the room's wall face, in the frame of onWall: the outer face of the wall, and just inside the bars.
const outer = -.149, rails = -.073
const ppm = 360

export type TenthWindow = {
  u: [number, number], h: [number, number],
  // The curtain's cloth and its print.
  cloth: [string, string], paint: string,
  // The end the open light is hung from, as seen from the room. The curtain is drawn to the other end.
  hinge: 'left' | 'right', seed: number,
}

// What is seen through the opening, by day or by night. Both are drawn from one seed, so they agree.
function view(c: CanvasRenderingContext2D, W: number, H: number, seed: number, night: boolean) {
  const r = random(seed)
  const sky = c.createLinearGradient(0, 0, 0, H * .8)
  sky.addColorStop(0, night ? '#121d36' : '#97adbd')
  sky.addColorStop(.65, night ? '#33334e' : '#c3c9c6')
  sky.addColorStop(1, night ? '#76534a' : '#dcd4c2')
  c.fillStyle = sky
  c.fillRect(0, 0, W, H)
  // Far blocks, small and pale in the haze, with a scatter of lit rooms after dark.
  for (let x = -20; x < W;) {
    const wide = 24 + r() * 60, top = H * (.34 + r() * .3)
    c.fillStyle = night ? '#1d2138' : ['#a3a8a6', '#b0aca0', '#969f9f'][Math.floor(r() * 3)]
    c.fillRect(x, top, wide, H - top)
    for (let j = top + 6; j < H * .85; j += 11) for (let i = x + 4; i < x + wide - 5; i += 9) {
      const on = r()
      if (night && on > .2) continue
      c.fillStyle = night ? on < .13 ? '#d9a760' : '#a9c8bd' : '#6f777866'
      c.fillRect(i, j, 4, night ? 4 : 5)
    }
    x += wide + r() * 16
  }
  // The neighbour across the gap: stained render, barred windows, a few with someone still up.
  const left = r() < .5 ? -10 : W * .46, wide = W * .58, roof = H * (.46 + r() * .1)
  c.fillStyle = night ? '#100f15' : '#7f786a'
  c.fillRect(left, roof, wide, H - roof)
  c.fillStyle = night ? '#24212a' : '#9a927f'
  c.fillRect(left - 3, roof - 5, wide + 6, 9)
  for (let i = 0; i < 26; i++) {
    c.fillStyle = night ? '#00000030' : '#3a2c1a30'
    c.fillRect(left + r() * wide, roof + 4, 2 + r() * 7, 20 + r() * H * .5)
  }
  for (let j = roof + 16; j < H; j += 54) for (let i = left + 14; i < left + wide - 36; i += 52) {
    const on = r(), x = i + r() * 6
    if (night && on < .34) {
      const lamp = on < .2 ? '255,190,105' : '195,232,214'
      const spill = c.createRadialGradient(x + 15, j + 17, 4, x + 15, j + 17, 40)
      spill.addColorStop(0, `rgba(${lamp},.4)`); spill.addColorStop(1, `rgba(${lamp},0)`)
      c.fillStyle = spill
      c.fillRect(x - 25, j - 23, 80, 80)
      c.fillStyle = `rgb(${lamp})`
    } else c.fillStyle = night ? '#1b1c27' : '#343a3b'
    c.fillRect(x, j, 30, 34)
    // A curtain or a shirt across part of the pane, then the bars over it.
    c.fillStyle = night ? '#3a1d18a0' : ['#8b4b42', '#b9b19a', '#4d6470'][Math.floor(r() * 3)]
    c.fillRect(x + (r() < .5 ? 0 : 17), j, 13, 12 + r() * 22)
    c.fillStyle = night ? '#0b0a0e' : '#4a463e'
    for (let b = 0; b <= 30; b += 7.5) c.fillRect(x + b - 1, j, 2, 34)
    c.fillRect(x - 4, j + 34, 38, 4)
  }
  // Drain pipes down its face.
  c.fillStyle = night ? '#08080b' : '#4f4a40'
  for (let i = 0; i < 2; i++) c.fillRect(left + 8 + r() * (wide - 16), roof, 5, H)
  // Aerials on their poles, black against the sky.
  c.strokeStyle = night ? '#07070a' : '#3b3c3a'
  for (let i = 0; i < 2 + W / 130; i++) {
    const x = r() * W, foot = x > left && x < left + wide ? roof : H * .76, top = H * (.08 + r() * .28)
    c.lineWidth = 2.5
    c.beginPath(); c.moveTo(x, foot); c.lineTo(x + r() * 6 - 3, top); c.stroke()
    c.lineWidth = 1.5
    for (let k = 0; k < 4; k++) {
      const y = top + 4 + k * 7, long = 18 - k * 2
      c.beginPath(); c.moveTo(x - long, y + 2); c.lineTo(x + long, y - 2); c.stroke()
    }
  }
  // A line of washing slung above the near roof, and the parapet below it.
  const line = H * (.68 + r() * .08)
  c.lineWidth = 1.5
  c.beginPath(); c.moveTo(0, line - 6); c.quadraticCurveTo(W / 2, line + 8, W, line - 10); c.stroke()
  for (let i = 0; i < W / 70; i++) {
    const x = r() * W, long = 18 + r() * 30
    c.fillStyle = night ? ['#211f2b', '#2a1e22', '#1b2527'][i % 3] : ['#c9c4b2', '#8d4f46', '#4f6b78'][i % 3]
    c.beginPath(); c.moveTo(x, line); c.lineTo(x + 18, line + 1); c.lineTo(x + 20, line + long); c.lineTo(x - 3, line + long - 3); c.fill()
  }
  c.fillStyle = night ? '#0a090d' : '#6c665a'
  c.fillRect(0, H * .9, W, H * .1)
  c.fillStyle = night ? '#2b2730' : '#918a79'
  c.fillRect(0, H * .9, W, 4)
}

let night: T.Material | undefined, glass: T.Material | undefined, run: T.Material | undefined
const paints = new Map<string, T.MeshStandardMaterial>()
// Old gloss on timber: brush drag, grime, and flakes down to the grey wood.
function oldPaint(colour: string) {
  let m = paints.get(colour)
  if (m) return m
  const map = canvasMap(128, 256, c => {
    const r = random(57)
    c.fillStyle = colour
    c.fillRect(0, 0, 128, 256)
    for (let i = 0; i < 130; i++) { c.fillStyle = r() < .5 ? '#00000016' : '#ffffff10'; c.fillRect(r() * 128, r() * 256, 1 + r() * 2, 20 + r() * 70) }
    for (let i = 0; i < 90; i++) {
      const x = r() * 128, y = r() * 256, w = 2 + r() ** 3 * 16, h = 2 + r() * 9
      c.fillStyle = '#e4dcc4'; c.fillRect(x, y - 1, w, h)
      c.fillStyle = r() < .6 ? '#7d6e56' : '#4a3a26'; c.fillRect(x, y, w, h)
    }
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(30,20,8,${r() * .45})`; c.fillRect(r() * 128, r() * 256, 1 + r() * 3, 1 + r() * 3) }
  })
  m = new T.MeshStandardMaterial({ map, roughness: .46 })
  paints.set(colour, m)
  return m
}

// Limewash inside the thickness of the wall, gone green and brown where the rain drives in along the sill.
let limewash: T.MeshStandardMaterial | undefined
function reveal() {
  if (limewash) return limewash
  const map = canvasMap(256, 256, c => {
    const r = random(83)
    c.fillStyle = '#b9b198'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 150; i++) {
      c.fillStyle = ['#5a4626', '#3f4630', '#d8d2be', '#6e675a'][i % 4] + '38'
      c.beginPath(); c.ellipse(r() * 256, r() * 256, 4 + r() * 24, 3 + r() * 14, r() * 3, 0, 7); c.fill()
    }
    for (let i = 0; i < 1400; i++) { c.fillStyle = r() < .6 ? '#241a0e50' : '#fff8e050'; c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2) }
  })
  return limewash = new T.MeshStandardMaterial({ map, roughness: .93, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .03 })
}

// The day view dims with the sky. The night view is added over it and, like the lamps, fades to a ghost by day.
function outlook(w: T.Object3D, a: number, b: number, sill: number, head: number, seed: number) {
  const W = Math.round((b - a) * ppm), H = Math.round((head - sill) * ppm)
  const at: [number, number, number] = [(a + b) / 2, (sill + head) / 2, outer]
  const shape = new T.PlaneGeometry(b - a, head - sill)
  const day = fromSky(new T.MeshBasicMaterial({ map: canvasMap(W, H, c => view(c, W, H, seed, false)), color: '#c8c8c4' }))
  add(w, shape, day, at)
  night = new T.MeshBasicMaterial({ map: canvasMap(W, H, c => view(c, W, H, seed, true)), transparent: true, depthWrite: false, blending: T.AdditiveBlending })
  night.userData.lamp = true
  add(w, shape, night, [at[0], at[1], outer + .001])
}

// One narrow light on its hinges, swung back into the room, with its dirty pane and stay.
function openLight(w: T.Object3D, x: number, sill: number, head: number, wide: number, side: -1 | 1, paint: T.Material) {
  const leaf = new T.Group(), tall = head - sill - .05, iron = finish('#37312b', .5, .6)
  leaf.position.set(x, sill + .025, .022)
  leaf.rotation.y = side > 0 ? -.42 : Math.PI + .42
  w.add(leaf)
  for (const u of [.017, wide - .017]) block(leaf, [u, tall / 2, 0], [.034, tall, .028], paint)
  for (const [y, deep] of [[.022, .044], [tall * .62, .018], [tall - .017, .034]]) block(leaf, [wide / 2, y, 0], [wide - .066, deep, .024], paint)
  glass ??= new T.MeshStandardMaterial({ color: '#8fa4a0', roughness: .08, metalness: .1, transparent: true, opacity: .2, depthWrite: false, side: T.DoubleSide })
  add(leaf, new T.PlaneGeometry(wide - .06, tall - .05), glass, [wide / 2, tall / 2, 0])
  bar(leaf, [wide - .03, tall * .36, .014], [wide - .03, tall * .36, .036], .005, iron)
  for (const y of [.05, tall - .05]) bar(w, [x, sill + y, .022], [x, sill + y + .045, .022], .008, iron)
}

export function tenthWindow(w: T.Object3D, { u: [a, b], h: [sill, head], cloth, paint: colour, hinge, seed }: TenthWindow) {
  const wide = b - a, tall = head - sill, mid = (a + b) / 2, paint = oldPaint(colour), plaster = reveal()
  const iron = finish('#4a2e1c', .75, .35)
  outlook(w, a, b, sill, head, seed)

  // The reveal, a few millimetres inside the shell's own opening, and two rusted flats tying the bars.
  const depth = -outer + .004, z = -depth / 2 - .001
  for (const x of [a + .003, b - .003]) block(w, [x, (sill + head) / 2, z], [.006, tall, depth], plaster)
  for (const y of [sill + .003, head - .003]) block(w, [mid, y, z], [wide - .012, .006, depth], plaster)
  for (const y of [sill + tall / 3, sill + tall * 2 / 3]) block(w, [mid, y, rails], [wide - .012, .014, .005], iron)

  // The fixed frame: jambs, head, and a slender mullion for each further light.
  for (const x of [a, b]) block(w, [x, (sill + head) / 2, .006], [.048, tall, .032], paint)
  const lights = Math.max(2, Math.round(wide / .5))
  for (let i = 1; i < lights; i++) block(w, [a + wide * i / lights, (sill + head) / 2, -.004], [.026, tall, .022], paint)
  block(w, [mid, head + .004, .012], [wide + .1, .055, .044], paint)
  block(w, [mid, head + .037, .018], [wide + .14, .012, .056], paint)
  // A worn concrete sill with a nosing, and the apron under it.
  block(w, [mid, sill - .018, .045], [wide + .12, .036, .11], finish('#8b8475', .85))
  bar(w, [a - .06, sill - .012, .097], [b + .06, sill - .012, .097], .011, finish('#a29a89', .6))
  block(w, [mid, sill - .05, .008], [wide + .08, .03, .02], paint)

  const side = hinge === 'right' ? 1 : -1
  openLight(w, hinge === 'right' ? b : a, sill, head, Math.min(.33, wide / 2), side, paint)

  // The curtain, pushed well back to the far end of its wire.
  const gathered = Math.max(.17, wide * .24), from = hinge === 'right' ? a - .02 : b + .02 - gathered
  curtain(w, from, from + gathered, head + .07, tall + .14, cloth[0], cloth[1], [a - .06, b + .06])

  // On the sill, clear of the curtain: an enamel mug with its handle, and an empty bottle.
  const near = (d: number) => hinge === 'right' ? b - d : a + d
  const enamel = finish('#d8d3c0', .25), rim = finish('#2b3f66', .3)
  add(w, new T.CylinderGeometry(.031, .029, .07, 20), enamel, [near(.1), sill + .035, .055])
  add(w, new T.TorusGeometry(.031, .0028, 6, 20).rotateX(Math.PI / 2), rim, [near(.1), sill + .07, .055])
  add(w, new T.TorusGeometry(.021, .005, 6, 14), enamel, [near(.1) + side * .034, sill + .036, .055])
  const green = finish('#2f5440', .12, .15)
  const profile = [[0, 0], [.024, 0], [.026, .008], [.026, .095], [.011, .125], [.01, .155], [.013, .158], [0, .158]]
  add(w, new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 20), green, [near(.2), sill, .035])

  // Years of rain coming over the sill have run down the paint below.
  run ??= new T.MeshStandardMaterial({ map: canvasMap(256, 128, c => {
    const r = random(29)
    for (let i = 0; i < 70; i++) {
      const x = 14 + r() * 228, long = 20 + r() ** 2 * 108
      const fall = c.createLinearGradient(0, 0, 0, long)
      fall.addColorStop(0, `rgba(58,38,14,${.15 + r() * .4})`); fall.addColorStop(1, 'rgba(58,38,14,0)')
      c.fillStyle = fall
      c.fillRect(x, 0, 1 + r() * 6, long)
    }
  }), roughness: .9, transparent: true, depthWrite: false })
  still(add(w, new T.PlaneGeometry(wide + .1, .26), run, [mid, sill - .19, -.001])).castShadow = false
}
