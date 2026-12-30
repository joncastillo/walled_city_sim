// Read the two occupied buildings and their existing bridge from the game.
// Keep these local fits distinct from the map's ink and the clearance masks.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../world/kowloon/',import.meta.url))
const result = await build({
  stdin:{resolveDir:root, loader:'ts', contents:`
    import { link, onLink } from './crossing'
    import * as mei from './buildings/mei-building/plan'
    import * as wing from './buildings/kwong-wing/plan'
    import { footprint, southEdge } from './buildings/kwong-wing/footprint'

    const floors = (site: typeof mei | typeof wing) =>
      Array.from({length:site.top+1}, (_,n)=> +site.floorY(n).toFixed(5))
    const { west, east, north, south } = mei.lot
    const { from, to, head, y, floor } = link
    const x = (from + to) / 2
    const opening = (z: number) => [[from,z],[to,z]]
    if (!onLink(x,link.north,y,.21) || !onLink(x,link.south,y,.21) ||
        onLink(x,link.south,0,.21) || onLink(x,link.north,mei.floorY(floor-1),.21) ||
        Math.abs(mei.floorY(floor)-wing.floorY(floor))>1e-6 || head<2) {
      throw Error('Recheck the workshop crossing and floor numbers')
    }
    console.log(JSON.stringify({
      'km-3A-4A':{
        footprint:[[west,north],[east,north],[east,south],[west,south]],
        floors:floors(mei),entry:[[east,mei.stairDoor.from],[east,mei.stairDoor.to]],
        stair:mei.stair,roofBlocks:mei.roofBlocks,
        source:'world/kowloon/buildings/mei-building/plan.ts'
      },
      'km-3-1':{
        footprint:footprint.map(({x,z})=>[x,z]),floors:floors(wing),
        entry:[[wing.lot.east,wing.door.from],[wing.lot.east,wing.door.to]],
        stair:wing.stair,source:'world/kowloon/buildings/kwong-wing/plan.ts'
      },
      crossing:{
        ends:[{building:'km-3-1',floor,y,xz:[[from,southEdge(from)],[to,southEdge(to)]]},
          {building:'km-3A-4A',floor,y,xz:opening(north)}],
        width:to-from, head, axis:[[x,link.north],[x,link.south]],
        source:'world/kowloon/crossing.ts',
        status:'Existing playable interpretation. No historical confirmation for this pair of doors.'
      },
    }))
  `},
  platform:'node',format:'esm',bundle:true,write:false,
})
await import('data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))
