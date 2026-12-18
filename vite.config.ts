import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const tiers: Record<string, Record<string,string>> = JSON.parse(
  execFileSync('python', ['tools/texture_tiers.py'], { encoding:'utf8' }),
)
const variants = new Set(Object.values(tiers).flatMap(row=>Object.values(row)))

const hashes: Record<string, string> = {}
for (const file of readdirSync('public/surfaces', { recursive: true, encoding: 'utf8' })) {
  if (!file.endsWith('.jpg')) continue
  const url = '/surfaces/' + file.replaceAll('\\', '/')
  hashes[url] = createHash('sha256').update(readFileSync('public' + url)).digest('hex').slice(0, 16)
}

export default defineConfig({
  define: { __TEXTURE_TIERS__: JSON.stringify(tiers), __SURFACE_HASHES__: JSON.stringify(hashes) },
  plugins: [tailwindcss(), {
    name: 'surface-versions',
    apply: 'build',
    generateBundle() {
      for (const file of variants) {
        this.emitFile({ type:'asset', fileName:'tiers/'+file, source:readFileSync('.local/texture-tiers/'+file) })
      }
      this.emitFile({ type: 'asset', fileName: 'surfaces/version.json', source: JSON.stringify(hashes) })
    },
  }],
  // A saved file must not restart a game in progress. Refresh to see changes.
  server: { host: '127.0.0.1', hmr: false },
  // Worktrees can share node_modules but need separate optimized imports.
  cacheDir: '.local/vite',
  build: { rollupOptions: { input: ['index.html', 'progress/index.html', 'progress/compare.html', 'progress/material-study.html'] } },
})
