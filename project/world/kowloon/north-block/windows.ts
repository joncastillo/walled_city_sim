// Windows on the lane and road faces of the north block (study-4, study-12, blue1, P13).
// Ground floor: a rendered reveal and sill, a timber casement of dim panes and close iron bars.
// Upper floors: double casements, hinged at the sides and swinging forward, some open, some closed.
// Everything goes into the block's one merged mesh, so this adds no draw calls.
import * as T from 'three'
import { ironBars, part, surround, type Soup } from './lane-window-parts'
import { claimed, claimOpening } from './wall-claims'

type At = (u: number, out: number) => [number, number]
export type WindowSpot = { at: At, yaw: number, u: number, y: number, seed: number, dark: string, bars: string }

// A repeatable 0..1 value, so window choices never touch the block's own random stream.
const hash = (seed: number, k: number) => { const s = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s) }

const frames = ['#cfc8b4', '#8f9a8c', '#7d8a93', '#a8473c', '#d9d4c4']
const glass = ['#27313a', '#33403f', '#46565c', '#1d2428']
const cloth = ['#c8b9a0', '#9a4a3a', '#4a6a8a', '#d6d0c0', '#6b8a5a', '#b9a34a']
const lights = ['#1a2628', '#22302f', '#141c1e', '#5d776c']

export function groundWindow(soup: Soup, o: WindowSpot) {
  const { at, yaw, u, y, bars } = o
  const w = .8, h = .84
  const area = new T.Box3().setFromPoints([at(u - w / 2 - .12, .04), at(u + w / 2 + .12, .04)].map(([x, z], i) => new T.Vector3(x, i ? y + .55 : y - .55, z)))
  if (claimed(area)) return
  claimOpening(at(u - w / 2, .05), at(u + w / 2, .05))
  const f = { soup, yaw, at: (v: number, out: number) => at(u + v, out) }
  const seed = Math.round((at(u, 0)[0] + at(u, 0)[1]) * 10)
  const wood = ['#4a3a28', '#5d6a5e', '#8a8470'][Math.floor(hash(seed, 1) * 3)]
  surround(f, y, w, h, ['#6e6758', '#77756a', '#8a8373'][Math.floor(hash(seed, 2) * 3)])
  // Fit the lights between continuous stiles. The wider bottom rail stands proud of the glass.
  const stile = (i: number) => i % 2 ? .020 : .038
  const pitch = (w - stile(0) - .002) / 4
  const rails = [-h / 2 + .025, -h / 6, h / 6, h / 2 - .017]
  const widths = [.048, .022, .022, .032]
  for (let i = 0; i <= 4; i++) {
    const left = (i - 2) * pitch
    part(f, wood, left, y, .021, stile(i), h - .002, .038)
    if (i === 4) break
    const start = left + stile(i) / 2
    const span = pitch - (stile(i) + stile(i + 1)) / 2 - .002
    const centre = start + .001 + span / 2
    for (let j = 0; j < rails.length; j++) {
      part(f, wood, centre, y + rails[j], .020, span, widths[j], .036)
      if (j === 3) break
      const foot = rails[j] + widths[j] / 2, head = rails[j + 1] - widths[j + 1] / 2
      const pane = lights[Math.floor(hash(seed, 3 + i * 3 + j) * lights.length)]
      part(f, pane, centre, y + (foot + head) / 2, .010, span, head - foot - .002, .012)
    }
  }
  ironBars(f, y, w, h, .065, .11, bars)
}

export function casement(soup: Soup, o: WindowSpot & { dark: string }) {
  const { at, yaw, u, y, seed, dark } = o
  const w = 1.15, h = 1.1, leaf = .55, frame = frames[Math.floor(hash(seed, 1) * frames.length)]
  const open = hash(seed, 2) < .32
  const [rx, rz] = at(u, .035)
  soup.box(open || hash(seed, 3) < .12 ? '#0d0f10' : dark, rx, y, rz, w, h, .08, yaw)
  const f = { soup, yaw, at: (v: number, out: number) => at(u + v, out) }
  part(f, '#6f6a5e', 0, y - h / 2 - .04, .07, w + .2, .07, .14)
  part(f, '#5e594e', 0, y + h / 2 + .035, .06, w + .12, .07, .12)
  const pane = glass[Math.floor(hash(seed, 4) * glass.length)]
  // Some flats push bamboo drying poles out from the sill, with washing over them.
  if (hash(seed, 30) < .24) {
    for (const s of [-1, 1]) part(f, '#8c7440', s * .36, y - h / 2 + .02, .52, .032, .032, .86)
    for (let k = 0; k < 3; k++) if (hash(seed, 31 + k) < .7) {
      const long = .28 + hash(seed, 34 + k) * .34
      part(f, cloth[Math.floor(hash(seed, 37 + k) * cloth.length)], -.24 + k * .25, y - h / 2 + .03 - long / 2, .42 + k * .2, .2, long, .012)
    }
  }
  if (!open) {
    // Closed: a frame, two leaves of three lights each and a centre post.
    part(f, frame, 0, y, .08, w - .06, h - .06, .03)
    for (const s of [-1, 1]) for (const j of [-1, 0, 1]) part(f, hash(seed, 20 + s * 4 + j) < .12 ? '#8fa79a' : pane, s * .27, y + j * .3, .1, .46, .27, .02)
    if (hash(seed, 15) < .35) ironBars(f, y, w, h, .14, .14, o.bars)
    return
  }
  // Open: two leaves, each a thin frame with a pane, turned outward about the side hinges.
  const a = (.9 + hash(seed, 5) * .6) * (hash(seed, 6) < .3 ? .4 : 1)
  const turn = [a, hash(seed, 7) < .5 ? a : a * (.4 + hash(seed, 8) * .5)]
  ;[-1, 1].forEach((s, i) => {
    const t = turn[i], hx = s * (w / 2 - .02), cx = hx - s * Math.cos(t) * leaf / 2, co = .09 + Math.sin(t) * leaf / 2
    const [x, z] = at(u + cx, co)
    soup.box(frame, x, y, z, leaf, h - .08, .03, yaw + s * t)
    soup.box(pane, x, y + .01, z, leaf - .12, h - .22, .036, yaw + s * t)
    for (const v of [-.14, .16]) soup.box(frame, x, y + v, z, leaf - .1, .025, .042, yaw + s * t)
  })
  // Curtain or laundry inside some open windows.
  const c = hash(seed, 9)
  const [kx, kz] = at(u + (hash(seed, 10) - .5) * .5, .06)
  if (c < .35) soup.box(cloth[Math.floor(hash(seed, 11) * cloth.length)], kx, y + .08, kz, .5 + hash(seed, 12) * .35, h - .2, .02, yaw)
  else if (c < .5) { const [lx, lz] = at(u + (hash(seed, 13) - .5) * .5, .2); soup.box(cloth[Math.floor(hash(seed, 14) * cloth.length)], lx, y - .45, lz, .4, .6, .015, yaw) }
}
