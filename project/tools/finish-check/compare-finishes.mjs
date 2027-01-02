// node tools/finish-check/compare-finishes.mjs [--ready] [--tier=high] [--limit=12] [--match=mosquito]
// A local shader check. It needs neither an API nor a running game server.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { mkdir, realpath, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { embedded, inventory } from './samples.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const args = process.argv.slice(2)
const option = (name, fallback) => args.find(arg => arg.startsWith('--' + name + '='))?.slice(name.length + 3) ?? fallback
const tier = option('tier', 'high'), limit = Number(option('limit', 12))
if (!['high', 'mid'].includes(tier) || !Number.isInteger(limit) || limit < 1) throw Error('Use high or mid and a positive limit')
const location = option('ready', args.includes('--ready') ? join(root, 'public/ready') : '')
const output = join(root, '.local/renderer-comparison', location ? 'finishes-' + tier : 'finishes')
const ready = location && await realpath(resolve(location))
const { counts, examples } = ready ? inventory(ready, tier, limit, option('match', '')) : { examples: [] }
const data = embedded(ready, examples)
const sources = new Set(examples.flatMap(example => example.maps.map(map => map.file)))
const bundle = await build({
  entryPoints: [join(root, 'tools/finish-check/browser.mjs')], write: false, bundle: true, platform: 'browser',
  define: { 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'false' },
})
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=d3d11'] })
const errors = new Set()
let rows
try {
  const page = await browser.newPage()
  page.on('pageerror', error => errors.add(error.message.slice(0, 300)))
  page.on('console', message => {
    if (message.type() === 'error' || /GPUValidationError|invalid command buffer/i.test(message.text())) {
      errors.add(message.text().slice(0, 300))
    }
    if (message.type() === 'info' && /^Checked \d+\/\d+$/.test(message.text())) console.log(message.text())
  })
  // Playwright handles all requests in memory. Only named local pictures are readable.
  const origin = 'http://127.0.0.1'
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin !== origin) return route.abort()
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Finish check</title>' })
    if (!sources.has(url.pathname)) return route.abort()
    if (data.has(url.pathname)) return route.fulfill({ body: data.get(url.pathname) })
    const path = url.pathname.startsWith('/ready/') ? join(ready, url.pathname.slice(7))
      : url.pathname.startsWith('/assets/') ? join(dirname(ready), url.pathname) : join(root, 'public', url.pathname)
    await route.fulfill({ path }).catch(() => route.abort())
  })
  await page.goto(origin)
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  rows = await page.evaluate(examples => window.compareFinishes(examples), examples)
} finally {
  await browser.close()
}

await mkdir(output, { recursive: true })
const summary = rows.map(({ images, ...data }) => data)
await writeFile(join(output, 'report.json'), JSON.stringify({ tier, counts, errors: [...errors], results: summary }, null, 2))
const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const html = rows.filter(row => row.images || row.error).map(row => {
  const [a, b] = row.images ?? []
  const pair = a ? '<td><img src="' + a + '" alt="WebGL"></td><td><img src="' + b + '" alt="WebGPU"></td>' : '<td></td><td></td>'
  return '<tr><td><b>' + escape(row.name) + '</b><br>' + escape(row.error || (row.worst + ' / ' + row.score + '%')) +
    '<br><small>' + escape(row.key ?? 'Source') + '<br>' + escape(row.context ?? '') + '</small></td>' + pair + '<td>' +
    escape(row.export?.join('. ') || '') + '</td></tr>'
}).join('')
await writeFile(join(output, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Material comparisons</title>
<style>body{background:#171a1f;color:#ece9dd;font:16px/1.5 system-ui;max-width:1100px;margin:2rem auto}
td,th{text-align:left;padding:12px;border-bottom:1px solid #555}small{color:#ccc}img{display:block}</style>
<h1>Material comparisons</h1><p>Each pair shows the view with the largest difference in colour or texture detail.
The first 16 packed examples and the controls are pictured. <a style="color:inherit" href="report.json">All scores</a>.
The final column checks the export. It cannot predict the finished Unreal lighting.</p>
<p>${escape([...errors].join(' '))}</p><table><tr><th>Material</th><th>WebGL</th><th>WebGPU</th><th>Unreal export</th></tr>${html}</table>`)
const failed = rows.filter(row => row.error)
if (counts) console.log(counts.programs, 'packed programs found,', examples.length, 'sampled in the original block')
console.log(rows.length, 'materials,', failed.length, 'incomplete,', errors.size, 'browser errors')
for (const row of rows.slice(0, 5)) console.log(row.name, row.error ?? (row.worst + ' ' + row.score + '%'))
console.log(join(output, 'index.html'))
if (failed.length || errors.size || (counts && !examples.length)) process.exitCode = 1
