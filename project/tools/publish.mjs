import { execFileSync, spawnSync } from 'node:child_process'
import { step } from './build-steps.mjs'
import { existsSync, linkSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { unexpectedFiles } from './deploy-files.mjs'
import { checkPrepared } from './prepared-build.mjs'
import { readyFiles } from './ready-manifest.mjs'
import { simpleFiles } from './simple-street/files.mjs'
import { assertClientOnly } from './release-scope.mjs'

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim()
}
let done = 0, total = 0
function run(command) {
  step(++done, total, command)
  execFileSync(command, { shell: true, stdio: 'inherit', env: { ...process.env, CI: 'true' } })
}

const releaseEvery = 2
const state = '.local/last-release'
const sceneryState = '.local/last-scenery-release'
const exportBase = process.argv.find(arg => arg.startsWith('--from-export='))?.slice('--from-export='.length)
const clientOnly = process.argv.includes('--client-only') || exportBase !== undefined
const dryRun = process.argv.includes('--dry-run')
const head = git('rev-parse', 'HEAD')
const reuseBuild = process.argv.includes('--reuse-build')
const prepared = reuseBuild ? head :
  process.argv.find(arg => arg.startsWith('--publish-prepared='))?.split('=')[1]
const baseline = [state, '../.local/last-release'].find(file => existsSync(file))
const last = baseline ? readFileSync(baseline, 'utf8').trim() : null
const manual = process.argv.includes('--now')
if (exportBase !== undefined && (!manual || prepared || !/^[a-f0-9]{40}$/.test(exportBase)))
  throw Error('Use --now --from-export=FULL_COMMIT with a complete scenery export.')
if (git('branch', '--show-current') !== 'main' && !dryRun) {
  if (reuseBuild) throw Error('Deploy the existing build from main.')
  if (clientOnly) throw Error('Run the client release from main, or use the dry run.')
  process.exit(0)
}
if (!manual) {
  if (!last || !/^[a-f0-9]{40}$/.test(last))
    throw Error('Missing release baseline. Use npm run release.')
  git('merge-base', '--is-ancestor', last, head)
  const count = Number(git('rev-list', '--first-parent', '--count', last + '..' + head))
  console.log('Kowloon release progress: ' + count + '/' + releaseEvery)
  if (count < releaseEvery) process.exit(0)
}

function checkTree() {
  if (git('status', '--porcelain') || git('rev-parse', 'HEAD') !== head)
    throw Error('Publish requires a clean unchanged main checkout. Retry with npm run release.')
}
checkTree()
if (prepared) {
  if (!manual || clientOnly || !/^[0-9a-f]{40}$/.test(prepared)) throw Error('Supply the full prepared browser build commit.')
  git('merge-base', '--is-ancestor', prepared, head)
  if (git('diff', '--name-only', prepared, head).split('\n').some(file => file && file !== 'project/tools/publish.mjs')) {
    throw Error('The prepared output predates a change outside the release script.')
  }
  checkPrepared(prepared)
}
const keepReport = manual && process.argv.includes('--keep-public-report')
const buildMode = manual && !prepared && !clientOnly && process.env.KOWLOON_BUILD_MODE
const reuseSeams = manual && (process.argv.includes('--skip-seams') || buildMode === 'resume')
// Refresh the public board from the scene database on every release.
total = prepared ? 4 + Number(reuseBuild) : clientOnly ? 9 : 8
if (dryRun) total--
let dist = 'dist'
let sceneryBase
if (clientOnly) {
  const sceneryBaseline = [sceneryState, '../' + sceneryState].find(file => existsSync(file))
  sceneryBase = exportBase ?? (sceneryBaseline ? readFileSync(sceneryBaseline, 'utf8').trim() : last)
  if (!/^[a-f0-9]{40}$/.test(sceneryBase ?? '')) throw Error('The existing scenery needs a recorded full release.')
  git('merge-base', '--is-ancestor', sceneryBase, head)
  assertClientOnly(git('diff', '--name-only', '-z', sceneryBase, head).split('\0').filter(Boolean))
  if (exportBase) {
    checkPrepared(exportBase)
    for (const file of unexpectedFiles('dist')) throw Error('Unexpected export file: ' + file)
  } else run('node tools/check-ready.mjs --match-dist')
  mkdirSync('.local', { recursive: true })
  dist = mkdtempSync('.local/client-dist-')
  const ready = dist + '/ready'
  mkdirSync(ready)
  const files = new Set()
  for (const [tier, name] of [['low', 'phone'], ['mid', 'mid'], ['high', 'high']]) {
    const manifest = name + '.json'
    for (const file of readyFiles(JSON.parse(readFileSync('dist/ready/' + manifest, 'utf8')), tier)) files.add(file)
    files.add(manifest)
  }
  for (const file of files) {
    const source = 'dist/ready/' + file
    if (!lstatSync(source).isFile()) throw Error('Expected a regular scenery file: ' + source)
    linkSync(source, ready + '/' + file)
  }
  // A full release from before the simple street has none. The game shows boxes then.
  if (existsSync('dist/simple')) for (const tier of ['low', 'mid', 'high']) {
    mkdirSync(dist + '/simple/' + tier, { recursive: true })
    for (const file of simpleFiles('dist', tier)) linkSync('dist/' + file, dist + '/' + file)
  }
}
run(reuseSeams ? 'npm --prefix .. run check:seams -- --reuse-passed' : 'npm --prefix .. run check:seams')
if (!prepared && !keepReport) run('npm --prefix .. run report')
if (!prepared || reuseBuild) run('python tools/daily_board.py --release')
if (prepared) {
  // The checked index and complete packs are already present for this published source.
} else if (clientOnly) {
  run('npm --prefix .. --ignore-scripts run build -- --outDir ' + dist + ' --emptyOutDir false')
} else if (buildMode) {
  run('node tools/build-stage.mjs browser')
  run('node tools/build-stage.mjs scenery')
  run('npm --prefix .. run simple:all')
} else {
  const useBakedLightmaps = manual && process.argv.includes('--use-baked-lightmaps')
  run(useBakedLightmaps ? 'npm --prefix .. --ignore-scripts run build' : 'npm --prefix .. run build')
  run('npm --prefix .. run ready:all')
  run('npm --prefix .. run simple:all')
}
if (keepReport) run('python tools/keep_public_report.py')
run('node tools/public-board.mjs --release --out-dir=' + dist)

for (const file of unexpectedFiles(dist)) throw Error('Unexpected deploy file: ' + file)
checkTree()
if (!dryRun) {
  // A pinned release that is already on main stays publishable when a newer website commit lands.
  git('fetch', '--quiet', 'origin', '+refs/heads/main:refs/remotes/origin/main')
  const upstream = spawnSync('git', ['merge-base', '--is-ancestor', head, 'origin/main'])
  if (upstream.status !== 0) {
    execFileSync('git', ['push', 'origin', head + ':refs/heads/main'], {
      stdio: 'inherit', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, timeout: 60000,
    })
  }
}
run('npx --offline wrangler deploy --config wrangler.jsonc --assets ' + dist + (dryRun ? ' --dry-run' : ''))
if (dryRun) {
  console.log('Dry run complete at ' + dist)
  process.exit(0)
}
mkdirSync('.local', { recursive: true })
// A successful upload can still leave the public launcher without a pack.
run('node tools/check-ready.mjs --match-dist=' + dist)
const version = prepared ?? head
writeFileSync(sceneryState, (sceneryBase ?? version) + '\n')
writeFileSync(state, version + '\n')
console.log('Published ' + version.slice(0, 7) + ' to https://kowloon.joncastillo.dev/')
