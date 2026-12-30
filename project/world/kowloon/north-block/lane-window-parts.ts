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

// Keep the dark return inside the rendered jamb. The sill projects past both.
export function surround(f: Frame, y: number, w: number, h: number, render: string) {
  for (const s of [-1, 1]) {
    part(f, '#443e34', s * (w / 2 + .009), y, .041, .018, h, .078)
    part(f, render, s * (w / 2 + .05), y, .048, .060, h, .092)
  }
  part(f, render, 0, y + h / 2 + .046, .048, w + .16, .090, .092)
  part(f, '#6f6a5e', 0, y - h / 2 - .036, .061, w + .16, .070, .118)
  part(f, '#494237', 0, y - h / 2 - .089, .013, w + .1, .034, .022)
}

// End shoes take the place of the last length of bar. The flat ties sit on the lane side (P13, P24).
export function ironBars(f: Frame, y: number, w: number, h: number, out: number, gap = .11, iron = '#33291f') {
  const n = Math.max(2, Math.round(w / gap))
  const shoe = .035
  for (let k = 1; k < n; k++) {
    const u = -w / 2 + k * w / n
    part(f, iron, u, y, out, .016, h - 2 * shoe - .002, .016)
    for (const s of [-1, 1]) {
      const rust = s < 0 ? '#79452a' : '#543b2c'
      part(f, rust, u, y + s * (h - shoe) / 2, out, .026, shoe, .022)
    }
  }
  for (const v of [-.22, .24]) part(f, iron, 0, y + v * h, out + .015, w - .002, .028, .012)
}
