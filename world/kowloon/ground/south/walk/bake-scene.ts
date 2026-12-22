import * as T from 'three'
import { loadPork } from '../../../../../components/props/pork'
import { charSiu } from '../../../shops/roast-pork/char-siu'

// Input for tools-project/bake-surfaces.mjs: the char siu workshop alone, lit by its own tubes and a dim street.
// The two butchers move and animate, so they are left out and stay live lit.
export async function bakeScene() {
  await loadPork()
  const room = new T.Group()
  charSiu(room, new T.Scene(), false)
  return { room, size: 1024, lamp: 14, lampColor: [.86, .95, .88], sky: [.05, .055, .06], samples: 2048 }
}
