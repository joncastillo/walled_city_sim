import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

function run(command) {
  console.log(command)
  execFileSync(command, { shell: true, stdio: 'inherit', env: { ...process.env, CI: 'true' } })
}

const args = process.argv.slice(2)
const dryRun = args.length === 1 && args[0] === '--dry-run'
if (args.length && !dryRun) throw Error('Usage: npm run release:site -- [--dry-run]')

run('npx --offline vite build --config vite.site.config.mjs --configLoader runner')
run('python ../tools/usage.py')
run('python tools/public_report.py --site')
run('python tools/daily_board.py --release')
run('node tools/public-board.mjs --site')
copyFileSync('public/contribute.py', '.local/site-dist/contribute.py')

const tracked = execFileSync('git', ['ls-files', '-z', 'public/progress', 'public/help-film'], { encoding: 'utf8' }).split('\0')
const textures = /^public\/progress\/textures\/[a-z0-9-]+\.webp$/
const comparison = /^public\/progress\/renderer-comparison\/(night-alley-side-by-side|webgl-night-walkthrough|unreal-night-walkthrough)\.(mp4|webp)$/
const streaming = /^public\/progress\/renderer-comparison\/streaming-(blocks|rendered)\.webp$/
const guide = /^public\/help-film\/[a-z0-9-]+\.(mp3|jpg)$/
const videoSizes = {}
for (const file of tracked.filter(file => textures.test(file) || comparison.test(file) || streaming.test(file) || guide.test(file))) {
  const output = '.local/site-dist/' + file.slice('public/'.length)
  mkdirSync(dirname(output), { recursive: true })
  copyFileSync(file, output)
  if (file.endsWith('.mp4')) videoSizes[file.slice('public'.length)] = statSync(output).size
}
// Vite emits the survey films with a content hash. Safari seeks by byte range.
for (const file of readdirSync('.local/site-dist/site-assets')) {
  if (file.endsWith('.mp4')) videoSizes['/site-assets/' + file] = statSync('.local/site-dist/site-assets/' + file).size
}
writeFileSync('.local/site-dist/site-video-sizes.json', JSON.stringify(videoSizes))
writeFileSync('.local/site-dist/_headers', '/site-assets/*\n  Cache-Control: public, max-age=31536000, immutable\n')
run('npx --offline wrangler deploy --config wrangler.site.jsonc' + (dryRun ? ' --dry-run' : ''))
