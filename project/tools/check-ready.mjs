// Read-only. The full release also checks that the new exports reached the public host.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { checkLivePack } from './ready-manifest.mjs'

const args = process.argv.slice(2)
const target = args[0]
const release = args.length === 1 && (target === '--match-dist' || /^--match-dist=.+$/.test(target))
if (args.length && !release) throw Error('Usage: node tools/check-ready.mjs [--match-dist[=BUILD_DIRECTORY]]')
const dist = target?.split('=')[1] ?? 'dist'

async function check(tier, name) {
  const expected = release ? readFileSync(join(dist, 'ready', name + '.json'), 'utf8') : undefined
  // Allow a new deployment to reach the public address. Retry only failed packs.
  const delays = release ? [2000, 5000, 12000] : []
  for (;;) {
    try {
      const count = await checkLivePack(tier, expected)
      console.log('/ready/' + name + '.json verified, ' + count + ' pieces')
      return
    } catch (error) {
      if (!delays.length) throw error
      console.warn(name + ': ' + error.message + '. Retrying after upload.')
      await wait(delays.shift())
    }
  }
}

const packs = [['low', 'phone'], ['mid', 'mid'], ['high', 'high']]
const results = await Promise.allSettled(packs.map(([tier, name]) => check(tier, name)))
for (const [index, result] of results.entries()) {
  if (result.status === 'rejected') {
    console.error(packs[index][1] + ': ' + result.reason.message)
    process.exitCode = 1
  }
}
if (release && process.exitCode) console.error('Simulator uploaded. Public scenery check failed. Release marker unchanged.')
