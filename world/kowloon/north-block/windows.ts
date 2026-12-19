// Windows on the lane and road faces of the north block (study-4, study-12, blue1).
// Ground floor: plain holes with iron bars and a cross bar, set in a dark reveal.
// Upper floors: double casements, hinged at the sides and swinging forward, some open, some closed.
// Everything goes into the block's one merged mesh, so this adds no draw calls.

type Soup = { box(color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw?: number): void }
type At = (u: number, out: number) => [number, number]
export type WindowSpot = { at: At, yaw: number, u: number, y: number, seed: number, dark: string, bars: string }

// A repeatable 0..1 value, so window choices never touch the block's own random stream.
const hash = (seed: number, k: number) => { const s = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s) }

const frames = ['#cfc8b4', '#8f9a8c', '#7d8a93', '#a8473c', '#d9d4c4']
const glass = ['#27313a', '#33403f', '#46565c', '#1d2428']
const cloth = ['#c8b9a0', '#9a4a3a', '#4a6a8a', '#d6d0c0', '#6b8a5a', '#b9a34a']

export function groundWindow(soup: Soup, o: WindowSpot) {
  const { at, yaw, u, y, bars, dark } = o
  const w = .9, h = .8
  const [rx, rz] = at(u, .04)
  soup.box('#47423a', rx, y, rz, w + .2, h + .2, .08, yaw)
  const [hx, hz] = at(u, .075)
  soup.box('#050607', hx, y, hz, w, h, .04, yaw)
  for (let k = -2; k <= 2; k++) { const [bx, bz] = at(u + k * w / 4.6, .11); soup.box(bars, bx, y, bz, .02, h + .06, .025, yaw) }
  const [cx, cz] = at(u, .125)
  soup.box(bars, cx, y + .05, cz, w + .04, .025, .025, yaw)
  void dark
}

export function casement(soup: Soup, o: WindowSpot & { dark: string }) {
  const { at, yaw, u, y, seed, dark } = o
  const w = 1.15, h = 1.1, leaf = .55, frame = frames[Math.floor(hash(seed, 1) * frames.length)]
  const open = hash(seed, 2) < .32
  const [rx, rz] = at(u, .035)
  soup.box(open || hash(seed, 3) < .12 ? '#0d0f10' : dark, rx, y, rz, w, h, .08, yaw)
  const pane = glass[Math.floor(hash(seed, 4) * glass.length)]
  if (!open) {
    // Closed: a frame with two glass panes and a centre post.
    const [fx, fz] = at(u, .08)
    soup.box(frame, fx, y, fz, w - .06, h - .06, .03, yaw)
    for (const s of [-1, 1]) { const [gx, gz] = at(u + s * .27, .1); soup.box(pane, gx, y, gz, .47, h - .22, .02, yaw) }
    return
  }
  // Open: two leaves, each a thin frame with a pane, turned outward about the side hinges.
  const a = (.9 + hash(seed, 5) * .6) * (hash(seed, 6) < .3 ? .4 : 1)
  const turn = [a, hash(seed, 7) < .5 ? a : a * (.4 + hash(seed, 8) * .5)]
  ;[-1, 1].forEach((s, i) => {
    const t = turn[i], hx = s * (w / 2 - .02), cx = hx - s * Math.cos(t) * leaf / 2, co = .09 + Math.sin(t) * leaf / 2
    const [x, z] = at(u + cx, co)
    soup.box(frame, x, y, z, leaf, h - .08, .03, yaw + s * t)
    const [px, pz] = at(u + cx, co + .0)
    soup.box(pane, px, y + .01, pz, leaf - .12, h - .22, .036, yaw + s * t)
  })
  // Curtain or laundry inside some open windows.
  const c = hash(seed, 9)
  const [kx, kz] = at(u + (hash(seed, 10) - .5) * .5, .06)
  if (c < .35) soup.box(cloth[Math.floor(hash(seed, 11) * cloth.length)], kx, y + .08, kz, .5 + hash(seed, 12) * .35, h - .2, .02, yaw)
  else if (c < .5) { const [lx, lz] = at(u + (hash(seed, 13) - .5) * .5, .2); soup.box(cloth[Math.floor(hash(seed, 14) * cloth.length)], lx, y - .45, lz, .4, .6, .015, yaw) }
}
