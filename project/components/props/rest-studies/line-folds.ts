import * as T from 'three'

export type Cut = 'shirt' | 'trousers' | 'towel' | 'shorts'
export const cordRadius = .004
const foldRadius = cordRadius + .001

// Half widths at successive drops. Keep a row at each change of cut.
function outline(cut: Cut): [number, number][] {
  switch (cut) {
    case 'shirt': return [[0, .3], [.31, .5], [.44, .39], [.46, .27], [.72, .28], [1, .32]]
    case 'trousers': return [[0, .36], [.34, .38], [1, .45]]
    case 'shorts': return [[0, .4], [.5, .43], [1, .49]]
    case 'towel': return [[0, .47], [1, .5]]
  }
}

// Dimensions in metres. Follow the cord across the shoulders but let the folds fall vertically.
export function lineFolds(cut: Cut, width: number, length: number, phase: number, height: (x: number) => number) {
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const vertex = (x: number, y: number, z: number, u: number, v: number, rear = false) => {
    positions.push(x, y, z)
    uv.push(cut === 'shirt' ? (u + Number(rear)) / 2 : u, v)
    return positions.length / 3 - 1
  }
  const join = (a: number[], b: number[], reverse = false) => {
    for (let i = 1; i < a.length; i++) {
      const l = i - 1
      if (reverse) indices.push(a[l], a[i], b[l], b[l], a[i], b[i])
      else indices.push(a[l], b[l], a[i], b[l], b[i], a[i])
    }
  }
  const profile = outline(cut)
  const towel = cut === 'towel', legs = cut === 'shorts' || cut === 'trousers'
  const crotch = profile[1][0]
  const columns = 10
  for (const side of [-1, 1]) {
    const row = (make: (u: number) => number) => Array.from({ length: columns + 1 }, (_, i) => make(side * i / columns))
    // Wrap the crown over the rope. Allow for the slope of the line at the high end.
    const crown = Array.from({ length: 9 }, (_, k) => row(u => {
      const x = u * width * profile[0][1], angle = k * Math.PI / 8
      const slope = (height(x + .001) - height(x - .001)) / .002
      return vertex(x, height(x) + foldRadius * Math.hypot(1, slope) * Math.sin(angle),
        foldRadius * Math.cos(angle), .5 + x / width, .998)
    }))
    for (let k = 1; k < crown.length; k++) join(crown[k - 1], crown[k], side > 0)

    let front = crown[0], back = crown[8]
    if (cut === 'shirt') {
      back = back.map(i => vertex(positions[3 * i], positions[3 * i + 1], positions[3 * i + 2], 2 * uv[2 * i], .998, true))
    }
    for (let k = 1; k < profile.length; k++) {
      const [start, a] = profile[k - 1], [end, b] = profile[k]
      const steps = Math.ceil((end - start) * 18)
      for (let j = 1; j <= steps; j++) {
        const drop = start + (end - start) * j / steps
        const outer = a + (b - a) * j / steps
        const gap = legs ? Math.max(0, (drop - crotch) / (1 - crotch)) * (cut === 'shorts' ? .1 : .15) : 0
        const face = (sign: number) => row(u => {
          const t = side * gap + u * (outer - gap), x = t * width
          const fall = towel && sign < 0 ? .59 : 1
          const y = height(x) - length * fall * drop * (1 + .035 * Math.sin(t * 8 + phase))
          const loose = Math.max(0, (drop - .15) / .85) * (.007 + width * .045)
          const bend = loose * (Math.sin(t * 16 + phase + drop * 2) + .32 * Math.sin(t * 29 - drop * 9 + phase))
          const depth = foldRadius + loose * (.55 + .32 * Math.cos(t * 20 + phase))
          return vertex(x, y, bend + sign * depth, .5 + t * .996, .998 - drop * .996, sign < 0)
        })
        const next = face(1), rear = face(-1)
        join(front, next, side < 0)
        join(back, rear, side > 0)
        // Sew the sides, leaving the cuffs and lower edges open to the view from below.
        const sew = (i: number, flip: boolean) => join([front[i], back[i]], [next[i], rear[i]], flip)
        if (!towel && !(cut === 'shirt' && k === 2)) sew(columns, side < 0)
        if (gap > 0) sew(0, side > 0)
        front = next
        back = rear
      }
    }
    // Turn each bottom edge inward around a narrow rolled hem.
    for (const sign of [-1, 1]) {
      const edge = sign > 0 ? front : back
      const edgeU = (i: number) => cut === 'shirt' ? 2 * uv[2 * i] - Number(sign < 0) : uv[2 * i]
      let prev = edge
      for (let k = 1; k <= 4; k++) {
        const angle = k * Math.PI / 4
        const lip = edge.map(i => vertex(positions[3 * i], positions[3 * i + 1] - .0016 * Math.sin(angle),
          positions[3 * i + 2] - sign * .0016 * (1 - Math.cos(angle)), edgeU(i), .004, sign < 0))
        join(prev, lip, side !== sign)
        prev = lip
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}
