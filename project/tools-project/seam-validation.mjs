import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

const recordPath = '.local/seam-validation.json'
const releaseOnly = new Set(['README.md', 'project/docs-project/releases.md', 'project/tools-project/publish.mjs'])

function cleanInputs() {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 })
  try {
    if (git('status', '--porcelain', '--untracked-files=normal')) return null
    const commit = git('rev-parse', 'HEAD').trim()
    const files = git('ls-tree', '-rz', '--full-tree', commit).split('\0').filter(entry =>
      entry && !releaseOnly.has(entry.slice(entry.indexOf('\t') + 1)))
    const browser = [process.env.CHROMIUM_PATH || '', process.env.CHROME_ARGS || '']
    const runtime = [process.platform, process.arch, process.version, ...browser]
    const hash = createHash('sha256').update(JSON.stringify([files, runtime])).digest('hex')
    return { commit, hash }
  } catch {
    return null
  }
}

function previousPass() {
  try {
    return JSON.parse(readFileSync(recordPath, 'utf8'))
  } catch {
    return null
  }
}

const before = cleanInputs()
const previous = previousPass()
if (process.argv.includes('--reuse-passed') && before && previous?.hash === before.hash) {
  console.log(`Reusing seam checks passed at ${previous.passedAt} on ${previous.commit.slice(0, 9)}.`)
} else {
  // An interrupted or failed run must not leave a pass for these inputs.
  if (before && previous?.hash === before.hash) rmSync(recordPath, { force: true })
  const node = process.execPath
  execFileSync(node, [process.env.npm_execpath, 'run', 'check:modules'], { stdio: 'inherit' })
  for (const check of ['check-seams', 'check-b1-cloth', 'check-bake-keys']) {
    execFileSync(node, [`tools-project/${check}.mjs`], { stdio: 'inherit' })
  }
  const after = cleanInputs()
  if (before && after?.commit === before.commit && after.hash === before.hash) {
    mkdirSync('.local', { recursive: true })
    writeFileSync(recordPath, JSON.stringify({ ...after, passedAt: new Date().toISOString() }, null, 2) + '\n')
  }
}
