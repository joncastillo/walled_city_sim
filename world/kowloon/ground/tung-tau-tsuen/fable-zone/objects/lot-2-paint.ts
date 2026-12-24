import * as T from 'three'
import { canvasMap } from '../../../../../../materials/canvas-map'
import { rng } from './lot-1-kit'
import { atlas, blotches, letters, runs, speckle, type Draw } from './lot-1-paint'
import boardPicture from '../assets/lot-2/board.webp?url'
import pricesPicture from '../assets/lot-2/prices.webp?url'

// The painted maps of the noodle and congee shop: its boards and bills, the striped canvas of its blind and the
// brushed steel of its counter. The name board and the price list are hand-lettered boards, a job for a painted
// picture (docs-project/scene-workflow.md, "Choose the surface"): they are the files in ../assets/lot-2/, which are
// the flat guides drawn by guide.mjs there (from the two drawings below) until the owner's PC repaints them. The shop and every word on it are invented; the wording uses only characters the
// project's brush files hold.
type C2 = CanvasRenderingContext2D

// Cheung Kee congee and noodles.
const NAME = '\u{7965}\u{8a18}\u{7ca5}\u{9eb5}'
// Fresh fish congee, pork congee, pork offal congee, fish noodles, rice noodles, pork noodles.
const DISHES = ['\u{9bae}\u{9b5a}\u{7ca5}', '\u{8c6c}\u{8089}\u{7ca5}', '\u{8c6c}\u{96dc}\u{7ca5}', '\u{9b5a}\u{9eb5}', '\u{7c73}\u{7c89}', '\u{8c6c}\u{8089}\u{9eb5}']
const PRICES = ['\u{4e5d}\u{5143}', '\u{4e94}\u{5143}', '\u{4e5d}\u{5143}', '\u{4e94}\u{5143}', '\u{4e94}\u{5143}', '\u{4e5d}\u{5143}']

// The name board: red brush characters on cream, read from the right, greasy from the cooking below.
const board: Draw = (c, w, h) => {
  c.fillStyle = '#e6dfc9'; c.fillRect(0, 0, w, h)
  blotches(c, w, h, 16, 401, ['rgba(130,110,70,.14)', 'rgba(255,252,240,.18)'], .2)
  letters(c, NAME, 60, 6, w - 60, h - 6, '#a51f18')
  c.strokeStyle = '#a51f18'; c.lineWidth = 5; c.strokeRect(12, 12, w - 24, h - 24)
  runs(c, w, 0, 110, 403, h * 1.2, '90,72,44', .32)
  const smoke = c.createLinearGradient(0, h * .5, 0, h); smoke.addColorStop(0, 'rgba(70,56,36,0)'); smoke.addColorStop(1, 'rgba(70,56,36,.35)')
  c.fillStyle = smoke; c.fillRect(0, h * .5, w, h * .5)
  speckle(c, w, h, w * h / 50, 405, .14, 2)
}

// The price list on the counter front: dishes down the board in black, prices in red beneath each.
const prices: Draw = (c, w, h) => {
  c.fillStyle = '#e9e4d3'; c.fillRect(0, 0, w, h)
  const n = DISHES.length, cell = w / n
  DISHES.forEach((dish, i) => {
    const x1 = w - i * cell, x0 = x1 - cell
    letters(c, dish, x0 + 6, 12, x1 - 6, h * .66, '#1b1916', true)
    letters(c, PRICES[i], x0 + 10, h * .7, x1 - 10, h - 12, '#a51f18', true)
    c.fillStyle = 'rgba(60,50,40,.35)'; c.fillRect(x0, 8, 2, h - 16)
  })
  blotches(c, w, h, 12, 411, ['rgba(120,96,56,.2)'], .25)
  runs(c, w, 0, 26, 413, h, '100,80,50', .25); speckle(c, w, h, 2500, 415, .12, 2)
  c.strokeStyle = '#3a2a20'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6)
}

// Red paper slips pasted on the wall inside, one dish each, curling and faded.
const slips: Draw = (c, w, h) => {
  const n = 5, cell = w / n, r = rng(421)
  for (let i = 0; i < n; i++) {
    c.fillStyle = ['#c23a2c', '#cf5a3e', '#b9342a', '#d4694a', '#c8452f'][i]; c.fillRect(i * cell, 0, cell, h)
    letters(c, DISHES[i], i * cell + 8, 10, (i + 1) * cell - 8, h - 10, '#17130f', true)
    c.fillStyle = 'rgba(255,230,200,' + (.1 + r() * .2) + ')'; c.fillRect(i * cell, h * r() * .6, cell, h * .3)
  }
  speckle(c, w, h, 2000, 423, .14, 2)
}

