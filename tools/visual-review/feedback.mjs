// Local handoff. Only the agent can acknowledge a revision, after reading it.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomUUID } from 'node:crypto'

export function storeJSON(file, value) {
  const tmp = file + '.' + randomUUID() + '.tmp'
  writeFileSync(tmp, JSON.stringify(value, null, 2))
  renameSync(tmp, file)
}

export function inbox(folder) {
  const live = join(folder, 'feedback-live.json')
  const read = join(folder, 'feedback-read.json')
  const load = file => existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
  function pending() {
    const current = load(live)
    return current && current.revision !== load(read)?.revision ? current : null
  }
  return {
    pending,
    status: () => ({ revision: load(live)?.revision, read: load(read)?.revision }),
    save(packet, pairs) {
      const revision = randomUUID()
      storeJSON(live, { packet, revision, savedAt: new Date().toISOString(), pairs })
      return revision
    },
    acknowledge(revision) {
      if (pending()?.revision !== revision) throw Error('Check the latest feedback before acknowledging.')
      storeJSON(read, { revision, readAt: new Date().toISOString() })
    },
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [, , folder, option, revision] = process.argv
  if (!folder || (option && (option !== '--ack' || !revision))) {
    throw Error('Usage: node tools/visual-review/feedback.mjs <folder> [--ack <revision>]')
  }
  const box = inbox(folder)
  if (option) box.acknowledge(revision)
  else console.log(JSON.stringify(box.pending(), null, 2))
}
