import { scoring } from './tools/workflow/scoring'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const tiers: Record<string, Record<string,string>> = JSON.parse(
  execFileSync('python', ['tools-project/texture_tiers.py'], { encoding:'utf8' }),
)
const variants = new Set(Object.values(tiers).flatMap(row=>Object.values(row)))

const hashes: Record<string, string> = {}
for (const file of readdirSync('public/surfaces', { recursive: true, encoding: 'utf8' })) {
  if (!file.endsWith('.jpg')) continue
  const url = '/surfaces/' + file.replaceAll('\\', '/')
  hashes[url] = createHash('sha256').update(readFileSync('public' + url)).digest('hex').slice(0, 16)
}

export default defineConfig({
  assetsInclude: ['**/noodle2-child/*.glb'],
  define: { __TEXTURE_TIERS__: JSON.stringify(tiers), __SURFACE_HASHES__: JSON.stringify(hashes) },
  plugins: [scoring(), tailwindcss(), {
    name: 'legacy-study-photos',
    configureServer(server) {
      // Saved study manifests can still link to photos under the old docs path.
      server.middlewares.use((req, _res, next) => {
        if (req.url?.startsWith('/docs/research/photos/'))
          req.url = req.url.replace('/docs/research/photos/', '/docs-project/research/photos/')
        next()
      })
    },
  }, {
    name: 'public-checklist',
    resolveId(id) {
      if (id === 'virtual:checklist') return '\0checklist'
    },
    load(id) {
      if (id !== '\0checklist') return
      // Send only public fields to browsers. Keep paths, evidence and private comments local.
      const items = new Map()
      for (const file of ['history', 'pending', 'done']) {
        const path = resolve('docs-project/textures/' + file + '.md')
        this.addWatchFile(path)
        for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
          if (!line.startsWith('|')) continue
          const row = line.split('|').map(value => value.trim())
          const [date, key, name, state] = file === 'pending'
            ? [row[1], row[2], row[3], row[6]]
            : [row[4], row[1], row[2], file === 'done' ? 'Verified' : 'Recheck']
          if (!/^\d{4}-\d\d-\d\d$/.test(date)) continue
          if (!key || !name || !state || (file === 'pending' && row.length !== 8)) {
            throw Error('Invalid checklist row: ' + key)
          }
          let result
          if (file === 'done') {
            result = { criterion: 'Visual review', score: Number(row[3]), max: 100, scorer: 'Independent reviewer' }
          } else if (file === 'history') {
            result = { criterion: key === 'L1' ? 'Day and night lighting' : 'Texture similarity',
              score: Number(row[3]), max: 100, scorer: 'Legacy diagnostic', note: 'Visual review pending' }
          }
          if (!items.has(key) || items.get(key).date <= date) {
            items.set(key, { date, key, name, state, result, accepted: file === 'done' })
          }
        }
      }
      return 'export default ' + JSON.stringify([...items.values()].reverse())
    },
  }, {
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
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/database/**', '**/*.sqlite*', '**/.local/daily-*.json', '**/.local/reviews/**', '**/.local/**/browser/**'] }, host: '127.0.0.1', hmr: false },
  // Worktrees can share node_modules but need separate optimized imports.
  cacheDir: '.local/vite',
  build: { rollupOptions: { input: ['index.html', 'progress/index.html', 'progress/compare.html', 'progress/material-study.html'] } },
})
