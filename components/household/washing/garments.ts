import * as T from 'three'

// Pegged washing that hangs in folds. Each fits a box one unit wide and tall about the origin, so an
// instance scales it to size; depth is in metres and is left at a scale of one.
type Corner = [number, number]

// A strip of cloth between four corners (top left, top right, bottom left, bottom right) with creases down it.
function panel(out: { at: number[], uv: number[], index: number[] }, [a, b, c, d]: Corner[], folds: number, phase: number, lift: number, fine: number) {
  const across = Math.round(8 * fine), down = Math.round(9 * fine), base = out.at.length / 3
  for (let j = 0; j <= down; j++) {
    const v = j / down
    for (let i = 0; i <= across; i++) {
      const u = i / across
      const x = (a[0] * (1 - u) + b[0] * u) * (1 - v) + (c[0] * (1 - u) + d[0] * u) * v
      let y = (a[1] * (1 - u) + b[1] * u) * (1 - v) + (c[1] * (1 - u) + d[1] * u) * v
      // Creases deepen and the hem droops unevenly away from the pegs.
      const z = lift + Math.sin(u * Math.PI * folds + phase + v * 1.3) * (.008 + .03 * v) + Math.sin(u * 11 + v * 7 + phase) * .006
      if (j === down) y += .018 * Math.sin(u * 8 + phase)
      out.at.push(x, y, z)
      out.uv.push(x + .5 + phase * .13, y + .5)
    }
  }
  for (let j = 0; j < down; j++) for (let i = 0; i < across; i++) {
    const p = base + j * (across + 1) + i, q = p + across + 1
    out.index.push(p, q, p + 1, p + 1, q, q + 1)
  }
}

function cloth(panels: [Corner[], number, number, number?][], fine: number) {
  const out = { at: [] as number[], uv: [] as number[], index: [] as number[] }
  for (const [corners, folds, phase, lift = 0] of panels) panel(out, corners, folds, phase, lift, fine)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(out.at, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(out.uv, 2))
  geometry.setIndex(out.index)
  geometry.computeVertexNormals()
  return geometry
}

// Body with a waist, and two sleeves falling from the shoulders.
// fine under 1 makes a coarser mesh, for washing seen only from across a street.
export const shirtShape = (fine = 1) => cloth([
  [[[-.27, .47], [.27, .47], [-.25, .02], [.25, .02]], 3, .4],
  [[[-.25, .02], [.25, .02], [-.3, -.5], [.29, -.48]], 3, 1.1],
  [[[-.27, .47], [-.19, .24], [-.5, .12], [-.38, -.04]], 1.5, 2.2, .012],
  [[[.19, .24], [.27, .47], [.36, -.06], [.49, .1]], 1.5, .9, .012],
], fine)

// A waistband and two legs that fall a little apart.
export const trousersShape = (fine = 1) => cloth([
  [[[-.3, .5], [.3, .5], [-.33, .2], [.33, .2]], 3, .2],
  [[[-.33, .2], [-.005, .2], [-.36, -.48], [-.11, -.5]], 2, 1.7],
  [[[.005, .2], [.33, .2], [.1, -.49], [.36, -.5]], 2, 2.8, .008],
], fine)