// A calendar pad of the kind every shop hung: a red head with the character for good fortune, the day's sheet below.
const calendar: Draw = (c, w, h) => {
  c.fillStyle = '#b72a22'; c.fillRect(0, 0, w, h * .3)
  c.fillStyle = '#ece7d6'; c.fillRect(0, h * .3, w, h * .7)
  letters(c, '\u{798f}', 10, 4, w - 10, h * .28, '#f0d890')
  c.fillStyle = '#b72a22'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + h * .46 + 'px Georgia, serif'; c.fillText('24', w / 2, h * .62)
  speckle(c, w, h, 500, 431, .12, 2)
}

// Awning canvas: broad blue and white stripes down the fall, sun-faded, with mildew and rust at the frame.
function stripes(c: C2) {
  const s = 256
  c.fillStyle = '#e4e0d2'; c.fillRect(0, 0, s, s)
  c.fillStyle = '#3f5f8f'; c.fillRect(0, 0, s / 2, s)
  for (let i = 0; i < s; i += 2) { c.fillStyle = 'rgba(30,30,40,.06)'; c.fillRect(i, 0, 1, s); c.fillRect(0, i, s, 1) }
  blotches(c, s, s, 26, 441, ['rgba(236,230,214,.22)', 'rgba(70,74,58,.2)', 'rgba(110,84,50,.14)'], .16)
  speckle(c, s, s, 4000, 443, .12, 2)
}

// Stainless sheet: brushed along its length, dulled by grease and wiped in arcs.
function steel(c: C2) {
  const s = 256, r = rng(451)
  c.fillStyle = '#c3c6c4'; c.fillRect(0, 0, s, s)
  for (let i = 0; i < 700; i++) { c.fillStyle = r() < .5 ? 'rgba(255,255,255,' + r() * .18 + ')' : 'rgba(40,44,46,' + r() * .16 + ')'; c.fillRect(r() * s, r() * s, 20 + r() * 120, 1) }
  blotches(c, s, s, 16, 453, ['rgba(110,96,60,.14)', 'rgba(255,255,255,.12)'], .2)
  for (let i = 0; i < 12; i++) { c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 6; c.beginPath(); c.arc(r() * s, r() * s, 30 + r() * 60, r() * 6, r() * 6 + 1.6); c.stroke() }
}

// What the steel mirrors: a small picture, all round, of what stands about the counter. Behind the cook the
// white-tiled room with its two tube lamps; in front the bright street under the shade of the blind, the pale
// estate across the road; terrazzo below. A painted stand-in, not a capture of the scene.
function around(c: C2) {
  const w = 256, h = 128, r = rng(461)
  // The picture's middle is the view to -z (the street); its two ends meet at the back of the shop.
  const street = c.createLinearGradient(0, 0, 0, h)
  street.addColorStop(0, '#5a6a8a'); street.addColorStop(.3, '#51607c'); street.addColorStop(.34, '#eef2f2'); street.addColorStop(.5, '#b8b6a8'); street.addColorStop(.56, '#8a877c'); street.addColorStop(1, '#77756c')
  c.fillStyle = street; c.fillRect(0, 0, w, h)
  for (let x = 70; x < 186; x += 14) { c.fillStyle = r() < .5 ? '#a9a79b' : '#96958a'; c.fillRect(x, 50 + r() * 6, 11, 16) }
  for (const [x0, x1] of [[0, 72], [184, 256]]) {
    const room = c.createLinearGradient(0, 0, 0, h)
    room.addColorStop(0, '#d6d0b8'); room.addColorStop(.3, '#e6e2d0'); room.addColorStop(.62, '#cfd0c6'); room.addColorStop(.66, '#8f918a'); room.addColorStop(1, '#a9aaa2')
    c.fillStyle = room; c.fillRect(x0, 0, x1 - x0, h)
    for (let x = x0; x < x1; x += 6) { c.fillStyle = 'rgba(90,90,80,.18)'; c.fillRect(x, 30, 1, 52) }
    for (let y = 30; y < 82; y += 6) { c.fillStyle = 'rgba(90,90,80,.18)'; c.fillRect(x0, y, x1 - x0, 1) }
  }
  // The tube lamps overhead, bright enough to throw a streak along every pot.
  c.fillStyle = '#ffffff'; c.fillRect(10, 10, 50, 4); c.fillRect(196, 10, 50, 4); c.fillRect(100, 4, 56, 3)
}
let mirror: T.Texture | undefined
function surroundings() {
  if (mirror) return mirror
  mirror = canvasMap(256, 128, around)
  mirror.mapping = T.EquirectangularReflectionMapping
  return mirror
}

// Wisps for the steam: soft white clots that join across every edge of the picture, so it can slide for ever.
function wisps(c: C2) {
  const s = 128, r = rng(471)
  c.clearRect(0, 0, s, s)
  for (let i = 0; i < 20; i++) {
    const x = r() * s, y = r() * s, rx = 8 + r() * 15, ry = rx * (1 + r() * .7), strength = .25 + r() * .4
    for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) {
      c.save(); c.translate(x + dx, y + dy); c.scale(1, ry / rx)
      const g = c.createRadialGradient(0, 0, 1, 0, 0, rx); g.addColorStop(0, 'rgba(255,255,255,' + strength + ')'); g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore()
    }
  }
}

