// A dedicated loopback viewer with its own Vite cache, independent of the game server.
import { createServer } from 'vite'
import { resolve } from 'node:path'

const port = Number(process.env.OBJECT_REVIEW_PORT || 5217)
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error('Invalid review port')
process.env.SCENE_PRIVATE = '1'
process.env.SCENE_HOME ??= resolve('.local/reviews/object-cache')
const server = await createServer({
  configLoader:'runner',
  cacheDir:'.local/objects-vite',
  server: { host:'127.0.0.1', port, strictPort:true, open:false, hmr:false },
  optimizeDeps: { entries:['tools/object-review/index.html'] },
})
await server.listen()
console.log('Private object review  http://127.0.0.1:' + port + '/tools/object-review/')
