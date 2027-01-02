// Loaded for the survey only. The city compiler has already inset these polygons for Mei.
import { clears } from './plan'

export type RoofFoot = { x:number, y:number, z:number }
export type RoofLink = { id:string, kind:string, lots:string[], at:number[], y:number[] }
type Deck = { lot:string, y:number, bounds:number[], polygons:number[][][] }
type Routes = { decks:Deck[], links:RoofLink[] }
export type Landing = { way:RoofLink, end:0|1, here:RoofFoot, there:RoofFoot }

const decks = new Map<number,Deck[]>()
const exits = new Map<string,Landing[]>()
const zone = (x:number,z:number) => 65536*Math.floor(x/12)+Math.floor(z/12)
const foot = (r:RoofLink,i:number) => ({ x:r.at[2*i], z:r.at[2*i+1], y:r.y[i]+.006 })

export function installDecks(data:Routes) {
  decks.clear()
  exits.clear()
  for (const deck of data.decks) {
    const [w,n,e,s] = deck.bounds
    for (let i=Math.floor(w/12);i<=Math.floor(e/12);i++) {
      for (let j=Math.floor(n/12);j<=Math.floor(s/12);j++) {
        const k = zone(i*12,j*12)
        if (!decks.has(k)) decks.set(k,[])
        decks.get(k)!.push(deck)
      }
    }
  }
  for (const way of data.links) {
    for (const end of [0,1] as const) {
      const k = way.lots[end]
      if (!exits.has(k)) exits.set(k,[])
      exits.get(k)!.push({way,end,here:foot(way,end),there:foot(way,1-end)})
    }
  }
}

export async function loadDecks() {
  if (!decks.size) installDecks((await import('./data/roof-walk.json')).default)
}

export function roofAt(x:number,z:number,y:number,radius=.21) {
  if (y<4.9) return
  const list = decks.get(zone(x,z))
  if (!list) return
  for (const deck of list) {
    if (Math.abs(y-deck.y)>.022) continue
    const [w,n,e,s] = deck.bounds
    if (x<w || x>e || z<n || z>s) continue
    if (deck.polygons.some(rings => clears(rings,x,z,Math.max(0,radius-.21)))) return deck
  }
}

// Check the straight approach as well as the endpoint. Avoid catching a ladder through a shed wall.
export function onDeck(pos:RoofFoot,x:number,z:number,lot:string) {
  const steps = Math.max(1,Math.ceil(Math.hypot(x-pos.x,z-pos.z)/.045))
  for (let i=1;i<=steps;i++) {
    const px = pos.x+(x-pos.x)*i/steps, pz = pos.z+(z-pos.z)*i/steps
    if (roofAt(px,pz,pos.y)?.lot!==lot) return false
  }
  return true
}

export function nearestCrossing(pos:RoofFoot) {
  const deck = roofAt(pos.x,pos.z,pos.y)
  if (!deck) return
  let shortest = 1.85, selected:Landing|undefined
  for (const candidate of exits.get(deck.lot) ?? []) {
    const distance = Math.hypot(candidate.here.x-pos.x,candidate.here.z-pos.z)
    if (distance>=shortest || !onDeck(pos,candidate.here.x,candidate.here.z,deck.lot)) continue
    shortest = distance
    selected = candidate
  }
  return selected
}

export function roofName(lot:string) {
  if (lot==='yi-hok') return 'Yi Hok Building / Rooftop'
  if (lot==='back-30') return 'Lung Chun Back Road / Rooftop'
  return 'Walled City / Rooftop'
}