// Steam that moves. Each sheet of a plume shows the wisps sliding up it at two speeds, swaying more the higher
// they go, inside an outline that is narrow at the pot, spreads, and is gone by the top. A sheet seen edge on
// would show as a bright line, so it fades as it turns its edge to the eye. tick is each sheet's onBeforeRender.
let vapour: { material: T.MeshBasicMaterial, tick: () => void } | undefined
export function risingSteam() {
  if (vapour) return vapour
  const time = { value: 0 }
  const material = new T.MeshBasicMaterial({ name: 'lot-2-steam', map: canvasMap(128, 128, wisps), transparent: true, depthWrite: false, opacity: .85, side: T.DoubleSide })
  material.onBeforeCompile = shader => {
    shader.uniforms.time = time
    // How squarely the sheet faces the eye, along the line of sight to this very point.
    shader.vertexShader = 'varying float vFace;\n' + shader.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvFace = abs(dot(normalize(normalMatrix * normal), normalize(mvPosition.xyz)));')
    shader.fragmentShader = 'uniform float time; varying float vFace;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      float sheet = floor(vMapUv.x), across = fract(vMapUv.x), rise = vMapUv.y;
      float sway = sin(rise * 5. - time * .9 + sheet * 2.1) * .11 * rise + sin(rise * 11. - time * 1.7 + sheet) * .03;
      float wisp = texture2D(map, vec2(across * .9 + sway + sheet * .37, rise * .8 - time * .16)).a
        + texture2D(map, vec2(across * 1.7 - sway + sheet * .61, rise * 1.5 - time * .27)).a;
      // Clots and gaps, not an even haze.
      wisp = smoothstep(.12, .85, wisp) * .8;
      float wide = mix(.12, .4, rise), off = abs(across + sway - .5);
      // Soft to its very middle, so no core stands as a column; and it never reaches the sheet's own edges,
      // which would show as straight lines.
      float plume = pow(1. - smoothstep(0., wide, off), 1.5) * smoothstep(0., .07, rise) * (1. - smoothstep(.35, .95, rise))
        * smoothstep(0., .16, across) * smoothstep(1., .84, across);
      diffuseColor = vec4(vec3(1.), wisp * plume * opacity * smoothstep(.3, .8, vFace));`)
  }
  return vapour = { material, tick: () => { time.value = performance.now() / 1000 } }
}

export type ShopMaps = ReturnType<typeof make>
let made: ShopMaps | undefined
export function shopMaps() { return made ??= make() }

// The drawings the guide pictures are made from (../assets/lot-2/guide.mjs).
export const guides: Record<string, [number, number, Draw]> = { board: [1024, 180, board], prices: [600, 360, prices] }

// A cell of the sheet that shows a picture file once it has come, and the drawing in code until then.
export function pictured(url: string, drawn: Draw, arrived: () => void): Draw {
  const picture = new Image()
  let ready = false
  picture.onload = () => { ready = true; arrived() }
  picture.src = url
  return (c, w, h) => ready ? c.drawImage(picture, 0, 0, w, h) : drawn(c, w, h)
}

function make() {
  // When a picture arrives the sheet's cells are painted again, each in its own place.
  const cells: Record<string, [number, number, number, number, Draw]> = {}
  const again = () => {
    const c = (sheet.map.image as HTMLCanvasElement).getContext('2d')
    if (!c) return
    for (const [x, y, w, h, paint] of Object.values(cells)) { c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); paint(c, w, h); c.restore() }
    sheet.map.needsUpdate = true
  }
  Object.assign(cells, { board: [0, 0, 1024, 180, pictured(boardPicture, board, again)], prices: [0, 184, 600, 360, pictured(pricesPicture, prices, again)], slips: [604, 184, 400, 300, slips], calendar: [604, 488, 160, 220, calendar] })
  const sheet = atlas(1024, cells, true)
  return {
    rect: sheet.rect,
    signs: new T.MeshStandardMaterial({ map: sheet.map, roughness: .65, vertexColors: true }),
    canvas: new T.MeshStandardMaterial({ map: canvasMap(256, 256, stripes), roughness: .95, vertexColors: true, side: T.DoubleSide }),
    steel: new T.MeshStandardMaterial({ map: canvasMap(256, 256, steel), roughness: .32, metalness: .72, vertexColors: true, envMap: surroundings(), envMapIntensity: .85 }),
    glow: new T.MeshStandardMaterial({ color: '#f4f8f2', emissive: '#e8f4ec', emissiveIntensity: 1.6, roughness: .4, vertexColors: true }),
  }
}
