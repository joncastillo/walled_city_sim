import { stockShapes } from './world/kowloon/ground/south/walk/lane-goods-kit'
import { packDetail } from '../engine/stream-detail'
import { scoring } from '../tools/workflow/scoring'
import { lampsOnce } from '../tools/three-patch'
import { webgpuPictures } from '../tools/webgpu-patch'
import { packModels } from '../tools/pack-models'
import { plainCode } from '../tools/plain-code'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, writeFileSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { publicChecklist } from './tools/public-checklist.mjs'
import { sharedAliases, sharedSource } from './tools/shared-source.mjs'


// Compile the independent South Street displays before Vite resolves asset URLs.
mkdirSync('.local/street-detail', { recursive: true })
for (const [id, make] of Object.entries(stockShapes)) {
  const path = '.local/street-detail/' + id + '.bin'
  const packet = packDetail(make(false))
  if (!existsSync(path) || !readFileSync(path).equals(packet)) writeFileSync(path, packet)
}

const tiers: Record<string, Record<string,string>> = JSON.parse(
  execFileSync('python', ['tools/street_tiers.py'], { encoding:'utf8' }),
)
const previews: Record<string, string> = JSON.parse(
  execFileSync('python', ['tools/texture_previews.py'], { encoding:'utf8' }),
)
const variants = new Set(Object.values(tiers).flatMap(row=>Object.values(row)))

const hashes: Record<string, string> = {}
for (const file of readdirSync('public/surfaces', { recursive: true, encoding: 'utf8' })) {
  if (!file.endsWith('.jpg')) continue
  const url = '/surfaces/' + file.replaceAll('\\', '/')
  hashes[url] = createHash('sha256').update(readFileSync('public' + url)).digest('hex').slice(0, 16)
}

// Keep startup, the renderer and the report independent of the street.
const street = new Set<string>()
// The release version shown on the game's front page: the commit and the date of this build.
const buildVersion = (() => {
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim() + ' ' + new Date().toISOString().slice(0, 10)
  } catch {
    return 'unknown'
  }
})()
// A short plain-English note on what the team is working on now, written by Claude from the latest commit subjects.
// Only commit subjects go to the model, never code or private files. If the model is not available, a fixed line is used.
const defaultNews = 'Work is under way on the city, its people and its places.'
function releaseNews() {
  try {
    const subjects = execFileSync('git', ['log', '--since=14 days ago', '--format=%s', '-n', '40'], { encoding: 'utf8' }).trim()
    const prompt = 'Below are recent commit messages for a game about Kowloon Walled City in 1989. Write two short plain sentences for visitors saying what the team is working on now. Plain English, no jargon, no names of people, no code. Put the two sentences between <now> and </now>, with no heading, label or other words.\n\n' + subjects
    const text = execFileSync('claude', ['-p', '--model', 'claude-haiku-5-5'], { input: prompt, encoding: 'utf8', timeout: 120000 }).trim()
    // Only what is between the marks is shown, so a heading or a remark from the model never reaches the page.
    const said = /<now>([\s\S]*?)<\/now>/.exec(text)?.[1].replace(/[*_#`]/g, '').replace(/\s+/g, ' ').trim()
    return said && said.length < 400 ? said : defaultNews
  } catch {
    return defaultNews
  }
}
const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
function buildVersionPlugin(): Plugin {
  let news = defaultNews
  return {
    name: 'build-version',
    configResolved(config) {
      if (config.command === 'build') news = releaseNews()
    },
    transformIndexHtml: html => html.replace(/__BUILD_VERSION__/g, buildVersion).replace(/__WHATS_NEW__/g, escapeHtml(news)),
  }
}

export default defineConfig({
  assetsInclude: ['**/noodle2-child/*.glb'],
  define: { __TEXTURE_TIERS__: JSON.stringify(tiers), __TEXTURE_PREVIEWS__: JSON.stringify(previews), __SURFACE_HASHES__: JSON.stringify(hashes) },
  resolve: { alias: sharedAliases },
  plugins: [sharedSource(), scoring(), tailwindcss(), lampsOnce(), webgpuPictures(), packModels(), plainCode(), buildVersionPlugin(), {
    name: 'game-retry',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, { path, bundle }) {
        if (path !== '/index.html' || !bundle) return
        // A page's own script tag loads its launcher under the plain address. Game files import from the
        // launcher, so it stays out of this list: under a fresh address it would run a second time.
        const launcher = (file: string) => (bundle[file] as { isEntry?: boolean }).isEntry
        const scripts = Object.keys(bundle).filter(file => file.endsWith('.js') && !launcher(file)).map(file => '/' + file)
        return html.replace('/* game modules */', scripts.map(file => JSON.stringify(file)).join(','))
      },
    },
  }, {
    name: 'legacy-study-photos',
    configureServer(server) {
      // Saved study manifests can still link to photos under the old docs path.
      server.middlewares.use((req, _res, next) => {
        if (req.url?.startsWith('/docs-project/research/photos/'))
          req.url = req.url.replace('/docs-project/research/photos/', '/docs/research/photos/')
        next()
      })
    },
  }, publicChecklist(), {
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
  server: {
    watch: { ignored: ['.claude', '.local', 'dist'].map(folder => resolve(folder).replaceAll('\\', '/') + '/**') },
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/database/**', '**/.local/daily-*.json', '**/.local/reviews/**', '**/.local/**/browser/**'] },
    host: '127.0.0.1', hmr: false,
    proxy: {
      '^/api/contribute/(?:object/[^/?]+|file/[0-9a-f]{32}\\.(?:jpg|png|webp))(?:\\?|$)': {
        target: 'https://kowloon.joncastillo.dev', changeOrigin: true,
        configure(proxy) {
          proxy.on('proxyReq', request => { request.removeHeader('cookie'); request.removeHeader('authorization') })
        },
      },
    },
  },
  // Worktrees can share node_modules but need separate optimized imports.
  cacheDir: '.local/vite',
  // One Chinese letter makes a browser keep the whole file at two bytes a letter: 36 MB for the street, and not 18.
  esbuild: { charset: 'ascii' },
  build: {
    // Keep the street's static dependencies together even when preview pages
    // also use them. Load the renderer first, before scene modules read tier.
    modulePreload: false,
    rollupOptions: {
      output: {
        onlyExplicitManualChunks: true,
        manualChunks(id, { getModuleInfo, getModuleIds }) {
          if (!street.size) {
            function visit(file: string, seen: Set<string>) {
              if (seen.has(file)) return
              seen.add(file)
              for (const dep of getModuleInfo(file)?.importedIds ?? []) visit(dep, seen)
            }
            const shared = new Set<string>()
            for (const file of getModuleIds()) if (getModuleInfo(file)?.isEntry) visit(file, shared)
            visit(resolve('apps/main.ts'), shared)
            visit(resolve('apps/explore.ts'), street)
            for (const file of shared) street.delete(file)
          }
          if (street.has(id)) return 'street'
        },
      },
      input: [
        'index.html', 'arcade.html', 'progress/index.html', 'progress/compare.html', 'progress/material-study.html',
        'progress/contributions.html', 'progress/welcome.html', 'progress/how-to-help.html',
        'progress/reconstruction/2026-12-31/index.html', 'progress/reconstruction/full-city/reading.html',
      ],
    },
  },
})
