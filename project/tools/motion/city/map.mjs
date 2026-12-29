import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

// Use the same doorways, south street survey and obstructions as the game.
// Leave out the rest of the renderer, the upstairs sites and the browser.
const result = await build({
  stdin: {
    contents: `
      export { inAlley } from './ground/kwong-ming/plan'
      export { outsideAt } from './ground/south/walk/plan'
      export { streetPoint, mid, bend, turn } from './survey/south'
      export { laneStart } from './survey/map'
    `,
    resolveDir: fileURLToPath(new URL('../../../world/kowloon/', import.meta.url))
  },
  bundle: true, platform: 'node', format: 'esm', write: false
})
const map = await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))
export const { mid, laneStart, bend } = map
const pair = ({ x, z }) => [x, z]
export const street = (x, z = mid) => pair(map.streetPoint(x, z))
export const passage = (x, offset = 0) => [x, laneStart + bend(x) + offset]
export const elbow = pair(map.turn(0)[1])
export function open(x, z, radius = .23) {
  return map.inAlley(x, z, radius) || map.outsideAt(x, z, radius)
}
