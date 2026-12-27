// Shared pieces for the alley windows. u runs along the wall from the window centre, out runs from the wall face
// into the lane, y is height; all in metres. Soup boxes are (along wall, tall, deep) once turned by yaw.
export type Soup = { box(color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw?: number): void }
export type Frame = { soup: Soup, at: (u: number, out: number) => [number, number], yaw: number }

export const part = ({ soup, at, yaw }: Frame, color: string, u: number, y: number, out: number, w: number, h: number, d: number) => {
  const [x, z] = at(u, out)
  soup.box(color, x, y, z, w, h, d, yaw)
}

// The sides of a deep reveal, a shadow under its head and a chipped concrete sill (P13, P33).
export function reveal(f: Frame, y: number, w: number, h: number, sill: string) {
  for (const s of [-1, 1]) part(f, '#2c2721', s * (w / 2 + .02), y, .04, .04, h, .08)
  part(f, '#2c2721', 0, y + h / 2 + .02, .04, w + .08, .04, .08)
  part(f, sill, 0, y - h / 2 - .035, .06, w + .16, .07, .12)
  part(f, '#2a261f', 0, y - h / 2 - .085, .012, w + .1, .035, .024)
}

// The ground floor windows of the other faces keep a plain rendered surround and even bars (windows.ts).
export function surround(f: Frame, y: number, w: number, h: number, render: string) {
  for (const s of [-1, 1]) part(f, render, s * (w / 2 + .04), y, .04, .08, h, .08)
  part(f, render, 0, y + h / 2 + .045, .045, w + .16, .09, .09)
  reveal(f, y, w, h, '#6f6a5e')
}

// Upright iron bars with flat cross bars threaded over them, rusted at the fixings (P13, P24).
export function ironBars(f: Frame, y: number, w: number, h: number, out: number, gap = .11, iron = '#33291f') {
  const n = Math.max(2, Math.round(w / gap))
  for (let k = 1; k < n; k++) {
    const u = -w / 2 + k * w / n
    part(f, iron, u, y, out, .016, h, .016)
    for (const s of [-1, 1]) part(f, '#6a4128', u, y + s * (h / 2 - .02), out, .026, .035, .022)
  }
  for (const v of [-.22, .24]) part(f, iron, 0, y + v * h, out + .01, w + .03, .028, .012)
}
