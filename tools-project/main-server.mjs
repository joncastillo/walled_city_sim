// Serve only the prepared static build, with no dev middleware or private files.
import { existsSync } from 'node:fs'
import { preview } from 'vite'

const ports = [8800,8801,5173,5174]
const requested = process.argv.slice(2).map(Number)
if (!existsSync('.local/main/index.html')) throw Error('Run npm run prepare:main first')
if (process.env.CODEX_PREVIEW_HOST)
  process.env.__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS = process.env.CODEX_PREVIEW_HOST
for (const port of requested.length ? requested : ports) {
  if (!ports.includes(port)) throw Error('Unknown main server port')
  const server = await preview({
    configFile:false, appType:'mpa', publicDir:false,
    build:{ outDir:'.local/main' },
    preview:{ host:'0.0.0.0', port, strictPort:true },
  })
  server.printUrls()
}
