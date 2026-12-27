import { meiRoom } from '../scene'

// Input for tools-project/bake-surfaces.mjs: Mei's home by day.
export async function bakeScene() {
  return { room: await meiRoom('day'), size: 1024, lamp: 12, lampColor: [.82, .9, 1], sky: [.05, .06, .07], samples: 1024 }
}
