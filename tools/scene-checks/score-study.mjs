// Legacy manifest bridge. Only a separate checker supplies this score.
// New runs use scene.py submit and score to verify maker and render identity.
import { readFileSync, renameSync, writeFileSync } from 'node:fs'

export const STALL = 3
const [file, id, raw, comment] = process.argv.slice(2)
const score = Number(raw)
if (!file || !id || !raw?.trim() || !(score >= 0 && score <= 100)) {
  console.error('Usage: node tools/scene-checks/score-study.mjs <studies-file.json> <study-id> <checker score 0-100> ["comment"]')
  process.exit(1)
}
const list = JSON.parse(readFileSync(file, 'utf8'))
const study = list.find(s => (s.id || s.key) === id)
if (!study) { console.error('No study ' + id + ' in ' + file); process.exit(1) }
if (study.finish_reason || study.state === 'stalled') {
  console.error(id + ' is closed or stalled. Move to another study.')
  process.exit(2)
}
const best = study.checkerBest ?? (study.stale ? null : study.checked)
const improved = best == null || score > best
if (study.checkerBest == null) {
  study.legacyAttempts = { tries:study.tries, dry:study.dry, best:study.best, score:study.score }
  study.tries = best == null ? 0 : 1
  study.dry = 0
}
study.tries++
study.dry = improved ? 0 : study.dry + 1
study.checkerBest = improved ? score : best
study.checks ??= []
study.checks.push({score, sample:study.sample, comment})
if (improved) study.bestSample = study.sample
study.checked = score
study.stale = false
study.state = 'open'
if (study.dry >= STALL) {
  study.state = 'processed'
  study.finish_reason = '3 consecutive checker scores without improvement'
  study.checked = study.checkerBest
  if (study.bestSample) study.sample = study.bestSample
}
writeFileSync(file + '.part', JSON.stringify(list, null, 1))
renameSync(file + '.part', file)
console.log(id + ': checker ' + score + ', best ' + study.checkerBest + ', without improvement ' + study.dry +
  (study.finish_reason ? '. Processed. Restore the best version.' : ''))
