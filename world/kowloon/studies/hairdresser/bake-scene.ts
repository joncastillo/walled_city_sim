import { salon } from '../../kwong-ming/workshop/salon'
import { loadCushions } from './cushions'
import { hairdresser } from './index'

// Input for tools/bake-surfaces.mjs. Match the advance used by the street.
export async function bakeScene() {
  await loadCushions()
  return { room: hairdresser(salon.advance), size: 1024, lamp: 30, lampColor: [1, .86, .66], sky: [.02, .023, .026], samples: 12000 }
}
