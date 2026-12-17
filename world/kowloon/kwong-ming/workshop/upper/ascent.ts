import { hall, hallEnd, nextFlight, secondY } from './plan'

const {steps, rise, tread} = nextFlight
const run = steps*tread
const span = run + 1.16
const climb = steps*rise
export const flights = Array.from({length:4}, (_,i) => {
  const start = hallEnd-i*span
  return {start, end:start-run, landing:start-span, y:secondY+i*climb, high:secondY+(i+1)*climb}
})
export const roof = { west:-49, east:flights[3].landing, north:-5.6, south:3.4, y:flights[3].high }

export function upperRoute(x:number, z:number, r:number) {
  if (x > hallEnd+r) return false
  if (x > roof.east-.08-r && z > hall[0]+r && z < hall[1]-r) return true
  return x > roof.west+.08+r && x < roof.east-.08-r &&
    z > roof.north+.08+r && z < roof.south-.08-r
}

export function ascentY(x:number) {
  for (const flight of flights) {
    if (x < flight.landing) continue
    const step = (flight.start-x)/tread
    return flight.y + Math.max(0, Math.min(steps, step*2, step+.5))*rise
  }
  return roof.y
}
