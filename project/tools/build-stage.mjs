// Admin checkpoints live outside dist so the publisher never uploads them.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { closeSync, existsSync, lstatSync, mkdirSync, openSync, readFileSync, readSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readyFiles } from './ready-manifest.mjs'

const tiers = { low: 'phone', mid: 'mid', high: 'high' }

function inputs() {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
  if (git('status', '--porcelain')) return null
  const settings = Object.entries(process.env).filter(([key]) =>
    /^(MAKE|CHROME_ARGS|CHROMIUM_PATH|NODE_ENV|VITE_.*)$/.test(key)).sort()
  return createHash('sha256').update(JSON.stringify([
    git('rev-parse', 'HEAD'), process.version, process.platform, process.arch, settings,
  ])).digest('hex')
}

// Stream large files one at a time. Never trust a partial export or just a timestamp.
function digest(files) {
  const hash = createHash('sha256')
  const buffer = Buffer.allocUnsafe(1024 * 1024)
  for (const path of files.sort()) {
    const stat = lstatSync(path)
    if (!stat.isFile()) throw Error('Invalid build file: ' + path)
    hash.update(JSON.stringify([path, stat.size]))
    const fd = openSync(path, 'r')
    try {
      let n
      while ((n = readSync(fd, buffer))) hash.update(buffer.subarray(0, n))
    } finally {
      closeSync(fd)
    }
  }
  return hash.digest('hex')
}

function browserFiles(folder, relative = '') {
  const files = []
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    const name = relative + entry.name
    if (['ready', 'simple', 'progress/daily', 'progress/studies'].includes(name)) continue
    const path = join(folder, entry.name)
    if (entry.isDirectory()) files.push(...browserFiles(path, name + '/'))
    else files.push(path)
  }
  return files
}

function output(stage) {
  if (stage === 'browser') {
    if (!lstatSync('dist/index.html').size) throw Error('Missing browser build.')
    return digest(browserFiles('dist'))
  }
  const manifest = 'dist/ready/' + tiers[stage] + '.json'
  const world = JSON.parse(readFileSync(manifest, 'utf8'))
  const files = [...readyFiles(world, stage)].map(name => 'dist/ready/' + name)
  return digest([manifest, ...files])
}

function run(stage) {
  const command = stage === 'browser' ? 'build' : 'ready -- --tier=' + stage
  console.log('> npm run ' + command)
  execFileSync('npm --prefix .. run ' + command, { shell: true, stdio: 'inherit' })
}

export function buildStage(part, mode, execute = run, source = inputs) {
  if (!['resume', 'clean'].includes(mode) || !['browser', 'scenery'].includes(part)) throw Error('Invalid build mode or stage.')
  const file = '.local/admin-checkpoints.json'
  mkdirSync('.local', { recursive: true })
  const key = source()
  let state = { key }
  try {
    const saved = JSON.parse(readFileSync(file, 'utf8'))
    if (key && key === saved.key) state = saved
  } catch (error) {
    if (error.code !== 'ENOENT' && !(error instanceof SyntaxError)) throw error
  }
  function save() {
    writeFileSync(file + '.tmp', JSON.stringify(state))
    renameSync(file + '.tmp', file)
  }
  function valid(stage) {
    if (!state[stage]) return false
    try { return output(stage) === state[stage] } catch { return false }
  }
  if (part === 'scenery' && key && !valid('browser')) {
    throw Error('Browser output or inputs changed. Run Build again.')
  }
  // A cancelled atomic write can leave an unfinished file outside the manifest.
  if (part === 'scenery' && existsSync('dist/ready')) {
    const temporary = /^(?:(?:phone|mid|high)\.json|(?:mid-|high-)?[a-f0-9]{16}\.(?:bin|png))\.[a-f0-9-]{36}\.tmp$/
    for (const entry of readdirSync('dist/ready', { withFileTypes: true })) {
      if (entry.isFile() && temporary.test(entry.name)) renameSync('dist/ready/' + entry.name, '.local/' + entry.name)
    }
  }
  for (const stage of part === 'browser' ? ['browser'] : Object.keys(tiers)) {
    if (key && source() !== key) throw Error('Inputs changed while building. Run Build again.')
    if (mode === 'resume' && valid(stage)) {
      console.log('Reused checkpoint: ' + stage)
      continue
    }
    // Invalidate before writing so an interrupted clean rebuild cannot be resumed as complete.
    if (stage === 'browser') state = { key }
    delete state[stage]
    save()
    execute(stage)
    if (key && source() === key) {
      state[stage] = output(stage)
      save()
    } else {
      console.log('No checkpoint saved for changed or uncommitted inputs.')
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildStage(process.argv[2], process.env.KOWLOON_BUILD_MODE)
}
