import { meiRoom } from '../scene'

// Input for tools-project/bake-surfaces.mjs: Mei's home by night.
export async function bakeScene() {
  return { room: await meiRoom('night'), size: 1024, lamp: 70, lampColor: [1, .8, .56], sky: [.004, .006, .012], samples: 1024 }
}
