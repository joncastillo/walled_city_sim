import settings from './data/settings.json'

const kerbs = settings.kerbs
const join = kerbs.at(-1)![0]

// The same section as the paint and kerb mesh, interpolated at either axle.
// Lanes two and three each sit one eighth of the road width off the centre.
export function laneAt(x: number, lane: number) {
  const f = lane ? .375 : .625
  for (let i=kerbs.length-1; i>0; i--) {
    const [x0,n0,s0] = kerbs[i-1], [x1,n1,s1] = kerbs[i]
    if (x<x0 && i>1) continue
    const t = Math.max(0,Math.min(1,(x-x0)/(x1-x0)))
    const n = n0+(n1-n0)*t, s = s0+(s1-s0)*t
    return n+(s-n)*f
  }
  throw new Error('Missing road sections')
}

export function trafficLine(x: number, lane: number, half: number) {
  if (x >= join+half) return
  const front = laneAt(x+half,lane), rear = laneAt(x-half,lane)
  return {z:(front+rear)/2, angle:Math.atan2(front-rear,2*half)}
}
