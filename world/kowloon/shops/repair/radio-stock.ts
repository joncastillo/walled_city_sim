import * as T from 'three'
import { radio, radioRest, radioSizes, type RadioStyle } from '../../../../components/household/radio'
import { contactShade, shadeSpill } from '../../../../components/vehicles/contact-shadow'

// The stall's stock of radios: which sets it holds and how each one meets what it stands on.
// Makes and colours are of no particular brand; the mix is inferred.
export type StockSet = { piece: T.Group, style: RadioStyle }
const mix: [RadioStyle, string][] = [['portable', '#2f2f2c'], ['cassette', '#8d8d88'], ['valve', '#5f3a1f'], ['portable', '#9c2f22'], ['cassette', '#33322f'], ['portable', '#cfc6ac']]

// One set from the mix, for one draw of r. stowed is a set on a crowded shelf or under another one.
export function stockSet(r: () => number, stowed = false): StockSet {
  const [style, color] = mix[Math.floor(r() * mix.length)]
  return { piece: radio(style, color, stowed), style }
}

// The case stands 7 mm off its board on rubber feet, so the shade under it is close and dark and is gone
// about a centimetre past the edge of the case.
export function seat(set: StockSet) {
  const [w, , d] = radioSizes[set.style]
  set.piece.add(contactShade(w, d, .02, .0008))
  return set.piece
}

// Stands one set on a stowed one, in the lower set's frame: dx along it, dz toward its front, yaw from its
// heading. The upper set is kept over the lower one's top. Returns the height of the pair.
export function stack(lower: StockSet, upper: StockSet, dx = 0, dz = 0, yaw = 0) {
  const [wl, hl, dl] = radioSizes[lower.style], [wu, hu, du] = radioSizes[upper.style]
  const rest = hl + radioRest[lower.style], held = (reach: number, by: number) => Math.max(-reach, Math.min(reach, by))
  // No more than a third of the upper set's depth may hang past the lower one.
  const x = held(Math.abs(wl - wu) / 2 + .02, dx), z = held(Math.max(0, dl / 2 - du / 6), dz)
  upper.piece.position.set(x, rest, z)
  upper.piece.rotation.y = yaw
  lower.piece.add(upper.piece)
  // Shade only on the flat of the lower top, inside its rounded edge, so none of it hangs in the air.
  const edge = lower.style === 'valve' ? .028 : .014, band = .014, spill = band * 2 * shadeSpill
  const flatW = wl - edge * 2, flatD = dl - edge * 2
  const w = Math.min(flatW, wu) - spill, d = Math.min(flatD, du) - spill
  const shade = contactShade(w, d, band, hl + .0006)
  shade.position.x = held((flatW - w - spill) / 2, x)
  shade.position.z = held((flatD - d - spill) / 2, z)
  lower.piece.add(shade)
  return rest + hu
}

// The height a pair would have, to test it against the room over a shelf before stacking.
export const stackHeight = (lower: StockSet, upper: StockSet) => radioSizes[lower.style][1] + radioRest[lower.style] + radioSizes[upper.style][1]
