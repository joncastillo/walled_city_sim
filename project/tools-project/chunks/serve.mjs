// Serves the exported world to the Unreal and web clients on this PC.
// node tools-project/chunks/serve.mjs [--out=DIR] [--port=5392]
import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { join, resolve, extname } from 'node:path'

const options = Object.fromEntries(process.argv.slice(2).map(word => word.replace(/^--/, '').split('=')))
const { out = '.local/chunks/world', port = '5392' } = options
const folder = resolve(out)
const kinds = { '.json': 'application/json', '.glb': 'model/gltf-binary', '.png': 'image/png' }
// Only the list and plain names under chunks/, pictures/ and people/ are served.
const plain = /^\/(manifest\.json|(chunks|pictures|people)\/[\w.-]+)$/

createServer(async (request, answer) => {
  const path = new URL(request.url, 'http://x').pathname
  // The web client runs on another port, so the browser asks for leave to read.
  answer.setHeader('Access-Control-Allow-Origin', '*')
  const file = plain.test(path) && join(folder, path)
  const found = file && await stat(file).catch(() => undefined)
  if (!found) return answer.writeHead(404).end()
  // A chunk or picture never changes under its name: pictures are named by content and a new export is a new server.
  const keep = path === '/manifest.json' ? 'no-cache' : 'public, max-age=3600'
  answer.writeHead(200, { 'Content-Type': kinds[extname(file)], 'Content-Length': found.size, 'Cache-Control': keep })
  createReadStream(file).pipe(answer)
}).listen(Number(port), '127.0.0.1', () => console.log('Serving ' + folder + ' on http://127.0.0.1:' + port + '/'))
