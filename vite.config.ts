import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const hashes: Record<string, string> = {}
for (const file of readdirSync('public/surfaces', { recursive: true, encoding: 'utf8' })) {
  if (!file.endsWith('.jpg')) continue
  const url = '/surfaces/' + file.replaceAll('\\', '/')
  hashes[url] = createHash('sha256').update(readFileSync('public' + url)).digest('hex').slice(0, 16)
}

export default defineConfig({
  define: { __SURFACE_HASHES__: JSON.stringify(hashes) },
  plugins: [tailwindcss(), {
    name: 'surface-versions',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'surfaces/version.json', source: JSON.stringify(hashes) })
    },
  }],
  // A saved file must not restart a game in progress. Refresh to see changes.
  server: { hmr: false },
  build: { rollupOptions: { input: ['index.html', 'progress/index.html'] } },
})
